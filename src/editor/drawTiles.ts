// 에디터·썸네일용 타일 그리기. drawTile(ctx, kind, x, y, size, rotation): (x,y) 픽셀 좌상단에 size 크기로 그린다.
// 타일 내부는 16x16 논리 격자 기준으로 그려 어떤 줌에서도 비율이 같다.
// 회전 가능한 타일(책상)은 rotation 0 그림을 셀 중심 기준 시계 방향 rotation×90° 돌려 그린다 (의자: 0=아래 1=왼쪽 2=위 3=오른쪽).
import { ROTATABLE_TILES, type Rotation, type TileKind } from '@office/shared';

export const TILE_COLORS = {
  void: '#06070d',
  floorA: '#e6dfcf', floorB: '#dbd2bf', floorLine: '#cfc5b0',
  wallTop: '#7d86aa', wallFace: '#545c7e', wallDark: '#363c56', wallLine: '#48506f',
  meeting: '#4f6fd0', meetingDot: '#6584e0', meetingEdge: '#4363bf',
  deskTop: '#b9824c', deskEdge: '#7f532c', keyboard: '#e4e7ef',
  chairSeat: '#58628a', chairBack: '#363d5c',
  monitor: '#1f2433', screen: '#7fd6ff',
  pot: '#c4653d', potDark: '#93472a', leaf: '#3fbf6b', leafDark: '#2a8f50',
  spawn: '#3ccf91', spawnDark: '#23946a',
  partition: '#8893b0', partitionDark: '#5c6480',
  restroom: '#c8dde8', restroomEdge: '#8aaabe',
  toilet: '#e8edf2', toiletDark: '#c0c8d4',
  sink: '#d0dce6', sinkDark: '#9ab0c0',
} as const;

type Painter = (r: (px: number, py: number, pw: number, ph: number, c: string) => void) => void;

function floorBase(cell: number): Painter {
  return (r) => {
    r(0, 0, 16, 16, cell % 2 === 0 ? TILE_COLORS.floorA : TILE_COLORS.floorB);
    r(0, 15, 16, 1, TILE_COLORS.floorLine);
  };
}

const painters: Record<Exclude<TileKind, 'floor'>, Painter> = {
  void: (r) => r(0, 0, 16, 16, TILE_COLORS.void),
  wall: (r) => {
    r(0, 0, 16, 16, TILE_COLORS.wallFace);
    r(0, 0, 16, 6, TILE_COLORS.wallTop);
    r(0, 6, 16, 1, TILE_COLORS.wallDark);
    r(0, 11, 16, 1, TILE_COLORS.wallLine);
    r(7, 7, 1, 4, TILE_COLORS.wallLine);
    r(3, 12, 1, 4, TILE_COLORS.wallLine);
    r(11, 12, 1, 4, TILE_COLORS.wallLine);
    r(0, 15, 16, 1, TILE_COLORS.wallDark);
  },
  meeting: (r) => {
    r(0, 0, 16, 16, TILE_COLORS.meeting);
    r(0, 0, 16, 1, TILE_COLORS.meetingEdge);
    r(0, 0, 1, 16, TILE_COLORS.meetingEdge);
    r(4, 4, 2, 2, TILE_COLORS.meetingDot);
    r(11, 11, 2, 2, TILE_COLORS.meetingDot);
  },
  // rotation 0: 모니터가 위쪽, 의자(앉는 자리 쪽)가 아래쪽 가장자리
  desk: (r) => {
    r(1, 2, 14, 8, TILE_COLORS.deskEdge);
    r(1, 2, 14, 7, TILE_COLORS.deskTop);
    r(4, 1, 8, 5, TILE_COLORS.monitor);
    r(5, 2, 6, 3, TILE_COLORS.screen);
    r(7, 6, 2, 1, TILE_COLORS.monitor);
    r(5, 7, 6, 1, TILE_COLORS.keyboard);
    r(5, 11, 6, 3, TILE_COLORS.chairSeat);
    r(4, 14, 8, 2, TILE_COLORS.chairBack);
  },
  plant: (r) => {
    r(4, 1, 8, 7, TILE_COLORS.leafDark);
    r(2, 4, 12, 5, TILE_COLORS.leafDark);
    r(5, 2, 5, 4, TILE_COLORS.leaf);
    r(3, 5, 4, 3, TILE_COLORS.leaf);
    r(9, 5, 4, 3, TILE_COLORS.leaf);
    r(4, 9, 8, 6, TILE_COLORS.pot);
    r(4, 9, 8, 1, TILE_COLORS.potDark);
    r(5, 14, 6, 1, TILE_COLORS.potDark);
  },
  spawn: (r) => {
    r(3, 3, 10, 10, TILE_COLORS.spawnDark);
    r(4, 4, 8, 8, TILE_COLORS.spawn);
    r(7, 5, 2, 6, '#ffffff');
    r(5, 7, 6, 2, '#ffffff');
  },
  partition_cross: (r) => {
    r(7, 0, 2, 16, TILE_COLORS.partition);
    r(0, 7, 16, 2, TILE_COLORS.partition);
    r(7, 0, 1, 16, TILE_COLORS.partitionDark);
    r(0, 7, 16, 1, TILE_COLORS.partitionDark);
  },
  partition_line: (r) => {
    r(0, 7, 16, 2, TILE_COLORS.partition);
    r(0, 7, 16, 1, TILE_COLORS.partitionDark);
  },
  restroom: (r) => {
    r(0, 0, 16, 16, TILE_COLORS.restroom);
    r(0, 0, 16, 1, TILE_COLORS.restroomEdge);
    r(0, 0, 1, 16, TILE_COLORS.restroomEdge);
    r(15, 0, 1, 16, TILE_COLORS.restroomEdge);
    r(0, 15, 16, 1, TILE_COLORS.restroomEdge);
  },
  toilet: (r) => {
    r(3, 1, 10, 11, TILE_COLORS.toilet);
    r(3, 1, 10, 2, TILE_COLORS.toiletDark);
    r(5, 11, 6, 3, TILE_COLORS.toiletDark);
    r(6, 5, 4, 4, TILE_COLORS.restroomEdge);
  },
  sink: (r) => {
    r(2, 3, 12, 8, TILE_COLORS.sink);
    r(2, 3, 12, 2, TILE_COLORS.sinkDark);
    r(7, 0, 2, 3, TILE_COLORS.sinkDark);
    r(5, 11, 6, 2, TILE_COLORS.sinkDark);
  },
};

/** 16x16 격자의 사각형을 셀 중심 기준 시계 방향 rot×90° 돌린 사각형 */
function rotateRect(px: number, py: number, pw: number, ph: number, rot: Rotation): [number, number, number, number] {
  switch (rot) {
    case 1: return [16 - py - ph, px, ph, pw];
    case 2: return [16 - px - pw, 16 - py - ph, pw, ph];
    case 3: return [py, 16 - px - pw, ph, pw];
    default: return [px, py, pw, ph];
  }
}

export function drawTile(
  ctx: CanvasRenderingContext2D,
  kind: TileKind,
  x: number,
  y: number,
  size: number,
  rotation: Rotation = 0,
): void {
  const u = size / 16;
  const rect = (px: number, py: number, pw: number, ph: number, c: string) => {
    const x0 = Math.floor(x + px * u);
    const y0 = Math.floor(y + py * u);
    ctx.fillStyle = c;
    ctx.fillRect(x0, y0, Math.max(1, Math.floor(x + (px + pw) * u) - x0), Math.max(1, Math.floor(y + (py + ph) * u) - y0));
  };
  const rot = ROTATABLE_TILES.has(kind) ? rotation : 0;
  const rotated = (px: number, py: number, pw: number, ph: number, c: string) => rect(...rotateRect(px, py, pw, ph, rot), c);
  const cell = Math.round(x / size) + Math.round(y / size);
  // 가구/표식 타일은 바닥 위에 그린다 (바닥은 회전하지 않음)
  if (kind === 'floor' || kind === 'desk' || kind === 'plant' || kind === 'spawn' || kind === 'partition_cross' || kind === 'partition_line' || kind === 'toilet' || kind === 'sink') floorBase(cell)(rect);
  if (kind !== 'floor') painters[kind](rot ? rotated : rect);
}
