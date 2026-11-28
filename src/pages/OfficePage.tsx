// /office/:mapId — 프로필 확인 후 Phaser 오피스에 접속하고 HUD 를 캔버스 위에 띄운다.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { loadProfile } from '../lib/profile';
import { getCoins } from '../lib/wallet';
import { useOfficeSession } from '../game/useOfficeSession';
import { StatusPanel } from '../game/hud/StatusPanel';
import { SessionTimer } from '../game/hud/SessionTimer';
import { PlayerList } from '../game/hud/PlayerList';
import { ChatPanel } from '../game/hud/ChatPanel';
import { BottomBar } from '../game/hud/BottomBar';
import { MeetingBanner } from '../game/hud/MeetingBanner';
import { SessionOverlay } from '../game/hud/SessionOverlay';
import { QuestPanel } from '../game/hud/QuestPanel';
import { SitHint } from '../game/hud/SitHint';
import { EntryLobbyModal } from '../checklist/EntryLobbyModal';
import { LeaderInstructionModal } from '../checklist/LeaderInstructionModal';
import { MemberChecklistCard } from '../checklist/MemberChecklistCard';
import { ToastStack } from '../checklist/ToastStack';
import { useToast } from '../checklist/useToast';
import { canInstruct } from '../checklist/roleUtils';
import { useUserSession } from '../checklist/useUserSession';
import '../game/office.css';

export default function OfficePage() {
  const { mapId } = useParams<{ mapId: string }>();
  const profile = useMemo(() => {
    const p = loadProfile();
    return p && p.nickname.trim() ? p : null;
  }, [mapId]);
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, socket, messages, sendChat, retry, zoomStep } = useOfficeSession(mapId, profile, containerRef);

  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sitCount, setSitCount] = useState(0);
  const [sitting, setSitting] = useState(false);
  const [coins, setCoins] = useState(() => getCoins());
  const [questOpen, setQuestOpen] = useState(false);

  const { toasts, push: pushToast, dismiss } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const { session: userSession, enter: enterSession } = useUserSession();

  // 접속 시간 카운터 (ready 단계에서만 카운트)
  useEffect(() => {
    if (state.phase !== 'ready') return;
    const id = setInterval(() => setSessionSeconds((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [state.phase]);

  // 버스에서 앉기 이벤트 수신 — useOfficeSession 버스는 외부로 노출되지 않으므로
  // bus 이벤트 대신 커스텀 DOM 이벤트로 Phaser → React 연결
  useEffect(() => {
    const handler = (e: Event) => {
      const isSitting = (e as CustomEvent<boolean>).detail;
      setSitting(isSitting);
      if (isSitting) setSitCount((n) => n + 1);
    };
    window.addEventListener('office:sit', handler);
    return () => window.removeEventListener('office:sit', handler);
  }, []);

  if (!mapId) return <Navigate to="/" replace />;
  if (!profile) return <Navigate to={`/join/${mapId}`} replace />;

  // 세션(직급) 미선택 시 입장 모달 표시
  if (!userSession) {
    return <EntryLobbyModal onEnter={enterSession} />;
  }

  return (
    <div className="office-root">
      <div className="office-canvas" ref={containerRef} />

      {state.phase === 'ready' && (
        <div className="office-hud">
          <div className="office-top">
            <StatusPanel mapName={state.mapName} connected={state.connected} zone={state.selfZone} />
            <SessionTimer />
            <PlayerList players={state.players} selfId={state.selfId} selfZone={state.selfZone} />
          </div>
          {state.selfZone === 'meeting' && <MeetingBanner />}
          <SitHint zone={state.selfZone} sitting={sitting} />
          {questOpen && (
            <QuestPanel
              sessionSeconds={sessionSeconds}
              sitCount={sitCount}
              onCoinsChange={setCoins}
              onClose={() => setQuestOpen(false)}
            />
          )}
          <ChatPanel messages={messages} onSend={sendChat} />

          {/* 체크리스트 패널 (토글) */}
          {checklistOpen && (
            <div style={{
              position: 'absolute', top: 60, right: 12, zIndex: 20,
              width: 320, maxWidth: 'calc(100vw - 24px)',
            }}>
              <MemberChecklistCard
                myId={state.selfId ?? ''}
                socket={socket}
              />
            </div>
          )}

          <BottomBar
            mapId={mapId}
            zoom={state.zoom}
            onZoomStep={zoomStep}
            coins={coins}
            questOpen={questOpen}
            onQuestToggle={() => setQuestOpen((v) => !v)}
            onInstructClick={canInstruct(userSession.role) ? () => setModalOpen(true) : undefined}
            onChecklistClick={() => setChecklistOpen((v) => !v)}
            checklistOpen={checklistOpen}
          />
        </div>
      )}

      <SessionOverlay phase={state.phase} error={state.error} onRetry={retry} />

      {/* 업무지시 모달 (admin/lead만) */}
      {modalOpen && canInstruct(userSession.role) && (
        <LeaderInstructionModal
          authorId={userSession.id}
          userSession={userSession}
          members={[]}
          onClose={() => setModalOpen(false)}
          onAssigned={() => {}}
          pushToast={pushToast}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
