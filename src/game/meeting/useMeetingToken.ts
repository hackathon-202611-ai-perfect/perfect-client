// meeting:token 소켓 요청 훅. 한 번만 요청하고 zone 이탈/언마운트 시 취소한다.
import { useEffect, useRef, useState } from 'react';
import type { MeetingTokenAck } from '@office/shared';
import type { OfficeSocket } from '../net/socket';

export type TokenState =
  | { status: 'idle' }
  | { status: 'pending' }
  | { status: 'ok'; url: string; token: string }
  | { status: 'error'; message: string };

/** socket 으로 meeting:token 을 요청하고 결과를 반환한다. active=false 가 되면 결과를 버린다. */
export function useMeetingToken(socket: OfficeSocket | null, active: boolean): TokenState {
  const [state, setState] = useState<TokenState>({ status: 'idle' });
  const requestedRef = useRef(false);

  useEffect(() => {
    if (!active || !socket) {
      setState({ status: 'idle' });
      requestedRef.current = false;
      return;
    }
    if (requestedRef.current) return;
    requestedRef.current = true;
    setState({ status: 'pending' });

    let alive = true;
    socket.timeout(10_000).emit('meeting:token', (err: Error | null, res: MeetingTokenAck) => {
      if (!alive) return;
      if (err) {
        setState({ status: 'error', message: '토큰 요청 시간 초과' });
        return;
      }
      if (res.ok) {
        setState({ status: 'ok', url: res.url, token: res.token });
      } else {
        setState({ status: 'error', message: res.error });
      }
    });

    return () => {
      alive = false;
    };
  }, [socket, active]);

  return state;
}
