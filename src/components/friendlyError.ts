// 오류를 사용자용 한국어 메시지로 바꾼다. 서버에 닿지 못한 경우(네트워크 오류·프록시 오류)는 공통 안내 문구.
import { ServerUnreachableError } from '../lib/api';

export const SERVER_DOWN_MESSAGE = '서버에 연결할 수 없어요. 서버가 실행 중인지 확인해 주세요 (npm run dev).';

export const isServerDown = (e: unknown) => e instanceof ServerUnreachableError || e instanceof TypeError;

export function friendlyError(e: unknown): string {
  if (isServerDown(e)) return SERVER_DOWN_MESSAGE;
  return e instanceof Error && e.message ? e.message : '알 수 없는 오류가 발생했어요.';
}
