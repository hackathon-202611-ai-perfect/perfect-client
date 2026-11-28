// 회의실 LiveKit 연결 오버레이.
// admitted=true 이고 zone=meeting 인 동안 토큰을 발급받아 연결한다.
// VideoConference 대신 MeetingConference 를 써서 한국어 UI를 완성한다.
// RoomAudioRenderer 는 MeetingConference 내부에서 정확히 한 번 마운트된다.
import { memo, useCallback, useMemo } from 'react';
import { LiveKitRoom } from '@livekit/components-react';
import type { LocalUserChoices } from '@livekit/components-react';
import type { AudioCaptureOptions, VideoCaptureOptions } from 'livekit-client';
import type { OfficeSocket } from '../net/socket';
import type { PlayerState } from '@office/shared';
import { useMeetingToken } from './useMeetingToken';
import { MeetingConference } from './MeetingConference';
import '@livekit/components-styles';
import './MeetingRoom.css';

interface MeetingRoomProps {
  socket: OfficeSocket | null;
  active: boolean;
  choices: LocalUserChoices;
  onLeave: () => void;
  onClose: () => void;
  /** 최소화/펼침 시 Phaser 입력 동결 제어 */
  onFreezeInput: (freeze: boolean) => void;
  /** 상단 바에 표시할 맵 이름 */
  mapName: string;
  /** 오피스 플레이어 목록 — 아바타 외형용 */
  players: Record<string, PlayerState>;
  localNickname: string;
}

export const MeetingRoom = memo(function MeetingRoom({
  socket, active, choices, onLeave, onClose, onFreezeInput, mapName, players, localNickname,
}: MeetingRoomProps) {
  const tokenState = useMeetingToken(socket, active);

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
        <MeetingConference
          localNickname={localNickname}
          players={players}
          mapName={mapName}
          onLeave={onLeave}
          onFreezeInput={onFreezeInput}
        />
      </LiveKitRoom>
    </div>
  );
});
