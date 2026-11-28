// 회의실 입장 게이트: 발 중앙(zoneAt 기준) 세 가지 규칙으로 이동을 제어하는 순수 함수.
// Rule a: admitted=true  → 일반 moveWithCollision
// Rule b: admitted=false, 현재 발 중앙이 meeting 밖 → meeting 진입 차단 + knock
// Rule c: admitted=false, 현재 발 중앙이 meeting 안(재접속·맵 변경) → meeting 밖으로 이동 허용; knock 없음
//
// touchesMeeting(발 박스)를 사용하지 않으므로 경계 오버랩 시 갇히는 문제가 없다.
import type { OfficeMap } from '@office/shared';
import { TILE_SIZE, isSolid, tileAt } from '@office/shared';
import { isBlocked, moveWithCollision, cellFootPoint } from './collision';
import { zoneAt } from './zones';

type GridMap = Pick<OfficeMap, 'width' | 'height' | 'tiles'>;

export interface GateResult {
  x: number;
  y: number;
  /** true 면 호출부에서 'meeting:knock' 를 발행한다 */
  shouldKnock: boolean;
}

/** meeting 입장 게이트 이동 판정 — admitted·knocked 는 외부에서 주입 */
export function applyMeetingGate(
  map: GridMap,
  x: number,
  y: number,
  dx: number,
  dy: number,
  admitted: boolean,
  knocked: boolean,
): GateResult {
  if (admitted) {
    const pos = moveWithCollision(map, x, y, dx, dy);
    return { x: pos.x, y: pos.y, shouldKnock: false };
  }

  const currentlyInMeeting = zoneAt(map, x, y) === 'meeting';
  let rx = x;
  let ry = y;

  // x 축: 발 중앙 목적지가 meeting 이면 차단 (Rule b/c 공통)
  if (dx !== 0) {
    const ax = x + dx;
    if (!isBlocked(map, ax, ry) && zoneAt(map, ax, ry) !== 'meeting') rx = ax;
  }
  // y 축
  if (dy !== 0) {
    const ay = ry + dy;
    if (!isBlocked(map, rx, ay) && zoneAt(map, rx, ay) !== 'meeting') ry = ay;
  }

  const fullyBlocked = rx === x && ry === y;
  const wouldEnterMeeting =
    (dx !== 0 && zoneAt(map, x + dx, y) === 'meeting') ||
    (dy !== 0 && zoneAt(map, x, y + dy) === 'meeting');

  // knock: 현재 meeting 밖에서 완전히 막혔고 목적지가 meeting 인 경우에만
  const shouldKnock = !currentlyInMeeting && fullyBlocked && wouldEnterMeeting && !knocked;

  return { x: rx, y: ry, shouldKnock };
}

/** 가장 가까운 비-meeting 걸을 수 있는 타일의 발 좌표 — 재접속·맵 변경 후 탈출용 */
export function findNearestExit(map: GridMap, x: number, y: number): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  for (let gy = 0; gy < map.height; gy++) {
    for (let gx = 0; gx < map.width; gx++) {
      const tile = tileAt(map, gx, gy);
      if (isSolid(tile) || tile === 'meeting') continue;
      const fp = cellFootPoint(gx, gy);
      const d = Math.hypot(fp.x - x, fp.y - y);
      if (d < bestDist) { bestDist = d; best = fp; }
    }
  }
  // 현재 위치가 이미 비-meeting 인 경우엔 null (텔레포트 불필요)
  if (best && bestDist < TILE_SIZE * 0.1) return null;
  return best;
}
