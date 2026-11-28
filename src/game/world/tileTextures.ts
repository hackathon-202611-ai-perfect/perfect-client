// 타일 종류별 그림을 캔버스 2D 로 코드로 그린다 (외부 에셋 없음). 에디터와 비슷한 톤.
import type { Rotation, TileKind } from '@office/shared';

const C = {
  void: '#0b0d17',
  floorA: '#d9cdb4',
  floorB: '#d0c2a6',
  floorLine: 'rgba(0,0,0,0.06)',
  wallTop: '#7d86ad',
  wallTopEdge: '#99a2c7',
  wallFace: '#4c5372',
  wallFaceDark: '#3b4160',
  wallBrick: 'rgba(0,0,0,0.18)',
  meetingA: '#5b7fd6',
  meetingB: '#5577cc',
  meetingDot: 'rgba(255,255,255,0.10)',
  deskTop: '#b07a4a',
  deskEdge: '#7f532e',
  monitor: '#1d2133',
  screen: '#6c8cff',
  keyboard: '#e8eaf4',
  chairSeat: '#3b4160',
  chairBack: '#262b40',
  pot: '#b5643c',
  potDark: '#8c4a2b',
  leaf: '#3f9d5a',
  leafLight: '#5cc27a',
  spawnRing: '#3ccf91',
  shadow: 'rgba(0,0,0,0.18)',
  partition: '#8893b0',
  partitionDark: '#5c6480',
  restroomA: '#c0d6e2',
  restroomB: '#b4cad8',
  restroomEdge: 'rgba(0,0,0,0.08)',
  toilet: '#e8edf2',
  toiletDark: '#c0c8d4',
  sink: '#d0dce6',
  sinkDark: '#9ab0c0',
  faucet: '#7a9aad',
} as const;

/** 주변 정보(벽 높이감) + 회전 */
export interface TileNeighbors {
  belowIsWall: boolean;
  /** 회전 가능한 타일(책상)의 시계 방향 90° 단위 회전. 그 외 타일은 무시 */
  rotation: Rotation;
}

function drawFloor(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, gx: number, gy: number) {
  ctx.fillStyle = (gx + gy) % 2 === 0 ? C.floorA : C.floorB;
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = C.floorLine;
  ctx.fillRect(x, y + s - 1, s, 1);
  ctx.fillRect(x + s - 1, y, 1, s);
}

function drawWall(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, n: TileNeighbors) {
  if (n.belowIsWall) {
    // 위에서 내려다본 벽 윗면만
    ctx.fillStyle = C.wallTop;
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = C.wallTopEdge;
    ctx.fillRect(x, y, s, 2);
    return;
  }
  // 윗면(위쪽 40%) + 앞면(벽돌 무늬) → 약간의 높이감
  const top = Math.round(s * 0.4);
  ctx.fillStyle = C.wallTop;
  ctx.fillRect(x, y, s, top);
  ctx.fillStyle = C.wallTopEdge;
  ctx.fillRect(x, y, s, 2);
  ctx.fillStyle = C.wallFace;
  ctx.fillRect(x, y + top, s, s - top);
  ctx.fillStyle = C.wallBrick;
  const rowH = Math.max(4, Math.round((s - top) / 3));
  for (let r = 0, yy = y + top; yy < y + s; r++, yy += rowH) {
    ctx.fillRect(x, yy, s, 1);
    const off = r % 2 === 0 ? 0 : s / 4;
    for (let xx = x + off; xx < x + s; xx += s / 2) ctx.fillRect(Math.round(xx), yy, 1, rowH);
  }
  ctx.fillStyle = C.wallFaceDark;
  ctx.fillRect(x, y + s - 2, s, 2);
}

function drawMeeting(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, gx: number, gy: number) {
  ctx.fillStyle = (gx + gy) % 2 === 0 ? C.meetingA : C.meetingB;
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = C.meetingDot;
  const q = s / 4;
  ctx.fillRect(x + q, y + q, 2, 2);
  ctx.fillRect(x + 3 * q, y + 3 * q, 2, 2);
}

/** 책상: rotation 0 = 모니터 위쪽, 의자 아래쪽. 셀 중심 기준 시계 방향 rotation×90° 회전 */
function drawDesk(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rotation: Rotation) {
  const p = s / 32;
  ctx.save();
  if (rotation !== 0) {
    ctx.translate(x + s / 2, y + s / 2);
    ctx.rotate((rotation * Math.PI) / 2);
    ctx.translate(-(x + s / 2), -(y + s / 2));
  }
  // 그림자 + 책상 앞면/윗면
  ctx.fillStyle = C.shadow;
  ctx.fillRect(x + 3 * p, y + 21 * p, 26 * p, 3 * p);
  ctx.fillStyle = C.deskEdge;
  ctx.fillRect(x + 2 * p, y + 9 * p, 28 * p, 12 * p);
  ctx.fillStyle = C.deskTop;
  ctx.fillRect(x + 2 * p, y + 7 * p, 28 * p, 11 * p);
  // 모니터 (위쪽)
  ctx.fillStyle = C.monitor;
  ctx.fillRect(x + 9 * p, y + 1 * p, 14 * p, 8 * p);
  ctx.fillRect(x + 14 * p, y + 9 * p, 4 * p, 2 * p);
  ctx.fillStyle = C.screen;
  ctx.fillRect(x + 10 * p, y + 2 * p, 12 * p, 5 * p);
  // 키보드
  ctx.fillStyle = C.keyboard;
  ctx.fillRect(x + 10 * p, y + 13 * p, 12 * p, 3 * p);
  ctx.restore();
}

function drawPlant(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const p = s / 32;
  ctx.fillStyle = C.shadow;
  ctx.beginPath();
  ctx.ellipse(x + 16 * p, y + 28 * p, 9 * p, 3 * p, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.potDark;
  ctx.fillRect(x + 10 * p, y + 18 * p, 12 * p, 10 * p);
  ctx.fillStyle = C.pot;
  ctx.fillRect(x + 9 * p, y + 17 * p, 14 * p, 4 * p);
  ctx.fillStyle = C.leaf;
  ctx.beginPath();
  ctx.arc(x + 16 * p, y + 11 * p, 8 * p, 0, Math.PI * 2);
  ctx.arc(x + 10 * p, y + 14 * p, 5 * p, 0, Math.PI * 2);
  ctx.arc(x + 22 * p, y + 14 * p, 5 * p, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.leafLight;
  ctx.fillRect(x + 13 * p, y + 6 * p, 3 * p, 3 * p);
  ctx.fillRect(x + 19 * p, y + 11 * p, 2 * p, 2 * p);
}

function drawSpawn(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.strokeStyle = C.spawnRing;
  ctx.lineWidth = Math.max(2, s / 16);
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.ellipse(x + s / 2, y + s / 2, s * 0.32, s * 0.22, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = C.spawnRing;
  ctx.fillRect(x + s / 2 - 1, y + s / 2 - 1, 2, 2);
}

function drawPartitionCross(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const p = s / 16;
  ctx.fillStyle = C.partition;
  ctx.fillRect(x + 7 * p, y, 2 * p, s);
  ctx.fillRect(x, y + 7 * p, s, 2 * p);
  ctx.fillStyle = C.partitionDark;
  ctx.fillRect(x + 7 * p, y, p, s);
  ctx.fillRect(x, y + 7 * p, s, p);
}

function drawPartitionLine(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rotation: Rotation) {
  const p = s / 16;
  ctx.save();
  if (rotation === 1 || rotation === 3) {
    ctx.translate(x + s / 2, y + s / 2);
    ctx.rotate(Math.PI / 2);
    ctx.translate(-(x + s / 2), -(y + s / 2));
  }
  ctx.fillStyle = C.partition;
  ctx.fillRect(x, y + 7 * p, s, 2 * p);
  ctx.fillStyle = C.partitionDark;
  ctx.fillRect(x, y + 7 * p, s, p);
  ctx.restore();
}

function drawRestroom(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, gx: number, gy: number) {
  ctx.fillStyle = (gx + gy) % 2 === 0 ? C.restroomA : C.restroomB;
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = C.restroomEdge;
  ctx.fillRect(x, y + s - 1, s, 1);
  ctx.fillRect(x + s - 1, y, 1, s);
}

function drawToilet(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const p = s / 32;
  ctx.fillStyle = C.toilet;
  ctx.fillRect(x + 6 * p, y + 2 * p, 20 * p, 22 * p);
  ctx.fillStyle = C.toiletDark;
  ctx.fillRect(x + 6 * p, y + 2 * p, 20 * p, 4 * p);
  ctx.fillRect(x + 10 * p, y + 23 * p, 12 * p, 5 * p);
  ctx.fillStyle = C.restroomEdge;
  ctx.fillRect(x + 12 * p, y + 10 * p, 8 * p, 8 * p);
}

function drawSink(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const p = s / 32;
  ctx.fillStyle = C.sink;
  ctx.fillRect(x + 4 * p, y + 6 * p, 24 * p, 16 * p);
  ctx.fillStyle = C.sinkDark;
  ctx.fillRect(x + 4 * p, y + 6 * p, 24 * p, 4 * p);
  ctx.fillStyle = C.faucet;
  ctx.fillRect(x + 14 * p, y + 1 * p, 4 * p, 5 * p);
  ctx.fillRect(x + 10 * p, y + 22 * p, 12 * p, 4 * p);
}

/** 셀 하나를 (x, y) 픽셀 위치에 그린다. gx/gy 는 격자 좌표(체크 무늬용) */
export function drawTile(
  ctx: CanvasRenderingContext2D,
  kind: TileKind,
  x: number,
  y: number,
  s: number,
  gx: number,
  gy: number,
  n: TileNeighbors,
): void {
  switch (kind) {
    case 'void':
      ctx.fillStyle = C.void;
      ctx.fillRect(x, y, s, s);
      return;
    case 'wall':
      drawWall(ctx, x, y, s, n);
      return;
    case 'meeting':
      drawMeeting(ctx, x, y, s, gx, gy);
      return;
    case 'restroom':
      drawRestroom(ctx, x, y, s, gx, gy);
      return;
    default:
      drawFloor(ctx, x, y, s, gx, gy);
      if (kind === 'desk') drawDesk(ctx, x, y, s, n.rotation);
      else if (kind === 'plant') drawPlant(ctx, x, y, s);
      else if (kind === 'spawn') drawSpawn(ctx, x, y, s);
      else if (kind === 'partition_cross') drawPartitionCross(ctx, x, y, s);
      else if (kind === 'partition_line') drawPartitionLine(ctx, x, y, s, n.rotation);
      else if (kind === 'toilet') drawToilet(ctx, x, y, s);
      else if (kind === 'sink') drawSink(ctx, x, y, s);
  }
}
