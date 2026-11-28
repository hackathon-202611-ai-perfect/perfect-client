// REST 호출 헬퍼. 서버에 닿지 못한 경우(네트워크 오류, dev 프록시의 500(본문 없음)/502~504)는 ServerUnreachableError 로 구분한다.
import type { MapInput, MapSummary, OfficeMap } from '@office/shared';

/** 서버에 연결하지 못함 (서버가 응답한 오류와 구분) */
export class ServerUnreachableError extends Error {
  constructor(status?: number) {
    super(status ? `서버에 연결할 수 없음 (${status})` : '서버에 연결할 수 없음');
    this.name = 'ServerUnreachableError';
  }
}

/** 게이트웨이 오류이거나, 서버라면 항상 주는 {error} 본문이 없는 500 → 프록시가 서버에 닿지 못한 것 */
const isProxyFailure = (status: number, body: { error?: unknown }) =>
  (status >= 502 && status <= 504) || (status === 500 && typeof body.error !== 'string');

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...init });
  } catch {
    throw new ServerUnreachableError();
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (isProxyFailure(res.status, body)) throw new ServerUnreachableError(res.status);
    throw new Error((body as { error?: string }).error ?? `요청 실패 (${res.status})`);
  }
  return body as T;
}

/** members 테이블 기반 업무 계정 */
export interface MemberUser {
  id: string;
  username: string;
  name: string;
  role: 'admin' | 'lead' | 'member';
  team_id: string;
}

export const MEMBER_TOKEN_KEY = 'office.member_token';

export function getMemberToken(): string | null {
  try { return localStorage.getItem(MEMBER_TOKEN_KEY); } catch { return null; }
}

/** members 테이블 인증 요청 — 401 시 토큰 삭제 후 재throw */
async function memberReq<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getMemberToken();
  let res: Response;
  try {
    res = await fetch(path, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
      ...init,
    });
  } catch {
    throw new ServerUnreachableError();
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) { try { localStorage.removeItem(MEMBER_TOKEN_KEY); } catch { /* ignore */ } }
    if (isProxyFailure(res.status, body)) throw new ServerUnreachableError(res.status);
    throw new Error((body as { error?: string }).error ?? `요청 실패 (${res.status})`);
  }
  return body as T;
}

export const api = {
  listMaps: () => req<MapSummary[]>('/api/maps'),
  getMap: (id: string) => req<OfficeMap>(`/api/maps/${encodeURIComponent(id)}`),
  createMap: (m: MapInput) => req<OfficeMap>('/api/maps', { method: 'POST', body: JSON.stringify(m) }),
  updateMap: (id: string, m: MapInput) => req<OfficeMap>(`/api/maps/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(m) }),
  deleteMap: (id: string) => req<void>(`/api/maps/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

/** members 테이블 기반 업무 계정 인증 API */
export const memberApi = {
  signup: (body: { username: string; password: string; passwordConfirm: string; team_id: string; role: string }) =>
    req<{ token: string; member: MemberUser }>('/api/auth/member/signup', {
      method: 'POST',
      body: JSON.stringify({ ...body, name: body.username }),
    }),
  login: (body: { username: string; password: string }) =>
    req<{ token: string; member: MemberUser }>('/api/auth/member/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => memberReq<{ member: MemberUser }>('/api/auth/member/me'),
  changePassword: (body: { currentPassword: string; newPassword: string; newPasswordConfirm: string }) =>
    memberReq<{ ok: boolean }>('/api/auth/member/password', { method: 'PATCH', body: JSON.stringify(body) }),
  updateProfile: (body: { team_id: string; role: string }) =>
    memberReq<{ member: MemberUser; token: string }>('/api/auth/member/profile', { method: 'PATCH', body: JSON.stringify(body) }),
};
