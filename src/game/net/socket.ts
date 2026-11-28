// socket.io 연결 생성 + room:join 을 Promise 로 감싼 헬퍼.
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, JoinAck, JoinRequest, ServerToClientEvents } from '@office/shared';
import { JOIN_TIMEOUT_MS } from '../constants';

export type OfficeSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** 같은 origin(/socket.io, Vite 프록시)으로 새 연결. StrictMode 이중 마운트 대비 항상 새 매니저 */
export function createSocket(): OfficeSocket {
  return io({ forceNew: true, transports: ['websocket', 'polling'] });
}

/** room:join 결과. ack 는 서버 응답, disconnected 는 응답 전에 연결이 끊김(다음 connect 에서 다시 join), timeout 은 연결된 채 응답 없음 */
export type JoinResult = { kind: 'ack'; ack: JoinAck } | { kind: 'disconnected' } | { kind: 'timeout' };

/** room:join 요청. 응답 전에 끊기면 socket.io 가 ack 를 오류로 즉시 끝내므로 끊김과 시간 초과를 구분한다 */
export function joinRoom(socket: OfficeSocket, req: JoinRequest): Promise<JoinResult> {
  return new Promise((resolve) => {
    socket.timeout(JOIN_TIMEOUT_MS).emit('room:join', req, (err: Error | null, res: JoinAck) => {
      if (!err) resolve({ kind: 'ack', ack: res });
      else resolve(socket.connected ? { kind: 'timeout' } : { kind: 'disconnected' });
    });
  });
}
