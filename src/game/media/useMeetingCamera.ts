// 회의실 카메라 훅: selfZone이 'meeting'이면 카메라를 켜고, 아니면 끈다.
import { useEffect, useRef, useState } from 'react';
import type { ZoneKind } from '@office/shared';

/** 회의실 퇴장 후 카메라를 끄기까지 대기하는 시간(ms) — 빠른 들락날락 디바운스 */
const CAMERA_STOP_DELAY = 300;

export type CameraStatus = 'idle' | 'requesting' | 'on' | 'denied' | 'no-device' | 'in-use' | 'unsupported';

export interface MeetingCameraState {
  status: CameraStatus;
  stream: MediaStream | null;
  errorMessage: string | null;
}

function stopStream(stream: MediaStream | null) {
  if (!stream) return;
  stream.getTracks().forEach((t) => t.stop());
}

function errorToStatus(err: unknown): { status: CameraStatus; errorMessage: string } {
  const name = err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return { status: 'denied', errorMessage: '카메라 권한이 거부되었습니다' };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return { status: 'no-device', errorMessage: '카메라를 찾을 수 없습니다' };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return { status: 'in-use', errorMessage: '카메라를 다른 앱이 사용 중입니다' };
  }
  return { status: 'unsupported', errorMessage: '카메라를 사용할 수 없습니다' };
}

export function useMeetingCamera(selfZone: ZoneKind, _nickname: string): MeetingCameraState {
  const [cameraState, setCameraState] = useState<MeetingCameraState>({
    status: 'idle',
    stream: null,
    errorMessage: null,
  });

  // 현재 활성 stream 추적 — cleanup에서 stop하기 위해 ref로 관리
  const streamRef = useRef<MediaStream | null>(null);
  // 요청 번호: 응답 전에 나간 경우를 감지
  const reqIdRef = useRef(0);
  // 퇴장 디바운스 타이머
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (selfZone === 'meeting') {
      // 퇴장 타이머가 있으면 취소 (빠른 재진입)
      if (stopTimerRef.current !== null) {
        clearTimeout(stopTimerRef.current);
        stopTimerRef.current = null;
      }

      // navigator.mediaDevices 미지원(HTTP 환경 등)
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState({ status: 'unsupported', stream: null, errorMessage: '카메라를 사용할 수 없습니다' });
        return;
      }

      // 이미 켜져 있으면 재요청 안 함
      if (streamRef.current) return;

      const reqId = ++reqIdRef.current;
      setCameraState({ status: 'requesting', stream: null, errorMessage: null });

      navigator.mediaDevices
        .getUserMedia({ video: true, audio: false })
        .then((stream) => {
          // 늦은 응답: 이미 나갔거나 다른 요청이 덮었으면 즉시 stop
          if (reqId !== reqIdRef.current) {
            stopStream(stream);
            return;
          }
          streamRef.current = stream;
          setCameraState({ status: 'on', stream, errorMessage: null });
        })
        .catch((err: unknown) => {
          if (reqId !== reqIdRef.current) return;
          setCameraState({ ...errorToStatus(err), stream: null });
        });
    } else {
      // 회의실 퇴장: 디바운스 후 stop
      const reqId = ++reqIdRef.current; // 진행 중 요청 무효화
      void reqId;

      stopTimerRef.current = setTimeout(() => {
        stopTimerRef.current = null;
        stopStream(streamRef.current);
        streamRef.current = null;
        setCameraState({ status: 'idle', stream: null, errorMessage: null });
      }, CAMERA_STOP_DELAY);
    }
  }, [selfZone]);

  // 언마운트 / React StrictMode cleanup: 트랙 즉시 정리
  useEffect(() => {
    return () => {
      if (stopTimerRef.current !== null) {
        clearTimeout(stopTimerRef.current);
        stopTimerRef.current = null;
      }
      reqIdRef.current++; // 늦은 응답 무효화
      stopStream(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  return cameraState;
}
