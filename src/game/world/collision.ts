// 발 충돌 박스 판정 + 축별 분리 이동(벽 미끄러짐) + 걸을 수 있는 시작 지점 찾기.
import { TILE_SIZE, isSolid, tileAt, type OfficeMap } from '@office/shared';
import { FOOT_BOX_H, FOOT_BOX_W } from '../constants';

type GridMap = Pick<OfficeMap, 'width' | 'height' | 'tiles'>;

/** 발 박스 안에 meeting 타일이 한 칸이라도 있는지 — 입장 게이트 판정에 사용 */
export function touchesMeeting(map: GridMap, x: number, y: number): boolean {
  const left = x - FOOT_BOX_W / 2;
  const right = x + FOOT_BOX_W / 2 - 0.01;
  const top = y - FOOT_BOX_H;
  const bottom = y - 0.01;
  const x0 = Math.max(0, Math.floor(left / TILE_SIZE));
  const x1 = Math.min(map.width - 1, Math.floor(right / TILE_SIZE));
  const y0 = Math.max(0, Math.floor(top / TILE_SIZE));
  const y1 = Math.min(map.height - 1, Math.floor(bottom / TILE_SIZE));
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      if (tileAt(map, gx, gy) === 'meeting') return true;
    }
  }
  return false;
}

/** 발 중앙 (x,y) 에 섰을 때 발 박스가 막힌 칸/맵 밖과 겹치는지 */
export function isBlocked(map: GridMap, x: number, y: number): boolean {
  const left = x - FOOT_BOX_W / 2;
  const right = x + FOOT_BOX_W / 2 - 0.01;
  const top = y - FOOT_BOX_H;
  const bottom = y - 0.01;
  if (left < 0 || top < 0 || right >= map.width * TILE_SIZE || bottom >= map.height * TILE_SIZE) return true;
  const x0 = Math.floor(left / TILE_SIZE);
  const x1 = Math.floor(right / TILE_SIZE);
  const y0 = Math.floor(top / TILE_SIZE);
  const y1 = Math.floor(bottom / TILE_SIZE);
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      if (isSolid(tileAt(map, gx, gy))) return true;
    }
  }
  return false;
}

/** (x, y) 에서 (dx, dy) 만큼 이동 시도. x 축 → y 축 순서로 따로 판정해 벽을 따라 미끄러진다 */
export function moveWithCollision(map: GridMap, x: number, y: number, dx: number, dy: number): { x: number; y: number } {
  let nx = x;
  let ny = y;
  if (dx !== 0 && !isBlocked(map, nx + dx, ny)) nx += dx;
  if (dy !== 0 && !isBlocked(map, nx, ny + dy)) ny += dy;
  return { x: nx, y: ny };
}

/** 셀 (gx, gy) 에 설 때의 발 픽셀 좌표 (서버와 동일: 셀 중앙 x, 셀 하단-4 y) */
export const cellFootPoint = (gx: number, gy: number) => ({
  x: gx * TILE_SIZE + TILE_SIZE / 2,
  y: gy * TILE_SIZE + TILE_SIZE - 4,
});

/** 랜덤 spawn 셀, 없으면 첫 걸을 수 있는 셀의 발 좌표 */
export function findSpawnPoint(map: GridMap): { x: number; y: number } {
  const spawns: number[] = [];
  let firstWalkable = -1;
  map.tiles.forEach((t, i) => {
    if (t === 'spawn') spawns.push(i);
    else if (firstWalkable < 0 && !isSolid(t)) firstWalkable = i;
  });
  const idx = spawns.length ? spawns[Math.floor(Math.random() * spawns.length)] : Math.max(0, firstWalkable);
  return cellFootPoint(idx % map.width, Math.floor(idx / map.width));
}
