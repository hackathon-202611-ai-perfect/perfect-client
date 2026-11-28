// 화면 오른쪽 아래 카메라 미리보기 타일: 내 카메라 영상, 마이크 상태, 입력 레벨을 표시한다.
import { useEffect, useRef, useState } from 'react';
import type { MediaStatus } from '../media/useMeetingMedia';
import { createAudioLevelMonitor } from '../media/audioLevel';
import { MicIndicator } from './MicIndicator';

interface CameraPreviewProps {
  cameraStream: MediaStream | null;
  cameraStatus: MediaStatus;
  micStream: MediaStream | null;
  micStatus: MediaStatus;
  nickname: string;
  onToggleMic: () => void;
  onToggleCamera: () => void;
}

const CAM_ERROR_MESSAGES: Partial<Record<MediaStatus, string>> = {
  denied: '카메라 권한이 거부되었습니다',
  'no-device': '카메라를 찾을 수 없습니다',
  'in-use': '카메라를 다른 앱이 사용 중입니다',
  unsupported: '카메라를 사용할 수 없습니다',
};

export function CameraPreview({
  cameraStream,
  cameraStatus,
  micStream,
  micStatus,
  nickname,
  onToggleMic,
  onToggleCamera,
}: CameraPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [micLevel, setMicLevel] = useState(0);

  // 카메라 스트림 연결
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = cameraStream ?? null;
  }, [cameraStream]);

  // 마이크 레벨 모니터링
  useEffect(() => {
    if (!micStream || micStatus !== 'on') {
      setMicLevel(0);
      return;
    }
    const cleanup = createAudioLevelMonitor(micStream, setMicLevel);
    return cleanup;
  }, [micStream, micStatus]);

  // 타일을 보여줄 조건: 카메라 또는 마이크가 idle이 아님
  if (cameraStatus === 'idle' && micStatus === 'idle') return null;

  const camErrorMessage = CAM_ERROR_MESSAGES[cameraStatus];

  return (
    <div className="camera-preview" aria-label="내 카메라 미리보기">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{ transform: 'scaleX(-1)' }}
        aria-hidden={!cameraStream}
      />
      {cameraStatus === 'requesting' && (
        <div className="camera-preview__overlay">
          <div className="office-spinner" />
          <span>카메라를 켜는 중...</span>
        </div>
      )}
      {camErrorMessage && (
        <div className="camera-preview__overlay camera-preview__overlay--error">
          <span>⚠</span>
          <span>{camErrorMessage}</span>
        </div>
      )}
      <div className="camera-preview__controls">
        <button
          className="office-btn office-btn--icon"
          onClick={onToggleCamera}
          aria-label="카메라 켜기/끄기"
          aria-pressed={cameraStatus === 'off'}
          type="button"
          title={cameraStatus === 'off' ? '카메라 켜기' : '카메라 끄기'}
        >
          {cameraStatus === 'off' ? '📷' : '🎥'}
        </button>
        <MicIndicator status={micStatus} level={micLevel} onToggleMute={onToggleMic} />
      </div>
      <div className="camera-preview__name">{nickname}</div>
    </div>
  );
}
