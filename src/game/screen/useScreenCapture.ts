// 착석 상태에 맞춰 화면 공유(getDisplayMedia)를 켜고 끄는 훅.
// 앉아 있는 동안 10초마다 프레임을 캡처해 'screen:frame' 으로 서버에 보낸다(AI 활동 분석용).
// 거부·미지원·사용자가 공유 중단한 경우 조용히 멈추고, 다음 착석 때 다시 요청한다.
import { useEffect, type RefObject } from 'react';
import type { OfficeSocket } from '../net/socket';
import { captureFrame } from './captureFrame';

const FRAME_INTERVAL_MS = 10_000;
/** 공유 시작 직후 첫 프레임을 보내기까지 기다리는 시간 (첫 프레임 디코딩 대기) */
const FIRST_FRAME_DELAY_MS = 1_000;

export function useScreenCapture(sitting: boolean, socketRef: RefObject<OfficeSocket | null>): void {
  useEffect(() => {
    if (!sitting) return;
    if (!navigator.mediaDevices?.getDisplayMedia) {
      console.warn('[screen] 이 브라우저는 화면 공유를 지원하지 않습니다');
      return;
    }

    let disposed = false;
    let stream: MediaStream | null = null;
    let video: HTMLVideoElement | null = null;
    let interval: ReturnType<typeof setInterval> | null = null;
    let firstTimer: ReturnType<typeof setTimeout> | null = null;

    const stop = () => {
      if (interval) clearInterval(interval);
      if (firstTimer) clearTimeout(firstTimer);
      interval = firstTimer = null;
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      if (video) {
        video.pause();
        video.srcObject = null;
        video = null;
      }
    };

    const send = () => {
      const socket = socketRef.current;
      if (!video || !socket?.connected) return;
      const frame = captureFrame(video);
      if (frame) socket.emit('screen:frame', { frame });
    };

    navigator.mediaDevices
      .getDisplayMedia({ video: true, audio: false })
      .then(async (s) => {
        if (disposed) {
          // 응답을 기다리는 동안 일어났거나 언마운트됨
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const track = s.getVideoTracks()[0];
        if (track) track.onended = stop; // 브라우저의 "공유 중지" 버튼

        video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.srcObject = s;
        await video.play().catch(() => undefined);
        if (disposed || !stream) return;

        firstTimer = setTimeout(send, FIRST_FRAME_DELAY_MS);
        interval = setInterval(send, FRAME_INTERVAL_MS);
      })
      .catch((err) => {
        console.warn('[screen] 화면 공유를 시작하지 않음', err);
      });

    return () => {
      disposed = true;
      stop();
    };
  }, [sitting, socketRef]);
}
