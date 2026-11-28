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
    throw new Error(body.error ?? `요청 실패 (${res.status})`);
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
