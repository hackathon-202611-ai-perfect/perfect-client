// 타일 회전 유틸: 회전 배열 정규화, 칠할 때 적용할 회전 값, 회전 방향 계산과 표시용 라벨.
import { ROTATABLE_TILES, type Rotation, type TileKind } from '@office/shared';

export const ROTATION_COUNT = 4;

/** 회전 불가 타일은 항상 0 */
export const rotationFor = (kind: TileKind, r: Rotation): Rotation => (ROTATABLE_TILES.has(kind) ? r : 0);

/** 저장된 회전 배열(없거나 길이가 안 맞을 수 있음)을 tiles 와 같은 길이로 정리 */
export function normalizeRotations(tiles: TileKind[], rotations?: readonly number[]): Rotation[] {
  return tiles.map((k, i) => {
    const r = rotations?.[i];
    return r === 1 || r === 2 || r === 3 ? rotationFor(k, r) : 0;
  });
}

/** dir=1 시계 방향, dir=-1 반시계 방향으로 90° */
export const turn = (r: Rotation, dir: 1 | -1): Rotation => (((r + dir) % ROTATION_COUNT) + ROTATION_COUNT) % ROTATION_COUNT as Rotation;

/** 책상 기준: 의자(앉는 자리)가 놓이는 쪽 */
export const ROTATION_INFO: Record<Rotation, { arrow: string; label: string }> = {
  0: { arrow: '↓', label: '의자 아래' },
  1: { arrow: '←', label: '의자 왼쪽' },
  2: { arrow: '↑', label: '의자 위' },
  3: { arrow: '→', label: '의자 오른쪽' },
};
