// 현재 브러시(칠할 타일 + 방향) 저장소. 팔레트·캔버스 미리보기·단축키·편집 상태 훅이 함께 구독한다.
import { useSyncExternalStore } from 'react';
import type { Rotation, TileKind } from '@office/shared';
import { turn } from './rotation';

export interface Brush {
  tile: TileKind;
  rotation: Rotation;
}

let brush: Brush = { tile: 'wall', rotation: 0 };
const listeners = new Set<() => void>();

function update(next: Partial<Brush>) {
  brush = { ...brush, ...next };
  listeners.forEach((l) => l());
}

export const getBrush = () => brush;
export const setBrushTile = (tile: TileKind) => update({ tile });
export const setBrushRotation = (rotation: Rotation) => update({ rotation });
export const rotateBrush = (dir: 1 | -1) => update({ rotation: turn(brush.rotation, dir) });

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export const useBrush = (): Brush => useSyncExternalStore(subscribe, getBrush);
