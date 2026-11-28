// /office/:mapId — 프로필 확인 후 Phaser 오피스에 접속하고 HUD 를 캔버스 위에 띄운다.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { loadProfile } from '../lib/profile';
import { walletApi, type WalletData } from '../lib/walletApi';
import type { QuestId } from '../lib/quests';
import { useOfficeSession } from '../game/useOfficeSession';
import { useMeetingMedia } from '../game/media/useMeetingMedia';
import { useMeetingRoom } from '../game/media/useMeetingRoom';
import { StatusPanel } from '../game/hud/StatusPanel';
import { SessionTimer } from '../game/hud/SessionTimer';
import { PlayerList } from '../game/hud/PlayerList';
import { ChatPanel } from '../game/hud/ChatPanel';
import { BottomBar } from '../game/hud/BottomBar';
import { MeetingBanner } from '../game/hud/MeetingBanner';
import { MeetingGrid } from '../game/hud/MeetingGrid';
import { CameraPreview } from '../game/hud/CameraPreview';
import { SessionOverlay } from '../game/hud/SessionOverlay';
import { QuestPanel } from '../game/hud/QuestPanel';
import { SitHint } from '../game/hud/SitHint';
import { LeaderInstructionModal } from '../checklist/LeaderInstructionModal';
import { MemberChecklistCard } from '../checklist/MemberChecklistCard';
import { ToastStack } from '../checklist/ToastStack';
import { useToast } from '../checklist/useToast';
import { PreJoinModal } from '../game/meeting/PreJoinModal';
import { MeetingRoom } from '../game/meeting/MeetingRoom';
import type { LocalUserChoices } from '@livekit/components-react';
import '../game/office.css';

export default function OfficePage() {
  const { mapId } = useParams<{ mapId: string }>();
  const profile = useMemo(() => {
    const p = loadProfile();
    return p && p.nickname.trim() ? p : null;
  }, [mapId]);
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, socket, socketRef, messages, sendChat, retry, zoomStep, admitMeeting, freezeInput, goRestroom, goMeeting } = useOfficeSession(mapId, profile, containerRef);
  const { camera, mic, toggleMic, toggleCamera } = useMeetingMedia(state.selfZone, profile?.nickname ?? '');
  const { status: roomStatus, errorMessage: roomError, participants, canPlayAudio, startAudio } = useMeetingRoom({
    socket: socketRef.current,
    selfZone: state.selfZone,
    camera,
    mic,
  });

  const sessionSecondsRef = useRef(0);
  const [sitCount, setSitCount] = useState(0);
  const [sitting, setSitting] = useState(false);
  const [coins, setCoins] = useState(0);
  const [claimedIds, setClaimedIds] = useState<QuestId[]>([]);
  const [questOpen, setQuestOpen] = useState(false);
  // QuestPanel 에 넘기는 snapshot — QuestPanel 이 열릴 때만 갱신, 1초 타이머가 OfficePage 를 다시 그리지 않음
  const [questSnapshot, setQuestSnapshot] = useState({ sessionSeconds: 0, sitCount: 0 });

  const handlePreJoin = useCallback((choices: LocalUserChoices) => {
    setMeetingChoices(choices);
    setPreJoinOpen(false);
    admitMeeting();
    // 회의 오버레이가 뜨는 동안 Phaser 입력 동결 유지 (MeetingRoom 이 닫힐 때 해제)
    freezeInput(true);
  }, [admitMeeting, freezeInput]);

  const handlePreJoinCancel = useCallback(() => {
    setPreJoinOpen(false);
    freezeInput(false);
  }, [freezeInput]);

  // 나가기 버튼 또는 zone 이탈 → 연결 해제 + 입력 복원
  const handleMeetingLeave = useCallback(() => {
    setMeetingChoices(null);
    freezeInput(false);
  }, [freezeInput]);

  const handleMeetingClose = useCallback(() => {
    setMeetingChoices(null);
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

  // 서버에서 wallet 데이터 로드
  useEffect(() => {
    walletApi.load().then((data: WalletData) => {
      setCoins(data.coins);
      setClaimedIds(data.claimedQuests as QuestId[]);
    }).catch(() => {});
  }, []);

  // 접속 시간 카운터 — ref 에만 쌓아 OfficePage 재렌더 없음
  useEffect(() => {
    if (state.phase !== 'ready') return;
    const id = setInterval(() => { sessionSecondsRef.current += 1; }, 1000);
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
  if (!profile) return <Navigate to={`/join/${mapId}`} replace />;

  const showPreview =
    state.phase === 'ready' && (camera.status !== 'idle' || mic.status !== 'idle');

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
          <div className="office-place-panel">
            <button type="button" className="office-place-btn" onClick={goRestroom}>화장실</button>
            <button type="button" className="office-place-btn" onClick={goMeeting}>회의실</button>
          </div>
          {state.selfZone === 'meeting' && !preJoinOpen && (
            <MeetingBanner
              cameraStatus={camera.status}
              micStatus={mic.status}
              roomStatus={roomStatus}
              roomError={roomError}
            />
          )}
          <SitHint zone={state.selfZone} sitting={sitting} />
          {questOpen && (
            <QuestPanel
              sessionSeconds={questSnapshot.sessionSeconds}
              sitCount={questSnapshot.sitCount}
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
      {showPreview && (
        <CameraPreview
          cameraStream={camera.stream}
          cameraStatus={camera.status}
          micStream={mic.stream}
          micStatus={mic.status}
          nickname={profile.nickname}
          onToggleMic={toggleMic}
          onToggleCamera={toggleCamera}
        />
      )}
      {state.selfZone === 'meeting' && state.phase === 'ready' && (
        <MeetingGrid
          selfNickname={profile.nickname}
          selfAppearance={profile.appearance}
          selfStream={camera.stream}
          selfMuted={mic.status === 'muted'}
          selfSpeaking={false}
          participants={participants}
          players={state.players}
          status={roomStatus}
          errorMessage={roomError}
          canPlayAudio={canPlayAudio}
          onStartAudio={startAudio}
        />
      )}

      {preJoinOpen && (
        <PreJoinModal
          nickname={profile.nickname}
          onJoin={handlePreJoin}
          onCancel={handlePreJoinCancel}
        />
      )}

      {/* 회의실 LiveKit 오버레이 — admitted 후 zone=meeting 인 동안 표시 */}
      {meetingChoices && state.selfZone === 'meeting' && (
        <MeetingRoom
          socket={socket}
          active={true}
          choices={meetingChoices}
          onLeave={handleMeetingLeave}
          onClose={handleMeetingClose}
          onFreezeInput={freezeInput}
          mapName={state.mapName}
          players={state.players}
          localNickname={profile.nickname}
        />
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
    </div>
  );
}
