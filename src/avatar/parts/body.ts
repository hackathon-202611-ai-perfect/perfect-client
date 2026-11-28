// 몸통·팔·다리 그리기. 정면/뒷면은 같은 실루엣, 옆모습(오른쪽)은 별도. 왼쪽은 오른쪽을 좌우 반전해서 만든다.
import type { PixelGrid } from '../pixelGrid';
import type { AvatarPalette } from '../palette';
import type { Pose } from './pose';

// ── 정면 / 뒷면 ──────────────────────────────
/** 다리: lift 만큼 발을 들어 올림 (y36~45, 발바닥 y45) */
function frontLeg(g: PixelGrid, p: AvatarPalette, x: number, shoeX: number, lift: number) {
  g.rect(x, 36, 4, 8 - lift, p.bottom);
  g.rect(shoeX, 44 - lift, 5, 2, p.shoe);
  g.rect(shoeX + 1, 44 - lift, 3, 1, p.shoeLight);
}

export function drawLegsFrontBack(g: PixelGrid, p: AvatarPalette, pose: Pose) {
  frontLeg(g, p, 11, 10, pose.frame === 1 ? 1 : 0);
  frontLeg(g, p, 17, 17, pose.frame === 3 ? 1 : 0);
  // 다리 안쪽 그림자
  g.rect(14, 36, 1, 3, p.bottomShade);
  g.rect(17, 36, 1, 3, p.bottomShade);
}

function frontArm(g: PixelGrid, p: AvatarPalette, x: number, swing: number) {
  g.rect(x, 25 + swing, 2, 4, p.top);
  g.rect(x, 29 + swing, 2, 2, p.skin);
}

export function drawTorsoFrontBack(g: PixelGrid, p: AvatarPalette, pose: Pose, back: boolean) {
  // 허리(하의) + 상의
  g.rect(10, 33, 12, 4, p.bottom);
  g.rect(10, 24, 12, 10, p.top);
  g.rect(21, 25, 1, 9, p.topShade);
  g.rect(11, 25, 1, 7, p.topLight);
  g.rect(10, 33, 12, 1, p.topShade);
  // 팔과 몸통 사이 구분선
  g.rect(10, 27, 1, 5, p.topShade);
  g.rect(21, 27, 1, 5, p.topShade);
  if (!back) {
    // V넥 칼라
    g.rect(14, 24, 4, 1, p.skin);
    g.rect(15, 25, 2, 1, p.skin);
  } else {
    g.rect(13, 24, 6, 1, p.topShade);
  }
  const swing = pose.frame === 1 ? 1 : pose.frame === 3 ? -1 : 0;
  frontArm(g, p, 8, back ? -swing : swing);
  frontArm(g, p, 22, back ? swing : -swing);
}

// ── 옆모습 (오른쪽을 바라봄) ─────────────────
function sideLeg(g: PixelGrid, x: number, legColor: string, shoe: string, shoeLight: string) {
  g.rect(x, 36, 4, 8, legColor);
  g.rect(x, 44, 6, 2, shoe);
  g.rect(x + 2, 44, 3, 1, shoeLight);
}

export function drawLegsSide(g: PixelGrid, p: AvatarPalette, pose: Pose) {
  const far = { leg: p.bottomShade, shoe: p.outline, light: p.shoe };
  const near = { leg: p.bottom, shoe: p.shoe, light: p.shoeLight };
  if (pose.frame === 1) {
    sideLeg(g, 11, far.leg, far.shoe, far.light); // 뒤쪽 다리 뒤로
    sideLeg(g, 17, near.leg, near.shoe, near.light); // 앞쪽 다리 앞으로
  } else if (pose.frame === 3) {
    sideLeg(g, 17, far.leg, far.shoe, far.light);
    sideLeg(g, 11, near.leg, near.shoe, near.light);
  } else {
    sideLeg(g, 14, near.leg, near.shoe, near.light);
  }
}

export function drawTorsoSide(g: PixelGrid, p: AvatarPalette, pose: Pose) {
  g.rect(12, 33, 9, 4, p.bottom);
  g.rect(12, 24, 9, 10, p.top);
  g.rect(12, 25, 1, 8, p.topShade);
  g.rect(12, 33, 9, 1, p.topShade);
  // 팔: 다리와 반대로 흔든다
  if (pose.frame === 1) {
    g.rect(14, 25, 3, 4, p.topLight);
    g.rect(12, 28, 3, 2, p.skin);
  } else if (pose.frame === 3) {
    g.rect(16, 25, 3, 4, p.topLight);
    g.rect(19, 28, 3, 2, p.skin);
  } else {
    g.rect(15, 25, 3, 5, p.topLight);
    g.rect(15, 30, 3, 2, p.skin);
  }
}
