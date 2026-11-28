// 화면 오른쪽 아래 카메라 미리보기 타일: 내 카메라 영상과 상태 오버레이를 표시한다.
import { useEffect, useRef } from 'react';
import type { CameraStatus } from '../media/useMeetingCamera';

interface CameraPreviewProps {
  stream: MediaStream | null;
  nickname: string;
  status: CameraStatus;
}

/** 에러 상태일 때 보여줄 한국어 메시지 */
const ERROR_MESSAGES: Partial<Record<CameraStatus, string>> = {
  denied: '카메라 권한이 거부되었습니다',
  'no-device': '카메라를 찾을 수 없습니다',
  'in-use': '카메라를 다른 앱이 사용 중입니다',
  unsupported: '카메라를 사용할 수 없습니다',
};

export function CameraPreview({ stream, nickname, status }: CameraPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (stream) {
      video.srcObject = stream;
    } else {
      video.srcObject = null;
    }
  }, [stream]);

  // idle이면 렌더 안 함
  if (status === 'idle') return null;

  const errorMessage = ERROR_MESSAGES[status];

  return (
    <div className="camera-preview" aria-label="내 카메라 미리보기">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{ transform: 'scaleX(-1)' }}
        aria-hidden={!stream}
      />
      {status === 'requesting' && (
        <div className="camera-preview__overlay">
          <div className="office-spinner" />
          <span>카메라를 켜는 중...</span>
        </div>
      )}
      {errorMessage && (
        <div className="camera-preview__overlay camera-preview__overlay--error">
          <span>⚠</span>
          <span>{errorMessage}</span>
        </div>
      )}
      <div className="camera-preview__name">{nickname}</div>
    </div>
  );
}
