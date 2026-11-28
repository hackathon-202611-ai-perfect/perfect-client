// 화면 공유 관리 훅.
// bus 'screen:request' 수신 → getDisplayMedia → 성공하면 'screen:granted' + 프레임 전송 시작.
// 착석 해제(sitting=false) 시 공유 중지 + screen:stop 전송.
import { useEffect, useRef, type RefObject } from 'react';
import type { Bus } from '../bus';
import type { OfficeSocket } from '../net/socket';
import { captureFrame } from './captureFrame';

const FRAME_INTERVAL_MS = 3_000;
const FIRST_FRAME_DELAY_MS = 1_000;

export function useScreenCapture(
  sitting: boolean,
  socketRef: RefObject<OfficeSocket | null>,
  busRef: RefObject<Bus | null>,
): void {
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 프레임 전송 중지
  const stopCapture = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timerRef.current) clearTimeout(timerRef.current);
    intervalRef.current = null;
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
      videoRef.current = null;
    }
    socketRef.current?.emit('screen:stop');
  };

  // sitting 해제 시 공유 중지
  useEffect(() => {
    if (!sitting) {
      stopCapture();
    }
  }, [sitting]);

  // bus screen:request 리스너
  useEffect(() => {
    const bus = busRef.current;
    if (!bus) return;

    const cleanup = bus.on('screen:request', () => {
      if (streamRef.current) return;
      if (!navigator.mediaDevices?.getDisplayMedia) {
        console.warn('[screen] 이 브라우저는 화면 공유를 지원하지 않습니다');
        bus.emit('screen:denied', undefined);
        return;
      }

      navigator.mediaDevices
        .getDisplayMedia({ video: true, audio: false })
        .then(async (s) => {
          streamRef.current = s;
          const track = s.getVideoTracks()[0];
          if (track) {
            track.onended = () => {
              stopCapture();
            };
          }

          const video = document.createElement('video');
          video.muted = true;
          video.playsInline = true;
          video.srcObject = s;
          await video.play().catch(() => undefined);
          videoRef.current = video;

          // 화면 공유 성공 → 착석 진행
          bus.emit('screen:granted', undefined);

          const send = () => {
            const socket = socketRef.current;
            if (!video || !socket?.connected) return;
            const frame = captureFrame(video);
            if (frame) socket.emit('screen:frame', { frame });
          };

          timerRef.current = setTimeout(send, FIRST_FRAME_DELAY_MS);
          intervalRef.current = setInterval(send, FRAME_INTERVAL_MS);
        })
        .catch(() => {
          bus.emit('screen:denied', undefined);
        });
    });

    return cleanup;
  }, [busRef, socketRef]);
}
