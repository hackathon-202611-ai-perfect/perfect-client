// 코드로 생성하는 맵 템플릿: "빈 방"(외벽+바닥+spawn), "기본 오피스"(회의실 2개 + 책상 구역, 책상 줄마다 의자 방향 0/2 번갈아).
import type { Rotation, TileKind } from '@office/shared';
import type { Snapshot } from './history';

export type TemplateId = 'empty' | 'office';

export const TEMPLATES: { id: TemplateId; label: string; hint: string }[] = [
  { id: 'empty', label: '빈 방', hint: '외벽 + 바닥 + 입장 지점' },
  { id: 'office', label: '기본 오피스', hint: '회의실·책상이 있는 28×18 사무실' },
];

const OFFICE_W = 28;
const OFFICE_H = 18;

const zeroRotations = (w: number, h: number): Rotation[] => new Array(w * h).fill(0);

function grid(w: number, h: number) {
  const tiles: TileKind[] = new Array(w * h).fill('floor');
  const set = (x: number, y: number, k: TileKind) => { if (x >= 0 && y >= 0 && x < w && y < h) tiles[y * w + x] = k; };
  const rect = (x: number, y: number, rw: number, rh: number, k: TileKind) => {
    for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) set(x + i, y + j, k);
  };
  const border = (x: number, y: number, rw: number, rh: number, k: TileKind) => {
    rect(x, y, rw, 1, k); rect(x, y + rh - 1, rw, 1, k); rect(x, y, 1, rh, k); rect(x + rw - 1, y, 1, rh, k);
  };
  return { tiles, set, rect, border };
}

export function emptyRoom(w: number, h: number): Snapshot {
  const g = grid(w, h);
  g.border(0, 0, w, h, 'wall');
  g.set(Math.floor(w / 2), Math.floor(h / 2), 'spawn');
  return { width: w, height: h, tiles: g.tiles, rotations: zeroRotations(w, h) };
}

export function defaultOffice(): Snapshot {
  const w = OFFICE_W, h = OFFICE_H;
  const g = grid(w, h);
  g.border(0, 0, w, h, 'wall');

  // 큰 회의실 (왼쪽 위) — 문은 오른쪽 벽
  g.rect(1, 1, 9, 7, 'meeting');
  g.rect(10, 1, 1, 8, 'wall');
  g.rect(1, 8, 10, 1, 'wall');
  g.set(10, 4, 'floor');
  g.set(10, 5, 'floor');
  g.set(1, 1, 'plant');
  g.set(9, 1, 'plant');

  // 작은 회의실 (왼쪽 아래) — 문은 오른쪽 벽
  g.rect(1, 11, 7, 6, 'meeting');
  g.rect(1, 10, 8, 1, 'wall');
  g.rect(8, 10, 1, 7, 'wall');
  g.set(8, 13, 'floor');
  g.set(1, 16, 'plant');

  // 책상 구역 (오른쪽) — 책상 줄마다 의자 방향을 아래(0)/위(2)로 번갈아, 3·7행 줄은 사이 통로를 두고 마주 본다
  const rotations = zeroRotations(w, h);
  [3, 7, 11].forEach((y, row) => {
    for (const x of [14, 15, 19, 20, 24, 25]) {
      g.set(x, y, 'desk');
      rotations[y * w + x] = row % 2 === 0 ? 0 : 2;
    }
  });

  // 장식 + 입장 지점
  [[12, 1], [26, 1], [26, 16], [12, 16]].forEach(([x, y]) => g.set(x, y, 'plant'));
  g.set(17, 15, 'spawn');
  g.set(18, 15, 'spawn');
  return { width: w, height: h, tiles: g.tiles, rotations };
}

export function buildTemplate(id: TemplateId, w: number, h: number): Snapshot {
  return id === 'office' ? defaultOffice() : emptyRoom(w, h);
}
