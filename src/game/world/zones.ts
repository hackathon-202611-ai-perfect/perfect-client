// 발 위치로 현재 구역(회의실 / 내 자리 / 없음)을 계산한다.
import { TILE_SIZE, tileAt, type OfficeMap, type ZoneKind } from '@office/shared';
import { FOOT_BOX_H } from '../constants';

type GridMap = Pick<OfficeMap, 'width' | 'height' | 'tiles'>;

/** 발 셀이 meeting → 'meeting', 상하좌우에 desk 가 있으면 'desk', 그 외 null */
export function zoneAt(map: GridMap, x: number, y: number): ZoneKind {
  const gx = Math.floor(x / TILE_SIZE);
  const gy = Math.floor((y - FOOT_BOX_H / 2) / TILE_SIZE);
  if (tileAt(map, gx, gy) === 'meeting') return 'meeting';
  const around: Array<[number, number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  if (around.some(([dx, dy]) => tileAt(map, gx + dx, gy + dy) === 'desk')) return 'desk';
  return null;
}

/** HUD 표시용 한국어 이름 */
export const zoneLabel = (z: ZoneKind): string => (z === 'meeting' ? '회의실' : z === 'desk' ? '내 자리' : '로비');
