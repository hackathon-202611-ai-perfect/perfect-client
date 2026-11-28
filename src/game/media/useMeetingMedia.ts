// 회의실 카메라·마이크 훅: selfZone이 'meeting'이면 각각 켜고, 아니면 끈다.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ZoneKind } from '@office/shared';

/** 회의실 퇴장 후 미디어를 끄기까지 대기하는 시간(ms) — 빠른 들락날락 디바운스 */
const MEDIA_STOP_DELAY = 300;

export type MediaStatus =
  | 'idle'
  | 'requesting'
  | 'on'
  | 'off'
  | 'muted'
  | 'denied'
  | 'no-device'
  | 'in-use'
  | 'unsupported';

export interface MediaDeviceState {
  status: MediaStatus;
  stream: MediaStream | null;
  errorMessage: string | null;
}

export interface MeetingMediaState {
  camera: MediaDeviceState;
  mic: MediaDeviceState;
  toggleMic: () => void;
  toggleCamera: () => void;
}

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((t) => t.stop());
}

function errorToStatus(
  err: unknown,
  kind: 'camera' | 'mic',
): { status: MediaStatus; errorMessage: string } {
  const name = err instanceof Error ? err.name : '';
  const label = kind === 'camera' ? '카메라' : '마이크';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return { status: 'denied', errorMessage: `${label} 권한이 거부되었습니다` };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return { status: 'no-device', errorMessage: `${label}를 찾을 수 없습니다` };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return { status: 'in-use', errorMessage: `${label}를 다른 앱이 사용 중입니다` };
  }
  return { status: 'unsupported', errorMessage: `${label}를 사용할 수 없습니다` };
}

const IDLE: MediaDeviceState = { status: 'idle', stream: null, errorMessage: null };

export function useMeetingMedia(selfZone: ZoneKind, _nickname: string): MeetingMediaState {
  const [camera, setCamera] = useState<MediaDeviceState>(IDLE);
  const [mic, setMic] = useState<MediaDeviceState>(IDLE);

  // 카메라
  const camStreamRef = useRef<MediaStream | null>(null);
  const camReqIdRef = useRef(0);
  const camTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 마이크
  const micStreamRef = useRef<MediaStream | null>(null);
  const micReqIdRef = useRef(0);
  const micTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 마이크 음소거 토글 (track.enabled, 권한 재요청 없음)
  const toggleMic = useCallback(() => {
    const stream = micStreamRef.current;
    if (!stream) return;
    const tracks = stream.getAudioTracks();
    if (tracks.length === 0) return;
    const willMute = tracks[0].enabled;
    tracks.forEach((t) => (t.enabled = !willMute));
    setMic((s) => ({ ...s, status: willMute ? 'muted' : 'on' }));
  }, []);

  // 카메라 ON/OFF 토글 (off: track.stop + stream 해제, on: 재요청)
  const toggleCamera = useCallback(() => {
    setCamera((s) => {
      if (s.status === 'on' || s.status === 'requesting') {
        // 끄기
        stopStream(camStreamRef.current);
        camStreamRef.current = null;
        ++camReqIdRef.current;
        return { status: 'off', stream: null, errorMessage: null };
      }
      if (s.status === 'off') {
        // 다시 켜기
        if (!navigator.mediaDevices?.getUserMedia) {
          return { status: 'unsupported', stream: null, errorMessage: '카메라를 사용할 수 없습니다' };
        }
        const reqId = ++camReqIdRef.current;
        // 비동기 요청은 setState 밖에서 처리
        navigator.mediaDevices
          .getUserMedia({ video: true, audio: false })
          .then((stream) => {
            if (reqId !== camReqIdRef.current) { stopStream(stream); return; }
            camStreamRef.current = stream;
            setCamera({ status: 'on', stream, errorMessage: null });
          })
          .catch((err: unknown) => {
            if (reqId !== camReqIdRef.current) return;
            setCamera({ ...errorToStatus(err, 'camera'), stream: null });
          });
        return { status: 'requesting', stream: null, errorMessage: null };
      }
      return s;
    });
  }, []);

  // 카메라 켜기/끄기
  useEffect(() => {
    if (selfZone === 'meeting') {
      if (camTimerRef.current !== null) {
        clearTimeout(camTimerRef.current);
        camTimerRef.current = null;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamera({ status: 'unsupported', stream: null, errorMessage: '카메라를 사용할 수 없습니다' });
        return;
      }
      if (camStreamRef.current) return;

      const reqId = ++camReqIdRef.current;
      setCamera({ status: 'requesting', stream: null, errorMessage: null });

      navigator.mediaDevices
        .getUserMedia({ video: true, audio: false })
        .then((stream) => {
          if (reqId !== camReqIdRef.current) { stopStream(stream); return; }
          camStreamRef.current = stream;
          setCamera({ status: 'on', stream, errorMessage: null });
        })
        .catch((err: unknown) => {
          if (reqId !== camReqIdRef.current) return;
          setCamera({ ...errorToStatus(err, 'camera'), stream: null });
        });
    } else {
      ++camReqIdRef.current;
      camTimerRef.current = setTimeout(() => {
        camTimerRef.current = null;
        stopStream(camStreamRef.current);
        camStreamRef.current = null;
        setCamera(IDLE);
      }, MEDIA_STOP_DELAY);
    }
  }, [selfZone]);

  // 마이크 켜기/끄기
  useEffect(() => {
    if (selfZone === 'meeting') {
      if (micTimerRef.current !== null) {
        clearTimeout(micTimerRef.current);
        micTimerRef.current = null;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setMic({ status: 'unsupported', stream: null, errorMessage: '마이크를 사용할 수 없습니다' });
        return;
      }
      if (micStreamRef.current) return;

      const reqId = ++micReqIdRef.current;
      setMic({ status: 'requesting', stream: null, errorMessage: null });

      navigator.mediaDevices
        .getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false,
        })
        .then((stream) => {
          if (reqId !== micReqIdRef.current) { stopStream(stream); return; }
          micStreamRef.current = stream;
          // 트랙 연결 끊김 감지
          stream.getAudioTracks().forEach((track) => {
            track.onended = () => {
              setMic((s) =>
                s.stream === stream
                  ? { status: 'no-device', stream: null, errorMessage: '마이크 연결이 끊겼습니다' }
                  : s,
              );
            };
          });
          setMic({ status: 'on', stream, errorMessage: null });
        })
        .catch((err: unknown) => {
          if (reqId !== micReqIdRef.current) return;
          setMic({ ...errorToStatus(err, 'mic'), stream: null });
        });
    } else {
      ++micReqIdRef.current;
      micTimerRef.current = setTimeout(() => {
        micTimerRef.current = null;
        stopStream(micStreamRef.current);
        micStreamRef.current = null;
        setMic(IDLE);
      }, MEDIA_STOP_DELAY);
    }
  }, [selfZone]);

  // 언마운트 cleanup
  useEffect(() => {
    return () => {
      if (camTimerRef.current !== null) clearTimeout(camTimerRef.current);
      if (micTimerRef.current !== null) clearTimeout(micTimerRef.current);
      ++camReqIdRef.current;
      ++micReqIdRef.current;
      stopStream(camStreamRef.current);
      stopStream(micStreamRef.current);
      camStreamRef.current = null;
      micStreamRef.current = null;
    };
  }, []);

  return { camera, mic, toggleMic, toggleCamera };
}
