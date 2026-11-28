// 회의 화면 전체 — 배치 결정(공유 여부)·상단 바·토스트·컨트롤 바를 조립한다.
// LiveKitRoom 내부에서 렌더해야 한다(hooks가 RoomContext를 필요로 함).
import { memo, useState, useEffect, useCallback, useRef } from 'react';
import {
  useTracks,
  useRemoteParticipants,
  useLocalParticipant,
  useConnectionState,
  useRoomInfo,
  RoomAudioRenderer,
  StartAudio,
} from '@livekit/components-react';
import { Track, ConnectionState, RoomEvent } from 'livekit-client';
import type { TrackReference, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import type { PlayerState } from '@office/shared';
import { MeetingGrid } from './MeetingGrid';
import { MeetingFocus } from './MeetingFocus';
import { MeetingControls } from './MeetingControls';
import { MeetingMinimized } from './MeetingMinimized';
import { MeetingTimer } from './MeetingTimer';
import { MeetingToast, type ToastItem } from './MeetingToast';
import { MeetingChat } from './MeetingChat';
import { useRoomContext } from '@livekit/components-react';

interface MeetingConferenceProps {
  localNickname: string;
  players: Record<string, PlayerState>;
  mapName: string;
  onLeave: () => void;
  /** 최소화 ↔ 펼침 시 Phaser 입력 동결 제어 */
  onFreezeInput: (freeze: boolean) => void;
}

const CHAT_WIDTH = 320;

const connLabel: Record<ConnectionState, string> = {
  [ConnectionState.Connected]: '연결됨',
  [ConnectionState.Connecting]: '연결 중…',
  [ConnectionState.Reconnecting]: '재연결 중…',
  [ConnectionState.Disconnected]: '연결 끊김',
  [ConnectionState.SignalReconnecting]: '재연결 중…',
};

let toastSeq = 0;
function makeToast(text: string): ToastItem {
  return { id: ++toastSeq, text };
}

export const MeetingConference = memo(function MeetingConference({
  localNickname, players, mapName, onLeave, onFreezeInput,
}: MeetingConferenceProps) {
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const remoteParticipants = useRemoteParticipants();
  const connState = useConnectionState();
  const [minimized, setMinimized] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // 카메라 트랙 (로컬 + 리모트, 플레이스홀더 포함)
  const cameraTracks = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }],
  ) as TrackReferenceOrPlaceholder[];

  // 화면 공유 트랙
  const screenTracks = useTracks(
    [Track.Source.ScreenShare],
  ) as TrackReference[];

  const hasScreenShare = screenTracks.length > 0;

  // 토스트 추가 / 3초 후 제거
  const addToast = useCallback((text: string) => {
    const item = makeToast(text);
    setToasts((prev) => [...prev, item]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== item.id)), 3000);
  }, []);

  // 입퇴장·공유 이벤트 → 토스트
  useEffect(() => {
    const getName = (identity: string) => {
      return players[identity]?.nickname ?? identity;
    };

    const onJoin = (p: import('livekit-client').RemoteParticipant) => {
      addToast(`${getName(p.identity)}님이 입장했습니다`);
    };
    const onLeaveEvent = (p: import('livekit-client').RemoteParticipant) => {
      addToast(`${getName(p.identity)}님이 나갔습니다`);
    };
    const onTrackPublished = (
      pub: import('livekit-client').RemoteTrackPublication,
      p: import('livekit-client').RemoteParticipant,
    ) => {
      if (pub.source === Track.Source.ScreenShare) {
        addToast(`${getName(p.identity)}님이 화면 공유를 시작했습니다`);
      }
    };

    room.on(RoomEvent.ParticipantConnected, onJoin);
    room.on(RoomEvent.ParticipantDisconnected, onLeaveEvent);
    room.on(RoomEvent.TrackPublished, onTrackPublished);
    return () => {
      room.off(RoomEvent.ParticipantConnected, onJoin);
      room.off(RoomEvent.ParticipantDisconnected, onLeaveEvent);
      room.off(RoomEvent.TrackPublished, onTrackPublished);
    };
  }, [room, players, addToast]);

  // 재연결 토스트
  useEffect(() => {
    if (connState === ConnectionState.Reconnecting) addToast('재연결 중…');
    if (connState === ConnectionState.Connected) {
      // 처음 연결은 무시, 복구된 경우만
      addToast('연결이 복구됐습니다');
    }
  // connState 변화만 추적
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connState === ConnectionState.Reconnecting]);

  const handleMinimize = useCallback(() => {
    setMinimized(true);
    onFreezeInput(false); // 최소화 중엔 Phaser 입력 허용
  }, [onFreezeInput]);

  const handleExpand = useCallback(() => {
    setMinimized(false);
    onFreezeInput(true); // 펼치면 다시 동결
  }, [onFreezeInput]);

  const totalCount = remoteParticipants.length + 1;
  const localId = localParticipant.identity;

  if (minimized) {
    return (
      <div className="mc-minimized-wrapper">
        <MeetingMinimized
          screenTrack={screenTracks[screenTracks.length - 1] ?? null}
          cameraTracks={cameraTracks}
          onExpand={handleExpand}
          onLeave={onLeave}
        />
      </div>
    );
  }

  return (
    <div className="mc-root">
      {/* RoomAudioRenderer — 정확히 한 번만 마운트 */}
      <RoomAudioRenderer />

      {/* StartAudio — 자동재생 차단 시 가운데 버튼 */}
      <StartAudio label="🔊 소리 켜기" className="mc-start-audio-overlay" />

      {/* 메인 콘텐츠 열 */}
      <div className="mc-content">
        {/* 상단 바 */}
        <header className="mc-header">
          <span className="mc-header__title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ marginRight: 6, opacity: 0.7 }}>
              <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
            </svg>
            회의실 · {mapName}
          </span>
          <span className="mc-header__meta">
            <span className="mc-header__count" aria-label={`참석자 ${totalCount}명`}>
              👥 {totalCount}
            </span>
            <MeetingTimer />
            <span
              className={`mc-header__conn mc-header__conn--${connState}`}
              aria-label={`연결 상태: ${connLabel[connState] ?? connState}`}
            >
              {connLabel[connState] ?? connState}
            </span>
          </span>
        </header>

        {/* 메인 영역 */}
        <main className={`mc-main${hasScreenShare ? ' mc-main--focus' : ''}`}>
          {hasScreenShare ? (
            <MeetingFocus
              screenTracks={screenTracks}
              cameraTracks={cameraTracks}
              localIdentity={localId}
              localNickname={localNickname}
              players={players}
            />
          ) : (
            <MeetingGrid
              tracks={cameraTracks}
              localIdentity={localId}
              localNickname={localNickname}
              players={players}
            />
          )}
        </main>

        {/* 하단 — 컨트롤 + 채팅 토글 버튼 */}
        <div className="mc-bottom">
          <MeetingControls
            onLeave={onLeave}
            onMinimize={handleMinimize}
            chatOpen={chatOpen}
            onChatToggle={() => setChatOpen((v) => !v)}
          />
        </div>
      </div>

      {/* 채팅 사이드 패널 — 항상 마운트해서 useChat 메시지 기록 보존, CSS로 표시/숨김 */}
      <div className={`mc-chat-side${chatOpen ? '' : ' mc-chat-side--hidden'}`} style={{ width: CHAT_WIDTH }}>
        <MeetingChat localNickname={localNickname} open={chatOpen} onClose={() => setChatOpen(false)} />
      </div>

      {/* 토스트 */}
      <MeetingToast toasts={toasts} />
    </div>
  );
});
