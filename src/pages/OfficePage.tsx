// /office/:mapId — 프로필 확인 후 Phaser 오피스에 접속하고 HUD 를 캔버스 위에 띄운다.
import { useMemo, useRef } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { loadProfile } from '../lib/profile';
import { useOfficeSession } from '../game/useOfficeSession';
import { StatusPanel } from '../game/hud/StatusPanel';
import { PlayerList } from '../game/hud/PlayerList';
import { ChatPanel } from '../game/hud/ChatPanel';
import { BottomBar } from '../game/hud/BottomBar';
import { MeetingBanner } from '../game/hud/MeetingBanner';
import { SessionOverlay } from '../game/hud/SessionOverlay';
import '../game/office.css';

export default function OfficePage() {
  const { mapId } = useParams<{ mapId: string }>();
  const profile = useMemo(() => {
    const p = loadProfile();
    return p && p.nickname.trim() ? p : null;
  }, [mapId]);
  const containerRef = useRef<HTMLDivElement>(null);
  const { state, messages, sendChat, retry, zoomStep } = useOfficeSession(mapId, profile, containerRef);

  if (!mapId) return <Navigate to="/" replace />;
  if (!profile) return <Navigate to={`/join/${mapId}`} replace />;

  return (
    <div className="office-root">
      <div className="office-canvas" ref={containerRef} />
      {state.phase === 'ready' && (
        <div className="office-hud">
          <div className="office-top">
            <StatusPanel mapName={state.mapName} connected={state.connected} zone={state.selfZone} />
            <PlayerList players={state.players} selfId={state.selfId} selfZone={state.selfZone} />
          </div>
          {state.selfZone === 'meeting' && <MeetingBanner />}
          <ChatPanel messages={messages} onSend={sendChat} />
          <BottomBar mapId={mapId} zoom={state.zoom} onZoomStep={zoomStep} />
        </div>
      )}
      <SessionOverlay phase={state.phase} error={state.error} onRetry={retry} />
    </div>
  );
}
