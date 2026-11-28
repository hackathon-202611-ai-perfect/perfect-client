/**
 * 아바타 렌더러 공개 API (ui 에이전트가 구현, game 에이전트가 사용)
 *
 * 스프라이트시트 레이아웃:
 *  - 프레임 크기 FRAME_W x FRAME_H (논리 픽셀)
 *  - 행(row) = 방향 순서 DIRECTIONS (down, left, right, up)
 *  - 열(col) = 걷기 프레임 0..FRAMES_PER_DIR-1 (0 = 서 있기)
 *  - 프레임 index = row * FRAMES_PER_DIR + col
 *  - 발 중앙 = 프레임의 (FRAME_W/2, FRAME_H - 2)
 */
import type { Appearance, Direction } from '@office/shared';
import { FRAME_CACHE_LIMIT } from './constants';
import { makePalette } from './palette';
import { PixelGrid } from './pixelGrid';
import { drawAccessory } from './parts/accessory';
import { drawLegsFrontBack, drawLegsSide, drawTorsoFrontBack, drawTorsoSide } from './parts/body';
import { drawHair } from './parts/hair';
import { drawHead } from './parts/head';
import { makePose } from './parts/pose';

export const FRAME_W = 32;
export const FRAME_H = 48;
export const FRAMES_PER_DIR = 4;
export const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up'];

const cache = new Map<string, PixelGrid>();

/** 픽셀 버퍼에 한 프레임을 그린다. left 는 right 를 좌우 반전 */
function composeFrame(a: Appearance, dir: Direction, frame: number): PixelGrid {
  if (dir === 'left') return composeFrame(a, 'right', frame).mirrorX();
  const p = makePalette(a);
  const pose = makePose(dir, frame);
  const g = new PixelGrid(FRAME_W, FRAME_H);

  // 다리는 땅에 붙어 있고, 상체만 바운스
  if (dir === 'right') drawLegsSide(g, p, pose);
  else drawLegsFrontBack(g, p, pose);

  g.dy = pose.bob;
  if (dir === 'right') drawTorsoSide(g, p, pose);
  else drawTorsoFrontBack(g, p, pose, dir === 'up');
  drawHead(g, p, a, pose);
  drawHair(g, p, a.hairStyle, pose);
  drawAccessory(g, p, a.accessory, pose);
  g.dy = 0;

  g.outline(p.outline);
  return g;
}

function getFrame(a: Appearance, dir: Direction, frame: number): PixelGrid {
  const key = `${appearanceKey(a)}|${dir}|${frame}`;
  let g = cache.get(key);
  if (!g) {
    if (cache.size >= FRAME_CACHE_LIMIT) cache.clear();
    g = composeFrame(a, dir, frame);
    cache.set(key, g);
  }
  return g;
}

/** 프레임 하나를 ctx의 (ox, oy)에 그린다. scale 배율 (정수 권장) */
export function drawAvatarFrame(
  ctx: CanvasRenderingContext2D,
  a: Appearance,
  dir: Direction,
  frame: number,
  ox = 0,
  oy = 0,
  scale = 1,
): void {
  const f = ((Math.floor(frame) % FRAMES_PER_DIR) + FRAMES_PER_DIR) % FRAMES_PER_DIR;
  getFrame(a, dir, f).blit(ctx, ox, oy, scale);
}

/** 전체 스프라이트시트 캔버스 (가로 FRAMES_PER_DIR*FRAME_W, 세로 4*FRAME_H) */
export function buildAvatarSheet(a: Appearance, scale = 1): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = FRAMES_PER_DIR * FRAME_W * scale;
  c.height = DIRECTIONS.length * FRAME_H * scale;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  DIRECTIONS.forEach((d, row) => {
    for (let col = 0; col < FRAMES_PER_DIR; col++) {
      drawAvatarFrame(ctx, a, d, col, col * FRAME_W * scale, row * FRAME_H * scale, scale);
    }
  });
  return c;
}

/** 앉기 포즈 한 프레임: 다리를 접고 몸 전체를 아래로 내린 모습 */
function composeSittingFrame(a: Appearance, dir: Direction): PixelGrid {
  if (dir === 'left') return composeSittingFrame(a, 'right').mirrorX();
  const p = makePalette(a);
  const pose = makePose(dir, 0);
  const g = new PixelGrid(FRAME_W, FRAME_H);

  const sitDrop = 6;
  // 접힌 다리 (짧게 + 아래로 내림)
  if (dir === 'right') {
    // 옆: 무릎을 구부린 형태
    g.rect(12, 38 + sitDrop, 8, 3, p.bottom);
    g.rect(12, 41 + sitDrop, 5, 2, p.shoe);
    g.rect(13, 41 + sitDrop, 3, 1, p.shoeLight);
  } else {
    // 정면/뒷면: 양 다리를 나란히 접은 형태
    g.rect(10, 38 + sitDrop, 5, 3, p.bottom);
    g.rect(17, 38 + sitDrop, 5, 3, p.bottom);
    g.rect(9, 41 + sitDrop, 6, 2, p.shoe);
    g.rect(10, 41 + sitDrop, 3, 1, p.shoeLight);
    g.rect(17, 41 + sitDrop, 6, 2, p.shoe);
    g.rect(18, 41 + sitDrop, 3, 1, p.shoeLight);
    g.rect(14, 38 + sitDrop, 1, 2, p.bottomShade);
    g.rect(17, 38 + sitDrop, 1, 2, p.bottomShade);
  }

  // 상체 (drop만큼 아래로)
  g.dy = sitDrop;
  if (dir === 'right') drawTorsoSide(g, p, pose);
  else drawTorsoFrontBack(g, p, pose, dir === 'up');
  drawHead(g, p, a, pose);
  drawHair(g, p, a.hairStyle, pose);
  drawAccessory(g, p, a.accessory, pose);
  g.dy = 0;

  g.outline(p.outline);
  return g;
}

/** 앉기 프레임을 4방향(down/left/right/up) 1프레임씩 담은 시트 */
export function buildSittingSheet(a: Appearance, scale = 1): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = FRAME_W * scale;
  c.height = DIRECTIONS.length * FRAME_H * scale;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  DIRECTIONS.forEach((d, row) => {
    const g = d === 'left' ? composeSittingFrame(a, 'right').mirrorX() : composeSittingFrame(a, d);
    g.blit(ctx, 0, row * FRAME_H * scale, scale);
  });
  return c;
}

/** 앉기 텍스처 키 */
export const sittingKey = (a: Appearance) => appearanceKey(a) + '_sit';

/** 아바타 외형으로 만든 고유 텍스처 키 (Phaser 텍스처 캐시용) */
export const appearanceKey = (a: Appearance) =>
  'avatar_' + [a.skin, a.hairStyle, a.hairColor, a.top, a.bottom, a.accessory, a.shoeColor ?? '2a2433'].join('_').replace(/#/g, '');
