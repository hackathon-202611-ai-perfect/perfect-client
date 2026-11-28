// /office/:mapId — 프로필 확인 후 Phaser 오피스에 접속하고 HUD 를 캔버스 위에 띄운다.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { LeaderInstructionModal } from '../checklist/LeaderInstructionModal';
import { MemberChecklistCard } from '../checklist/MemberChecklistCard';
import { ToastStack } from '../checklist/ToastStack';
import { useToast } from '../checklist/useToast';
import { PreJoinModal } from '../game/meeting/PreJoinModal';
import type { LocalUserChoices } from '@livekit/components-react';
import '../game/office.css';

export default function OfficePage() {
  const { mapId } = useParams<{ mapId: string }>();
  const profile = useMemo(() => {
    const p = loadProfile();
    return p && p.nickname.trim() ? p : null;
  }, [mapId]);
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, socket, messages, sendChat, retry, zoomStep, admitMeeting, freezeInput } = useOfficeSession(mapId, profile, containerRef);

  const sessionSecondsRef = useRef(0);
  const [sitCount, setSitCount] = useState(0);
  const [sitting, setSitting] = useState(false);
  const [coins, setCoins] = useState(() => getCoins());
  const [questOpen, setQuestOpen] = useState(false);
  // QuestPanel 에 넘기는 snapshot — QuestPanel 이 열릴 때만 갱신, 1초 타이머가 OfficePage 를 다시 그리지 않음
  const [questSnapshot, setQuestSnapshot] = useState({ sessionSeconds: 0, sitCount: 0 });

  const handlePreJoin = useCallback((choices: LocalUserChoices) => {
    setMeetingChoices(choices);
    setPreJoinOpen(false);
    admitMeeting();
    freezeInput(false);
  }, [admitMeeting, freezeInput]);

  const handlePreJoinCancel = useCallback(() => {
    setPreJoinOpen(false);
    freezeInput(false);
  }, [freezeInput]);

  const { toasts, push: pushToast, dismiss } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [preJoinOpen, setPreJoinOpen] = useState(false);
  const [meetingChoices, setMeetingChoices] = useState<LocalUserChoices | null>(null);

  // meeting 경계 접촉 → PreJoin 팝업 열기 + Phaser 입력 동결
  // selfZone === 'meeting' 이면 이미 입장한 상태이므로 팝업을 열지 않는다
  const prevKnockRef = useRef(0);
  useEffect(() => {
    if (
      state.meetingKnock > prevKnockRef.current &&
      !preJoinOpen &&
      !meetingChoices &&
      state.selfZone !== 'meeting'
    ) {
      prevKnockRef.current = state.meetingKnock;
      setPreJoinOpen(true);
      freezeInput(true);
    }
  }, [state.meetingKnock, preJoinOpen, meetingChoices, state.selfZone, freezeInput]);

  // meeting zone 이탈 시 허가 초기화
  useEffect(() => {
    if (state.selfZone !== 'meeting') {
      setMeetingChoices(null);
      prevKnockRef.current = state.meetingKnock;
    }
  // meetingKnock 변화는 여기서 무시
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.selfZone]);

  // 접속 시간 카운터 — ref 에만 쌓아 OfficePage 재렌더 없음
  useEffect(() => {
    if (state.phase !== 'ready') return;
    const id = setInterval(() => { sessionSecondsRef.current += 1; }, 1000);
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
          {state.selfZone === 'meeting' && !preJoinOpen && (
            <MeetingBanner onJoinClick={() => { setPreJoinOpen(true); freezeInput(true); }} />
          )}
          <SitHint zone={state.selfZone} sitting={sitting} />
          {questOpen && (
            <QuestPanel
              sessionSeconds={questSnapshot.sessionSeconds}
              sitCount={questSnapshot.sitCount}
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
            onQuestToggle={() => {
              setQuestOpen((v) => {
                if (!v) setQuestSnapshot({ sessionSeconds: sessionSecondsRef.current, sitCount });
                return !v;
              });
            }}
            onInstructClick={() => setModalOpen(true)}
            onChecklistClick={() => setChecklistOpen((v) => !v)}
            checklistOpen={checklistOpen}
          />
        </div>
      )}

      {preJoinOpen && (
        <PreJoinModal
          nickname={profile.nickname}
          onJoin={handlePreJoin}
          onCancel={handlePreJoinCancel}
        />
      )}

      <SessionOverlay phase={state.phase} error={state.error} onRetry={retry} />

      {/* 업무지시 모달 */}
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
    </div>
  );
}
