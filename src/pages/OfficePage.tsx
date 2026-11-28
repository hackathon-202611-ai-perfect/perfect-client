// /office/:mapId — 인증 확인 → Phaser 오피스에 접속하고 HUD를 캔버스 위에 띄운다.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { DEFAULT_APPEARANCE } from '@office/shared';
import { loadProfile, saveProfile } from '../lib/profile';
import { walletApi, type WalletData } from '../lib/walletApi';
import type { QuestId } from '../lib/quests';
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
import { LeaderInstructionModal } from '../checklist/LeaderInstructionModal';
import { MemberChecklistCard } from '../checklist/MemberChecklistCard';
import { ToastStack } from '../checklist/ToastStack';
import { useToast } from '../checklist/useToast';
import { useMemberAuth } from '../checklist/AuthContext';
import { TopMenuBar } from '../components/TopMenuBar';
import { MyInfoModal } from '../components/MyInfoModal';
import '../game/office.css';

const TOP_BAR_HEIGHT = 52;

export default function OfficePage() {
  const { mapId } = useParams<{ mapId: string }>();
  const { member, logout } = useMemberAuth();
  const navigate = useNavigate();

  // 로그인한 멤버 이름으로 프로필 자동 보장
  const profile = useMemo(() => {
    const p = loadProfile();
    if (p && p.nickname.trim()) return p;
    if (member) {
      const generated = { nickname: member.username, appearance: DEFAULT_APPEARANCE };
      saveProfile(generated);
      return generated;
    }
    return null;
  }, [member]);

  const containerRef = useRef<HTMLDivElement>(null);
  const { state, socket, messages, sendChat, retry, zoomStep, goRestroom, notifyDelivery } = useOfficeSession(mapId, profile, containerRef);

  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sitCount, setSitCount] = useState(0);
  const [sitting, setSitting] = useState(false);
  const [coins, setCoins] = useState(0);
  const [claimedIds, setClaimedIds] = useState<QuestId[]>([]);
  const [questOpen, setQuestOpen] = useState(false);
  const [myInfoOpen, setMyInfoOpen] = useState(false);

  const { toasts, push: pushToast, dismiss } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);

  // task:assigned → 내 할 일에 해당하면 배달 NPC 연출 + 토스트 + 체크리스트 오픈
  useEffect(() => {
    if (!socket || !state.selfId) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handler = (payload: any) => {
      const myTasks = Array.isArray(payload.tasks)
        ? payload.tasks.filter((t: { assignee_id?: string }) => t.assignee_id === state.selfId)
        : [];
      if (myTasks.length === 0) return;

      const senderName: string = payload.authorName ?? '팀원';
      notifyDelivery(senderName, myTasks.length);
      pushToast(`📦 ${senderName}님이 업무 ${myTasks.length}개를 배정했습니다`, 'ok');
      setChecklistOpen(true);
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (socket as any).on('task:assigned', handler);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return () => { (socket as any).off('task:assigned', handler); };
  }, [socket, state.selfId, notifyDelivery, pushToast]);

  // 서버에서 wallet 데이터 로드
  useEffect(() => {
    walletApi.load().then((data: WalletData) => {
      setCoins(data.coins);
      setClaimedIds(data.claimedQuests as QuestId[]);
    }).catch(() => {});
  }, []);

  // 접속 시간 카운터 (ready 단계에서만 카운트)
  useEffect(() => {
    if (state.phase !== 'ready') return;
    const id = setInterval(() => setSessionSeconds((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [state.phase]);

  // 5분마다 idle 보상 (서버에 add-coins)
  useEffect(() => {
    if (state.phase !== 'ready') return;
    const id = setInterval(async () => {
      try {
        const { coins: c } = await walletApi.addCoins(20);
        setCoins(c);
      } catch {}
    }, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [state.phase]);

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

  return (
    <div className="office-root">
      {/* 상단 메뉴바 — position:fixed, top:0 */}
      {member && (
        <TopMenuBar
          member={member}
          onMyInfo={() => setMyInfoOpen(true)}
          onCustomize={() => navigate('/customize')}
          onLogout={logout}
        />
      )}

      {/* 캔버스 — 메뉴바 높이만큼 아래로 */}
      <div
        className="office-canvas"
        ref={containerRef}
        style={{ top: TOP_BAR_HEIGHT, bottom: 0, left: 0, right: 0 }}
      />

      {state.phase === 'ready' && (
        <div className="office-hud" style={{ top: TOP_BAR_HEIGHT }}>
          <div className="office-top">
            <StatusPanel mapName={state.mapName} connected={state.connected} zone={state.selfZone} />
            <SessionTimer />
            <PlayerList players={state.players} selfId={state.selfId} selfZone={state.selfZone} />
          </div>
          <button
            type="button"
            className="office-restroom-btn office-restroom-btn--left"
            onClick={goRestroom}
          >
            화장실
          </button>
          <button
            type="button"
            className="office-restroom-btn office-restroom-btn--right"
            onClick={goRestroom}
          >
            화장실
          </button>
          {state.selfZone === 'meeting' && <MeetingBanner />}
          <SitHint zone={state.selfZone} sitting={sitting} />
          {questOpen && (
            <QuestPanel
              sessionSeconds={sessionSeconds}
              sitCount={sitCount}
              claimedIds={claimedIds}
              onCoinsChange={setCoins}
              onClaimedChange={setClaimedIds}
              onClose={() => setQuestOpen(false)}
            />
          )}
          <ChatPanel messages={messages} onSend={sendChat} />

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
            onInstructClick={() => setModalOpen(true)}
            onChecklistClick={() => setChecklistOpen((v) => !v)}
            checklistOpen={checklistOpen}
          />
        </div>
      )}

      <SessionOverlay phase={state.phase} error={state.error} onRetry={retry} />

      {modalOpen && (
        <LeaderInstructionModal
          authorId={state.selfId ?? 'unknown'}
          members={[]}
          onClose={() => setModalOpen(false)}
          onAssigned={() => {}}
          pushToast={pushToast}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismiss} />

      {myInfoOpen && member && (
        <MyInfoModal member={member} onClose={() => setMyInfoOpen(false)} />
      )}
    </div>
  );
}
