// /office/:mapId — 프로필 확인 후 Phaser 오피스에 접속하고 HUD 를 캔버스 위에 띄운다.
import { useMemo, useRef } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { loadProfile } from '../lib/profile';
import { useOfficeSession } from '../game/useOfficeSession';
import { useMeetingMedia } from '../game/media/useMeetingMedia';
import { useMeetingRoom } from '../game/media/useMeetingRoom';
import { StatusPanel } from '../game/hud/StatusPanel';
import { PlayerList } from '../game/hud/PlayerList';
import { BottomBar } from '../game/hud/BottomBar';
import { MeetingBanner } from '../game/hud/MeetingBanner';
import { MeetingGrid } from '../game/hud/MeetingGrid';
import { CameraPreview } from '../game/hud/CameraPreview';
import { SessionOverlay } from '../game/hud/SessionOverlay';
import '../game/office.css';

export default function OfficePage() {
  const { mapId } = useParams<{ mapId: string }>();
  const profile = useMemo(() => {
    const p = loadProfile();
    return p && p.nickname.trim() ? p : null;
  }, [mapId]);
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, socket: socketRef, retry, zoomStep } = useOfficeSession(mapId, profile, containerRef);
  const { camera, mic, toggleMic, toggleCamera } = useMeetingMedia(state.selfZone, profile?.nickname ?? '');
  const { status: roomStatus, errorMessage: roomError, participants, canPlayAudio, startAudio } = useMeetingRoom({
    socket: socketRef.current,
    selfZone: state.selfZone,
    camera,
    mic,
  });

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
            <PlayerList players={state.players} selfId={state.selfId} selfZone={state.selfZone} />
          </div>
          {state.selfZone === 'meeting' && (
            <MeetingBanner
              cameraStatus={camera.status}
              micStatus={mic.status}
              roomStatus={roomStatus}
              roomError={roomError}
            />
          )}
          <BottomBar mapId={mapId} zoom={state.zoom} onZoomStep={zoomStep} />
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
    </div>
  );
}
