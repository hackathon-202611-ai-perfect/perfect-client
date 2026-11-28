// Phaser 씬 ↔ React HUD 사이의 아주 작은 타입 이벤트 버스 (게임 인스턴스마다 하나).
import type { JoinAck, ZoneKind } from '@office/shared';

export type JoinOk = Extract<JoinAck, { ok: true }>;

export interface BusEvents {
  /** 씬 → React: 내 구역이 바뀜 */
  'self:zone': ZoneKind;
  /** 씬 → React: 앉기/서기 상태 변경 */
  'self:sit': boolean;
  /** 씬 → React: 줌 값이 바뀜 */
  'zoom:changed': number;
  /** React → 씬: 줌 단계 변경 (+1 / -1) */
  'zoom:step': number;
  /** React → 씬: 화장실로 이동 */
  'go:restroom': void;
  /** React → 씬: 회의실로 이동 */
  'go:meeting': void;
  /** React → 씬: 업무 배달 NPC 스폰 (task:assigned 수신 시) */
  'task:delivery': { senderName: string; taskCount: number };
  /** React → 씬: 재접속 등으로 세션 상태를 새로 받음 */
  'session:reset': JoinOk;
  /** 씬 → React: 내 캐릭터가 meeting 경계에서 막힘 — PreJoin 팝업을 열 것 */
  'meeting:knock': undefined;
  /** React → 씬: PreJoin 완료 — meeting 타일로 입장 허가 */
  'meeting:admit': undefined;
  /** React → 씬: Phaser 키보드 입력 동결/해제 */
  'input:freeze': boolean;
  /** React → 씬: 회의실 나가기 — 가장 가까운 출구로 텔레포트 */
  'meeting:leave': undefined;
  /** 씬 → React: 착석 시도 — 화면 공유 허용 필요 */
  'screen:request': { deskGx: number; deskGy: number; seatX: number; seatY: number; faceDir: string };
  /** React → 씬: 화면 공유 허용됨 → 착석 진행 */
  'screen:granted': undefined;
  /** React → 씬: 화면 공유 거부됨 → 착석 취소 */
  'screen:denied': undefined;
  /** 씬 → React: 다른 플레이어 화면 썸네일 클릭 → 확대 뷰 */
  'screen:view': string; // player id
}

type Handler<K extends keyof BusEvents> = (payload: BusEvents[K]) => void;

export class Bus {
  private handlers = new Map<keyof BusEvents, Set<Handler<never>>>();

  on<K extends keyof BusEvents>(event: K, fn: Handler<K>): () => void {
    let set = this.handlers.get(event);
    if (!set) this.handlers.set(event, (set = new Set()));
    set.add(fn as Handler<never>);
    return () => set!.delete(fn as Handler<never>);
  }

  emit<K extends keyof BusEvents>(event: K, payload: BusEvents[K]): void {
    this.handlers.get(event)?.forEach((fn) => (fn as Handler<K>)(payload));
  }

  clear(): void {
    this.handlers.clear();
  }
}
