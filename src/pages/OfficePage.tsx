
// /office/:mapId — 인증 확인 → Phaser 오피스에 접속하고 HUD를 캔버스 위에 띄운다.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { DEFAULT_APPEARANCE } from '@office/shared';
import { loadProfile, saveProfile } from '../lib/profile';
import { walletApi, type WalletData } from '../lib/walletApi';
import type { QuestId } from '../lib/quests';
import { useOfficeSession } from '../game/useOfficeSession';
import { useScreenCapture } from '../game/screen/useScreenCapture';
import { StatusPanel } from '../game/hud/StatusPanel';
import { SessionTimer } from '../game/hud/SessionTimer';
import { PlayerList } from '../game/hud/PlayerList';
import { ChatPanel } from '../game/hud/ChatPanel';
import { BottomBar } from '../game/hud/BottomBar';
import { SessionOverlay } from '../game/hud/SessionOverlay';
import { QuestPanel } from '../game/hud/QuestPanel';
import { SitHint } from '../game/hud/SitHint';
import { LeaderInstructionModal } from '../checklist/LeaderInstructionModal';
import { MemberChecklistCard } from '../checklist/MemberChecklistCard';
import { ToastStack } from '../checklist/ToastStack';
import { useToast } from '../checklist/useToast';
import { useMemberAuth } from '../checklist/AuthContext';
import { AnnouncementBanner, type AnnouncementPayload } from '../game/hud/AnnouncementBanner';
import { AnnouncementModal } from '../game/hud/AnnouncementModal';
import { ScreenViewer } from '../game/hud/ScreenViewer';
import { TopMenuBar } from '../components/TopMenuBar';
import { MyInfoModal } from '../components/MyInfoModal';
import { PreJoinModal } from '../game/meeting/PreJoinModal';
import { MeetingRoom } from '../game/meeting/MeetingRoom';
import type { LocalUserChoices } from '@livekit/components-react';
import { logCheckIn, logPresenceChanged, logMeetingJoined, logMeetingLeft } from '../lib/eventLog';
import { DailyReportModal } from '../report/DailyReportModal';
import type { PresenceState, ZoneKind } from '@office/shared';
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
  const {
    state,
    socket,
    socketRef,
    busRef,
    messages,
    sendChat,
    retry,
    zoomStep,
    admitMeeting,
    freezeInput,
    leaveMeeting,
    goRestroom,
    goMeeting,
    notifyDelivery,
  } = useOfficeSession(mapId, profile, containerRef);

  const sessionSecondsRef = useRef(0);
  const [sitCount, setSitCount] = useState(0);
  const [sitting, setSitting] = useState(false);

  // 화면 공유 관리: screen:request → getDisplayMedia → 착석
  useScreenCapture(sitting, socketRef, busRef);

  const [viewingPlayerId, setViewingPlayerId] = useState<string | null>(null);
  const viewingPlayer = viewingPlayerId ? state.players[viewingPlayerId] ?? null : null;

  const [coins, setCoins] = useState(0);
  const [claimedIds, setClaimedIds] = useState<QuestId[]>([]);
  const [questOpen, setQuestOpen] = useState(false);
  const [myInfoOpen, setMyInfoOpen] = useState(false);

  // QuestPanel 에 넘기는 snapshot — QuestPanel 이 열릴 때만 갱신
  // 1초 타이머가 OfficePage 를 다시 그리지 않음
  const [questSnapshot, setQuestSnapshot] = useState({
    sessionSeconds: 0,
    sitCount: 0,
  });

  const handlePreJoin = useCallback((choices: LocalUserChoices) => {
    setMeetingChoices(choices);
    setPreJoinOpen(false);
    admitMeeting();
    freezeInput(true);
  }, [admitMeeting, freezeInput]);

  const handlePreJoinCancel = useCallback(() => {
    setPreJoinOpen(false);
    freezeInput(false);
  }, [freezeInput]);

  const handleMeetingLeave = useCallback(() => {
    setMeetingChoices(null);
    freezeInput(false);
    leaveMeeting();
  }, [freezeInput, leaveMeeting]);

  const handleMeetingClose = useCallback(() => {
    setMeetingChoices(null);
    freezeInput(false);
    leaveMeeting();
  }, [freezeInput, leaveMeeting]);

  const { toasts, push: pushToast, dismiss } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [preJoinOpen, setPreJoinOpen] = useState(false);
  const [meetingChoices, setMeetingChoices] = useState<LocalUserChoices | null>(null);
  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [latestAnnouncement, setLatestAnnouncement] = useState<AnnouncementPayload | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);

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
  }, [
    state.meetingKnock,
    preJoinOpen,
    meetingChoices,
    state.selfZone,
    freezeInput,
  ]);

  // meeting zone 이탈 시 허가 초기화
  useEffect(() => {
    if (state.selfZone !== 'meeting') {
      setMeetingChoices(null);
      prevKnockRef.current = state.meetingKnock;
    }
    // meetingKnock 변화는 여기서 무시
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.selfZone]);

  // task:assigned → 내 할 일에 해당하면 배달 NPC 연출 + 토스트 + 체크리스트 오픈
  // assignee_id는 DB UUID이므로 socket.id(state.selfId)가 아닌 member.id로 비교해야 함
  useEffect(() => {
    if (!socket || !member) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handler = (payload: any) => {
      const myTasks = Array.isArray(payload.tasks)
        ? payload.tasks.filter((t: { assignee_id?: string }) => t.assignee_id === member.id)
        : [];

      if (myTasks.length === 0) return;

      const senderName: string = payload.authorName ?? '팀원';

      notifyDelivery(senderName, myTasks.length);
      pushToast(
        `📦 ${senderName}님이 업무 ${myTasks.length}개를 배정했습니다`,
        'ok'
      );
      setChecklistOpen(true);
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (socket as any).on('task:assigned', handler);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return () => { (socket as any).off('task:assigned', handler); };
  }, [socket, member, notifyDelivery, pushToast]);

  // announcement 소켓 이벤트 → 배너 표시
  useEffect(() => {
    if (!socket) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handler = (payload: AnnouncementPayload) => {
      setLatestAnnouncement({ ...payload });
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (socket as any).on('announcement', handler);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return () => {
      (socket as any).off('announcement', handler);
    };
  }, [socket]);

  // 서버에서 wallet 데이터 로드
  useEffect(() => {
    walletApi.load()
      .then((data: WalletData) => {
        setCoins(data.coins);
        setClaimedIds(data.claimedQuests as QuestId[]);
      })
      .catch(() => {});
  }, []);

  // 오피스 접속 성공 시 출근 이벤트 전송 (하루 1회)
  useEffect(() => {
    if (state.phase === 'ready' && member) logCheckIn();
  }, [state.phase, member]);

  // selfZone 변화 → presence_changed / meeting_joined / meeting_left 이벤트
  const prevZoneRef = useRef<ZoneKind>(null);
  useEffect(() => {
    const prev = prevZoneRef.current;
    prevZoneRef.current = state.selfZone;
    if (!member || state.phase !== 'ready') return;

    if (state.selfZone === 'meeting' && prev !== 'meeting') logMeetingJoined();
    if (prev === 'meeting' && state.selfZone !== 'meeting') logMeetingLeft();

    const presenceMap: Record<string, PresenceState> = { meeting: 'meeting', restroom: 'restroom' };
    const mapped: PresenceState = presenceMap[state.selfZone as string] ?? 'working';
    logPresenceChanged(mapped);
  }, [state.selfZone, state.phase, member]);

  // 접속 시간 카운터 — ref 에만 쌓아 OfficePage 재렌더 없음
  useEffect(() => {
    if (state.phase !== 'ready') return;

    const id = setInterval(() => {
      sessionSecondsRef.current += 1;
    }, 1000);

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

      if (isSitting) {
        setSitCount((n) => n + 1);
      }
    };

    window.addEventListener('office:sit', handler);

    return () => {
      window.removeEventListener('office:sit', handler);
    };
  }, []);

  // Phaser 아바타 썸네일 클릭 → 확대 뷰
  useEffect(() => {
    const bus = busRef.current;
    if (!bus) return;
    return bus.on('screen:view', (id) => setViewingPlayerId(id));
  }, [busRef.current]);

  // dev-only: 활성 미디어 트랙 목록 확인
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((import.meta as any).env?.DEV) {
      (window as unknown as Record<string, unknown>).__debugMediaTracks = () => {
        const tracks: MediaStreamTrack[] = [];

        document.querySelectorAll('video,audio').forEach((el) => {
          const stream = (el as HTMLVideoElement | HTMLAudioElement).srcObject;

          if (stream instanceof MediaStream) {
            tracks.push(...stream.getTracks());
          }
        });

        // eslint-disable-next-line no-console
        console.table(
          tracks.map((t) => ({
            kind: t.kind,
            label: t.label,
            readyState: t.readyState,
            enabled: t.enabled,
          }))
        );

        return tracks;
      };

      return () => {
        delete (window as unknown as Record<string, unknown>).__debugMediaTracks;
      };
    }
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
          rightExtra={
            <button type="button" onClick={() => navigate('/reports')} style={{
              display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px',
              background: 'transparent', border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 7, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#a0a8cc',
            }}>
              <span style={{ fontSize: 13 }}>📊</span><span>리포트</span>
            </button>
          }
        />
      )}

      {/* 캔버스 — 메뉴바 높이만큼 아래로 */}
      <div
        className="office-canvas"
        ref={containerRef}
        style={{
          top: TOP_BAR_HEIGHT,
          bottom: 0,
          left: 0,
          right: 0,
        }}
      />

      {state.phase === 'ready' && (
        <div className="office-hud" style={{ top: TOP_BAR_HEIGHT }}>
          <div className="office-top">
            <StatusPanel
              mapName={state.mapName}
              connected={state.connected}
              zone={state.selfZone}
              sitting={sitting}
            />
            <SessionTimer />
            <PlayerList
              players={state.players}
              selfId={state.selfId}
              selfZone={state.selfZone}
              selfSitting={sitting}
              onViewScreen={(p) => setViewingPlayerId(p.id)}
            />
          </div>

          <div className="office-place-panel">
            <button
              type="button"
              className="office-place-btn"
              onClick={(e) => {
                (e.target as HTMLElement).blur();
                goRestroom();
              }}
            >
              화장실
            </button>

            <button
              type="button"
              className="office-place-btn"
              onClick={(e) => {
                (e.target as HTMLElement).blur();
                goMeeting();
              }}
            >
              회의실
            </button>
          </div>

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

          <AnnouncementBanner pending={latestAnnouncement} />

          <ChatPanel messages={messages} onSend={sendChat} />

          {checklistOpen && (
            <div
              style={{
                position: 'absolute',
                top: 60,
                right: 12,
                zIndex: 20,
                width: 320,
                maxWidth: 'calc(100vw - 24px)',
              }}
            >
              <MemberChecklistCard
                myId={member?.id ?? ''}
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
                if (!v) {
                  setQuestSnapshot({
                    sessionSeconds: sessionSecondsRef.current,
                    sitCount,
                  });
                }

                return !v;
              });
            }}
            onInstructClick={() => setModalOpen(true)}
            onChecklistClick={() => setChecklistOpen((v) => !v)}
            checklistOpen={checklistOpen}
            canAnnounce={member?.role === 'admin' || member?.role === 'lead'}
            onAnnouncementClick={() => setAnnouncementOpen(true)}
            isMember={!!member}
            onClockOut={() => setReportModalOpen(true)}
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

      <SessionOverlay
        phase={state.phase}
        error={state.error}
        onRetry={retry}
      />

      {modalOpen && (
        <LeaderInstructionModal
          onClose={() => setModalOpen(false)}
          onAssigned={() => {}}
          pushToast={pushToast}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismiss} />

      {announcementOpen && (
        <AnnouncementModal
          onClose={() => setAnnouncementOpen(false)}
          pushToast={pushToast}
        />
      )}

      {myInfoOpen && member && (
        <MyInfoModal
          member={member}
          onClose={() => setMyInfoOpen(false)}
        />
      )}

      {reportModalOpen && (
        <DailyReportModal
          onClose={() => setReportModalOpen(false)}
          onLeave={() => { setReportModalOpen(false); navigate('/'); }}
        />
      )}

      <ScreenViewer
        player={viewingPlayer}
        onClose={() => setViewingPlayerId(null)}
      />
    </div>
  );
}
