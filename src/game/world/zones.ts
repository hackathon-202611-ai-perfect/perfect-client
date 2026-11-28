// 발 위치로 현재 구역(회의실 / 내 자리 / 없음)을 계산한다.
import { TILE_SIZE, tileAt, type OfficeMap, type ZoneKind } from '@office/shared';
import { FOOT_BOX_H } from '../constants';

type GridMap = Pick<OfficeMap, 'width' | 'height' | 'tiles'>;

/** 발 셀이 meeting → 'meeting', restroom → 'restroom', 상하좌우에 desk → 'desk', 그 외 null */
export function zoneAt(map: GridMap, x: number, y: number): ZoneKind {
  const gx = Math.floor(x / TILE_SIZE);
  const gy = Math.floor((y - FOOT_BOX_H / 2) / TILE_SIZE);
  const tile = tileAt(map, gx, gy);
  if (tile === 'meeting') return 'meeting';
  if (tile === 'restroom') return 'restroom';
  if (tile === 'desk') return 'desk';
  const around: Array<[number, number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  if (around.some(([dx, dy]) => tileAt(map, gx + dx, gy + dy) === 'desk')) return 'desk';
  return null;
}

/** HUD 표시용 한국어 이름. desk + sitting 일 때만 '작업중' */
export const zoneLabel = (z: ZoneKind, sitting?: boolean): string => {
  if (z === 'meeting') return '회의실';
  if (z === 'desk') return sitting ? '작업중' : '자리비움';
  if (z === 'restroom') return '화장실';
  return '자리비움';
};
