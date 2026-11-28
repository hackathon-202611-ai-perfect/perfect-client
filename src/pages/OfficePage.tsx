// /office/:mapId — 프로필 확인 후 Phaser 오피스에 접속하고 HUD 를 캔버스 위에 띄운다.
import { useEffect, useMemo, useRef, useState } from 'react';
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
import '../game/office.css';

export default function OfficePage() {
  const { mapId } = useParams<{ mapId: string }>();
  const profile = useMemo(() => {
    const p = loadProfile();
    return p && p.nickname.trim() ? p : null;
  }, [mapId]);
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, socket, socketRef, messages, sendChat, retry, zoomStep, goRestroom, goMeeting } = useOfficeSession(mapId, profile, containerRef);
  const { camera, mic, toggleMic, toggleCamera } = useMeetingMedia(state.selfZone, profile?.nickname ?? '');
  const { status: roomStatus, errorMessage: roomError, participants, canPlayAudio, startAudio } = useMeetingRoom({
    socket: socketRef.current,
    selfZone: state.selfZone,
    camera,
    mic,
  });

  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sitCount, setSitCount] = useState(0);
  const [sitting, setSitting] = useState(false);
  const [coins, setCoins] = useState(0);
  const [claimedIds, setClaimedIds] = useState<QuestId[]>([]);
  const [questOpen, setQuestOpen] = useState(false);

  const { toasts, push: pushToast, dismiss } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);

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
          {state.selfZone === 'meeting' && (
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
