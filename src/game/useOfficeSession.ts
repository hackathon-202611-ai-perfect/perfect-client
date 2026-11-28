// 오피스 접속 세션 훅: 소켓 연결 → room:join → Phaser 게임 생성, 접속자/구역 상태를 React 로 노출.
// StrictMode 이중 마운트에서도 정리(cleanup)가 소켓·게임을 모두 없애므로 중복되지 않는다.
// 응답 전 연결 끊김은 실패로 보지 않고 다음 connect 에서 다시 join 한다. 맵이 삭제되면(map:deleted) 게임을 멈추고 재접속하지 않는다.
import { useEffect, useRef, useState, type RefObject } from 'react';
import type Phaser from 'phaser';
import type { PlayerState, Profile, ZoneKind } from '@office/shared';

// shared 계약에 추가 예정 — 그 전까지 로컬 타입 사용
interface ChatMessage { id: string; senderId: string; senderName: string; nickname?: string; content: string; createdAt: string; }
import { Bus } from './bus';
import { ZOOM_DEFAULT } from './constants';
import { createGame } from './createGame';
import { createSocket, joinRoom, type OfficeSocket } from './net/socket';

export type SessionPhase = 'connecting' | 'ready' | 'error' | 'deleted';

export interface OfficeSessionState {
  phase: SessionPhase;
  error: string | null;
  connected: boolean;
  mapName: string;
  selfId: string | null;
  selfZone: ZoneKind;
  players: Record<string, PlayerState>;
  zoom: number;
  /** meeting 경계 접촉 카운터 — OfficePage 가 이 값 변화를 감지해 PreJoin 팝업을 연다 */
  meetingKnock: number;
}

const INITIAL: OfficeSessionState = {
  phase: 'connecting',
  error: null,
  connected: false,
  mapName: '',
  selfId: null,
  selfZone: null,
  players: {},
  zoom: ZOOM_DEFAULT,
  meetingKnock: 0,
};

export function useOfficeSession(
  mapId: string | undefined,
  profile: Profile | null,
  containerRef: RefObject<HTMLDivElement>,
) {
  const [state, setState] = useState<OfficeSessionState>(INITIAL);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [attempt, setAttempt] = useState(0);
  const busRef = useRef<Bus | null>(null);
  const socketRef = useRef<OfficeSocket | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!mapId || !profile || !container) return;
    let cancelled = false;
    /** 맵이 삭제되어 세션이 끝남 — 이후 어떤 이벤트도 상태를 바꾸지 않고 재-join 하지 않음 */
    let ended = false;
    /** 겹치는 join 중 최신 시도만 반영하기 위한 번호 */
    let joinSeq = 0;
    let game: Phaser.Game | null = null;
    const bus = new Bus();
    busRef.current = bus;
    const socket = createSocket();
    socketRef.current = socket;
    const patch = (p: Partial<OfficeSessionState> | ((s: OfficeSessionState) => Partial<OfficeSessionState>)) =>
      !cancelled && !ended && setState((s) => ({ ...s, ...(typeof p === 'function' ? p(s) : p) }));
    const fail = (error: string) => patch({ phase: 'error', error });
    const editPlayers = (fn: (ps: Record<string, PlayerState>) => void) =>
      patch((s) => {
        const players = { ...s.players };
        fn(players);
        return { players };
      });

    setState(INITIAL);
    setMessages([]);
    bus.on('self:zone', (selfZone) => patch({ selfZone }));
    bus.on('zoom:changed', (zoom) => patch({ zoom }));
    bus.on('meeting:knock', () =>
      !cancelled && !ended && setState((s) => ({ ...s, meetingKnock: s.meetingKnock + 1 })),
    );

    const join = async () => {
      const seq = ++joinSeq;
      const res = await joinRoom(socket, { mapId, nickname: profile.nickname, appearance: profile.appearance });
      if (cancelled || ended || seq !== joinSeq) return;
      if (res.kind === 'disconnected') return; // socket.io 가 재연결하면 connect 에서 다시 join
      if (res.kind === 'timeout') {
        if (game) return; // 이미 입장한 뒤: 연결은 살아 있으니 오류 화면으로 덮지 않음 (다음 재연결 때 다시 join)
        fail('서버 응답이 없습니다');
        socket.disconnect();
        return;
      }
      const ack = res.ack;
      if (!ack.ok) {
        // 서버의 명시적 거절만 오류로 끝낸다
        fail(ack.error);
        socket.disconnect();
        return;
      }
      const players: Record<string, PlayerState> = { [ack.self.id]: ack.self };
      ack.players.forEach((p) => (players[p.id] = p));
      patch({ phase: 'ready', error: null, mapName: ack.map.name, selfId: ack.self.id, players });
      if ((ack as unknown as { recentMessages?: ChatMessage[] }).recentMessages) setMessages((ack as unknown as { recentMessages: ChatMessage[] }).recentMessages);
      if (!game) game = createGame(container, { socket, bus, session: ack });
      else bus.emit('session:reset', ack); // 재접속: 기존 게임에 새 상태 반영
    };

    socket.on('connect', () => {
      if (ended) return;
      patch({ connected: true });
      void join();
    });
    socket.on('disconnect', () => patch({ connected: false }));
    socket.on('connect_error', () => {
      if (game) return; // 이미 입장한 뒤면 socket.io 가 알아서 재연결
      fail('서버에 연결할 수 없습니다');
      socket.disconnect();
    });
    socket.on('player:joined', (p) => editPlayers((ps) => void (ps[p.id] = p)));
    socket.on('player:left', ({ id }) => editPlayers((ps) => void delete ps[id]));
    socket.on('player:zone', ({ id, zone }) =>
      editPlayers((ps) => void (ps[id] && (ps[id] = { ...ps[id], zone }))),
    );
    socket.on('player:screen', ({ id, frame }) =>
      editPlayers((ps) => void (ps[id] && (ps[id] = { ...ps[id], screenFrame: frame ?? undefined }))),
    );
    socket.on('map:updated', (map) => patch({ mapName: map.name }));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (socket as any).on('chat:message', (msg: ChatMessage) => !cancelled && !ended && setMessages((prev) => [...prev, msg]));
    socket.on('map:deleted', ({ mapId: deletedId }) => {
      if (deletedId !== mapId) return;
      // 입력·이동·전송을 멈추고(씬 일시정지) 소켓을 끊어 재연결·재-join 을 막는다
      game?.scene.pause('office');
      if (game) game.input.enabled = false;
      setState((s) => ({ ...s, phase: 'deleted', error: null, connected: false }));
      ended = true;
      socket.disconnect();
    });

    return () => {
      cancelled = true;
      bus.clear();
      if (busRef.current === bus) busRef.current = null;
      if (socketRef.current === socket) socketRef.current = null;
      if (socket.connected) socket.emit('room:leave');
      socket.removeAllListeners();
      socketRef.current = null;
      socket.disconnect();
      game?.destroy(true);
      game = null;
      socketRef.current = null;
    };
  }, [mapId, profile, containerRef, attempt]);

  return {
    state,
    socket: socketRef.current,
    socketRef,
    busRef,
    messages,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sendChat: (content: string) => (socketRef.current as any)?.emit('chat:send', { content }),
    retry: () => setAttempt((n) => n + 1),
    zoomStep: (d: number) => busRef.current?.emit('zoom:step', d),
    /** PreJoin 완료 → Phaser 에 입장 허가 전달 */
    admitMeeting: () => busRef.current?.emit('meeting:admit', undefined),
    /** PreJoin 열림/닫힘 → Phaser 키보드 동결/해제 */
    freezeInput: (freeze: boolean) => busRef.current?.emit('input:freeze', freeze),
    /** 회의실 나가기 → Phaser 에 출구 텔레포트 지시 */
    leaveMeeting: () => busRef.current?.emit('meeting:leave', undefined),
    goRestroom: () => busRef.current?.emit('go:restroom', undefined as never),
    goMeeting: () => busRef.current?.emit('go:meeting', undefined as never),
    notifyDelivery: (senderName: string, taskCount: number) =>
      busRef.current?.emit('task:delivery', { senderName, taskCount }),
  };
}
