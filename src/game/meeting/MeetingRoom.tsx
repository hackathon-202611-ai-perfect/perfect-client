// 회의실 LiveKit 연결 + VideoConference 오버레이.
// admitted=true 이고 zone=meeting 인 동안 토큰을 발급받아 연결한다.
// 나가기 버튼(onDisconnected) 또는 zone 이탈 시 연결 해제.
// 주의: serverUrl/token/audio/video props 가 바뀌면 LiveKitRoom 이 재연결한다 — useMemo 필수.
import { memo, useCallback, useMemo } from 'react';
import { LiveKitRoom, VideoConference, RoomAudioRenderer } from '@livekit/components-react';
import type { LocalUserChoices } from '@livekit/components-react';
import type { AudioCaptureOptions, VideoCaptureOptions } from 'livekit-client';
import type { OfficeSocket } from '../net/socket';
import { useMeetingToken } from './useMeetingToken';
import './MeetingRoom.css';

interface MeetingRoomProps {
  /** 소켓 토큰 요청용 */
  socket: OfficeSocket | null;
  /** admitted=true && zone=meeting 일 때 true */
  active: boolean;
  /** PreJoin 에서 고른 장치·켜기/끄기 */
  choices: LocalUserChoices;
  /** VideoConference 나가기 → 호출부에서 zone 초기화 처리 */
  onLeave: () => void;
  /** 오버레이 닫기 (에러 상태 or 취소) */
  onClose: () => void;
}

export const MeetingRoom = memo(function MeetingRoom({
  socket, active, choices, onLeave, onClose,
}: MeetingRoomProps) {
  const tokenState = useMeetingToken(socket, active);

  // audio/video 에 직접 AudioCaptureOptions / VideoCaptureOptions 를 넘겨 장치를 고정한다.
  // choices 의 deviceId 필드 레퍼런스가 바뀌지 않으면 LiveKitRoom 이 재연결하지 않음.
  const audioOptions = useMemo<AudioCaptureOptions | boolean>(() => {
    if (!choices.audioEnabled) return false;
    return choices.audioDeviceId ? { deviceId: choices.audioDeviceId } : true;
  }, [choices.audioEnabled, choices.audioDeviceId]);

  const videoOptions = useMemo<VideoCaptureOptions | boolean>(() => {
    if (!choices.videoEnabled) return false;
    return choices.videoDeviceId ? { deviceId: choices.videoDeviceId } : true;
  }, [choices.videoEnabled, choices.videoDeviceId]);

  const handleDisconnected = useCallback(() => {
    onLeave();
  }, [onLeave]);

  if (!active) return null;

  if (tokenState.status === 'idle' || tokenState.status === 'pending') {
    return (
      <div className="meeting-overlay meeting-overlay--loading">
        <div className="meeting-loading">
          <div className="meeting-loading__spinner" />
          <p>회의실 연결 중…</p>
        </div>
      </div>
    );
  }

  if (tokenState.status === 'error') {
    return (
      <div className="meeting-overlay meeting-overlay--error">
        <div className="meeting-error">
          <p className="meeting-error__message">{tokenState.message}</p>
          <div className="meeting-error__actions">
            <button type="button" className="meeting-error__retry" onClick={onClose}>
              닫기
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="meeting-overlay">
      <LiveKitRoom
        serverUrl={tokenState.url}
        token={tokenState.token}
        connect={true}
        video={videoOptions}
        audio={audioOptions}
        onDisconnected={handleDisconnected}
        className="meeting-livekit-room"
      >
        <VideoConference />
        {/* RoomAudioRenderer: VideoConference 에 포함 여부 불명확 → 중복 마운트 방지를 위해 제외하고 VideoConference 에 위임 */}
        <RoomAudioRenderer />
      </LiveKitRoom>
    </div>
  );
});
