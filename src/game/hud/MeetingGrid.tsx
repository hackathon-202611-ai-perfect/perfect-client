// 회의실 참석자 타일 그리드: 내 타일 + 원격 참석자 타일을 격자로 보여줍니다.
import type { Appearance, PlayerState } from '@office/shared';
import type { RemoteParticipantInfo } from '../media/meetingRoom';
import type { RoomConnectionStatus } from '../media/useMeetingRoom';
import { ParticipantTile } from './ParticipantTile';

interface MeetingGridProps {
  selfNickname: string;
  selfAppearance: Appearance;
  selfStream: MediaStream | null;
  selfMuted: boolean;
  selfSpeaking: boolean;
  participants: RemoteParticipantInfo[];
  players: Record<string, PlayerState>;
  status: RoomConnectionStatus;
  errorMessage: string | null;
  canPlayAudio: boolean;
  onStartAudio: () => void;
}

export function MeetingGrid({
  selfNickname,
  selfAppearance,
  selfStream,
  selfMuted,
  selfSpeaking,
  participants,
  players,
  status,
  errorMessage,
  canPlayAudio,
  onStartAudio,
}: MeetingGridProps) {
  if (status === 'idle') return null;

  const selfInfo: RemoteParticipantInfo = {
    identity: '__self__',
    name: selfNickname,
    isSpeaking: selfSpeaking,
    isMuted: selfMuted,
    cameraPublication: undefined,
    micPublication: undefined,
  };

  return (
    <div className="meeting-grid" aria-label="회의실 참석자">
      {/* 오디오 자동재생 차단 안내 */}
      {!canPlayAudio && (
        <button
          className="meeting-grid__audio-btn office-btn office-btn--primary"
          onClick={onStartAudio}
          type="button"
          aria-label="회의 소리 켜기"
        >
          🔊 소리 켜기
        </button>
      )}

      {/* 연결 상태 오류 */}
      {(status === 'failed' || errorMessage) && (
        <div className="meeting-grid__error" role="alert">
          {errorMessage ?? '회의 서버에 연결할 수 없습니다'}
        </div>
      )}

      {status === 'connecting' || status === 'requesting-token' ? (
        <div className="meeting-grid__connecting" aria-live="polite">
          <div className="office-spinner" />
          <span>회의실 연결 중...</span>
        </div>
      ) : (
        <div className="meeting-grid__tiles">
          {/* 내 타일 */}
          <ParticipantTile
            participant={selfInfo}
            appearance={selfAppearance}
            isSelf
            selfStream={selfStream}
          />

          {/* 원격 참석자 타일 */}
          {participants.map((p) => {
            const player = Object.values(players).find((pl) => pl.id === p.identity);
            return (
              <ParticipantTile
                key={p.identity}
                participant={p}
                appearance={player?.appearance}
              />
            );
          })}
        </div>
      )}

      {status === 'reconnecting' && (
        <div className="meeting-grid__reconnecting" role="status" aria-live="polite">
          재연결 중...
        </div>
      )}
    </div>
  );
}
