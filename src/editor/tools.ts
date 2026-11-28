// 편집 도구 정의와 문서 연산(칠하기, 사각형, 페인트통, 회전, 크기 변경, 선 보간).
// 모든 연산은 변경이 없으면 같은 Snapshot 을, 있으면 새 Snapshot 을 반환한다.
import { ROTATABLE_TILES, type Rotation, type TileKind } from '@office/shared';
import type { Snapshot } from './history';
import { rotationFor, turn } from './rotation';

export type ToolId = 'brush' | 'rect' | 'fill' | 'eraser' | 'picker' | 'rotate';

export const TOOLS: { id: ToolId; label: string; icon: string; key: string; hint?: string }[] = [
  { id: 'brush', label: '브러시', icon: '✎', key: 'B' },
  { id: 'rect', label: '사각형 채우기', icon: '▭', key: 'R' },
  { id: 'fill', label: '페인트통', icon: '◍', key: 'G' },
  { id: 'eraser', label: '지우개', icon: '⌫', key: 'E' },
  { id: 'picker', label: '스포이드', icon: '◎', key: 'I', hint: '타일과 방향을 함께 가져옴' },
  { id: 'rotate', label: '회전', icon: '↻', key: 'T', hint: '클릭: 시계 방향 · Shift+클릭: 반시계' },
];

/** 지우개가 칠하는 타일 */
export const ERASE_TILE: TileKind = 'floor';

export interface Cell { x: number; y: number }

const inBounds = (d: Snapshot, { x, y }: Cell) => x >= 0 && y >= 0 && x < d.width && y < d.height;

/** 칸 목록을 kind 로 칠한다. 회전 가능한 타일이면 rot, 아니면 0 */
export function paintCells(d: Snapshot, cells: Cell[], kind: TileKind, rot: Rotation): Snapshot {
  const r = rotationFor(kind, rot);
  let tiles: TileKind[] | null = null;
  let rotations: Rotation[] | null = null;
  for (const c of cells) {
    if (!inBounds(d, c)) continue;
    const i = c.y * d.width + c.x;
    if (d.tiles[i] === kind && d.rotations[i] === r) continue;
    tiles ??= d.tiles.slice();
    rotations ??= d.rotations.slice();
    tiles[i] = kind;
    rotations[i] = r;
  }
  return tiles && rotations ? { ...d, tiles, rotations } : d;
}

export function fillRect(d: Snapshot, a: Cell, b: Cell, kind: TileKind, rot: Rotation): Snapshot {
  const cells: Cell[] = [];
  for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++)
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) cells.push({ x, y });
  return paintCells(d, cells, kind, rot);
}

/** 상하좌우로 이어진 같은 종류의 타일을 모두 바꾼다 */
export function floodFill(d: Snapshot, start: Cell, kind: TileKind, rot: Rotation): Snapshot {
  if (!inBounds(d, start)) return d;
  const { width: w, height: h } = d;
  const target = d.tiles[start.y * w + start.x];
  const seen = new Uint8Array(w * h);
  const cells: Cell[] = [];
  const stack = [start.y * w + start.x];
  while (stack.length) {
    const i = stack.pop()!;
    if (seen[i] || d.tiles[i] !== target) continue;
    seen[i] = 1;
    const x = i % w;
    cells.push({ x, y: (i - x) / w });
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    if (i >= w) stack.push(i - w);
    if (i < w * (h - 1)) stack.push(i + w);
  }
  return paintCells(d, cells, kind, rot);
}

/** 놓인 타일을 90° 돌린다. 회전 불가 타일이면 그대로 */
export function rotateCell(d: Snapshot, c: Cell, dir: 1 | -1): Snapshot {
  if (!inBounds(d, c)) return d;
  const i = c.y * d.width + c.x;
  if (!ROTATABLE_TILES.has(d.tiles[i])) return d;
  const rotations = d.rotations.slice();
  rotations[i] = turn(rotations[i], dir);
  return { ...d, rotations };
}

/** 드래그 중 마우스가 건너뛴 칸을 메우는 브레젠험 직선 */
export function lineCells(a: Cell, b: Cell): Cell[] {
  const cells: Cell[] = [];
  let { x, y } = a;
  const dx = Math.abs(b.x - x), dy = -Math.abs(b.y - y);
  const sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    cells.push({ x, y });
    if (x === b.x && y === b.y) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return cells;
}

/** 크기 변경: 왼쪽 위 기준으로 기존 내용(타일+회전)을 유지하고 새 칸은 바닥으로 */
export function resizeDoc(d: Snapshot, nw: number, nh: number): Snapshot {
  const tiles: TileKind[] = new Array(nw * nh).fill('floor');
  const rotations: Rotation[] = new Array(nw * nh).fill(0);
  for (let y = 0; y < Math.min(d.height, nh); y++) {
    for (let x = 0; x < Math.min(d.width, nw); x++) {
      tiles[y * nw + x] = d.tiles[y * d.width + x];
      rotations[y * nw + x] = d.rotations[y * d.width + x];
    }
  }
  return { width: nw, height: nh, tiles, rotations };
}
