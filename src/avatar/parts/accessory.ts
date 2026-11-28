// 액세서리를 3슬롯(눈·머리·목)으로 나누어 방향별로 그린다.
import type { EyeAccessory, HeadAccessory, NeckAccessory } from '@office/shared';
import type { PixelGrid } from '../pixelGrid';
import type { AvatarPalette } from '../palette';
import type { Pose } from './pose';

// ── 눈 액세서리 ──

function glasses(g: PixelGrid, p: AvatarPalette, pose: Pose) {
  if (pose.dir === 'down') {
    g.ring(10, 15, 4, 5, p.glassFrame);
    g.ring(18, 15, 4, 5, p.glassFrame);
    g.rect(14, 16, 4, 1, p.glassFrame);
    g.rect(8, 16, 2, 1, p.glassFrame);
    g.rect(22, 16, 2, 1, p.glassFrame);
  } else if (pose.dir === 'right') {
    g.ring(18, 15, 4, 5, p.glassFrame);
    g.rect(13, 16, 5, 1, p.glassFrame);
  }
}

function sunglasses(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  const frame = '#1a1a2e';
  const lens = '#2d2d44';
  if (pose.dir === 'down') {
    g.rect(9, 15, 6, 4, lens);
    g.rect(17, 15, 6, 4, lens);
    g.rect(15, 16, 2, 1, frame);
    g.rect(8, 16, 1, 1, frame);
    g.rect(23, 16, 1, 1, frame);
    g.ring(9, 15, 6, 4, frame);
    g.ring(17, 15, 6, 4, frame);
  } else if (pose.dir === 'right') {
    g.rect(17, 15, 6, 4, lens);
    g.ring(17, 15, 6, 4, frame);
    g.rect(13, 16, 4, 1, frame);
  }
}

function monocle(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  const gold = '#c8970a';
  const lens = '#d4e5ff';
  if (pose.dir === 'down') {
    g.ring(17, 14, 6, 6, gold);
    g.rect(18, 15, 4, 4, lens);
    g.rect(20, 20, 1, 4, gold);
  } else if (pose.dir === 'right') {
    g.ring(18, 14, 5, 6, gold);
    g.rect(19, 15, 3, 4, lens);
    g.rect(20, 20, 1, 4, gold);
  }
}

function sparklingEyes(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  const star = '#ffcf4a';
  const glow = '#fff9c4';
  if (pose.dir === 'down') {
    g.set(12, 16, star); g.set(11, 15, glow); g.set(13, 15, glow);
    g.set(20, 16, star); g.set(19, 15, glow); g.set(21, 15, glow);
  } else if (pose.dir === 'right') {
    g.set(20, 16, star); g.set(19, 15, glow); g.set(21, 15, glow);
  }
}

export function drawEyeAccessory(g: PixelGrid, p: AvatarPalette, acc: EyeAccessory, pose: Pose) {
  if (acc === 'glasses') glasses(g, p, pose);
  else if (acc === 'sunglasses') sunglasses(g, p, pose);
  else if (acc === 'monocle') monocle(g, p, pose);
  else if (acc === 'sparkling_eyes') sparklingEyes(g, p, pose);
}

// ── 머리 액세서리 ──

function headset(g: PixelGrid, p: AvatarPalette, pose: Pose) {
  if (pose.dir === 'right') {
    g.rect(14, 5, 2, 9, p.gear);
    g.set(14, 5, p.gearLight);
    g.rect(12, 14, 5, 6, p.gear);
    g.rect(13, 15, 2, 3, p.gearLight);
    g.rect(17, 19, 1, 1, p.gear);
    g.rect(18, 20, 4, 1, p.gear);
    g.set(22, 20, p.micTip);
    return;
  }
  g.rect(10, 5, 12, 1, p.gear);
  g.rect(8, 6, 2, 1, p.gear);
  g.rect(22, 6, 2, 1, p.gear);
  g.rect(7, 7, 1, 6, p.gear);
  g.rect(24, 7, 1, 6, p.gear);
  g.rect(12, 5, 4, 1, p.gearLight);
  g.rect(5, 13, 3, 5, p.gear);
  g.rect(24, 13, 3, 5, p.gear);
  g.rect(6, 14, 1, 3, p.gearLight);
  g.rect(25, 14, 1, 3, p.gearLight);
  if (pose.dir === 'down') {
    g.rect(7, 18, 1, 2, p.gear);
    g.rect(8, 20, 4, 1, p.gear);
    g.set(12, 20, p.micTip);
  }
}

function cap(g: PixelGrid, p: AvatarPalette, pose: Pose) {
  g.clearAbove(6 + g.dy);
  if (pose.dir === 'right') {
    g.roundRect(8, 6, 15, 7, 3, p.cap);
    g.rect(18, 12, 9, 2, p.capShade);
    g.rect(11, 7, 5, 1, p.capLight);
    return;
  }
  if (pose.dir === 'down') {
    g.roundRect(7, 6, 18, 7, 3, p.cap);
    g.rect(6, 12, 20, 2, p.capShade);
    g.rect(15, 8, 2, 2, p.capLight);
    return;
  }
  g.roundRect(7, 6, 18, 8, 3, p.cap);
  g.rect(13, 12, 6, 1, p.capLight);
  g.rect(15, 6, 2, 1, p.capShade);
}

function crown(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  g.clearAbove(4 + g.dy);
  const gold = '#f5c518';
  const goldShade = '#c8970a';
  const gem = '#e84393';
  if (pose.dir === 'right') {
    g.rect(10, 7, 12, 4, gold);
    g.spike(11, 5, 3, gold);
    g.spike(15, 4, 3, gold);
    g.spike(19, 5, 3, gold);
    g.set(15, 5, gem);
    g.rect(10, 10, 12, 1, goldShade);
    return;
  }
  g.rect(8, 7, 16, 4, gold);
  g.spike(9, 5, 3, gold);
  g.spike(14, 4, 3, gold);
  g.spike(19, 5, 3, gold);
  g.set(14, 5, gem);
  g.set(16, 5, gem);
  g.rect(8, 10, 16, 1, goldShade);
}

function bunny(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  g.clearAbove(2 + g.dy);
  const earColor = '#f8c8d4';
  const earInner = '#ff9bb0';
  if (pose.dir === 'right') {
    g.rect(20, 2, 4, 10, earColor);
    g.rect(21, 3, 2, 7, earInner);
    return;
  }
  g.rect(8, 2, 4, 10, earColor);
  g.rect(9, 3, 2, 7, earInner);
  g.rect(20, 2, 4, 10, earColor);
  g.rect(21, 3, 2, 7, earInner);
}

function halo(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  const gold = '#f5c518';
  const glow = '#fff9c4';
  if (pose.dir === 'right') {
    g.rect(12, 3, 10, 2, gold);
    g.rect(13, 2, 8, 1, glow);
    return;
  }
  g.rect(9, 4, 14, 2, gold);
  g.rect(10, 3, 12, 1, glow);
  g.rect(8, 5, 2, 1, gold);
  g.rect(22, 5, 2, 1, gold);
}

function devil(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  g.clearAbove(4 + g.dy);
  const red = '#cc2222';
  const redLight = '#ff5555';
  if (pose.dir === 'right') {
    g.spike(12, 4, 4, red);
    g.spike(20, 5, 3, red);
    g.set(13, 5, redLight);
    return;
  }
  g.spike(10, 4, 4, red);
  g.spike(22, 4, 4, red);
  g.set(11, 5, redLight);
  g.set(23, 5, redLight);
}

export function drawHeadAccessory(g: PixelGrid, p: AvatarPalette, acc: HeadAccessory, pose: Pose) {
  if (acc === 'headset') headset(g, p, pose);
  else if (acc === 'cap') cap(g, p, pose);
  else if (acc === 'crown') crown(g, p, pose);
  else if (acc === 'bunny') bunny(g, p, pose);
  else if (acc === 'halo') halo(g, p, pose);
  else if (acc === 'devil') devil(g, p, pose);
}

// ── 목 액세서리 ──

function necklace(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  const chain = '#8a8a8a';
  const pendant = '#c0c0c0';
  if (pose.dir === 'down') {
    g.rect(12, 24, 8, 1, chain);
    g.rect(15, 25, 2, 2, pendant);
  } else if (pose.dir === 'right') {
    g.rect(15, 24, 6, 1, chain);
    g.rect(18, 25, 2, 2, pendant);
  }
}

function diamondNecklace(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  const chain = '#c0c0c0';
  const gem = '#88ddff';
  const gemLight = '#ccf0ff';
  if (pose.dir === 'down') {
    g.rect(11, 24, 10, 1, chain);
    g.rect(14, 25, 4, 3, gem);
    g.rect(15, 25, 2, 1, gemLight);
  } else if (pose.dir === 'right') {
    g.rect(14, 24, 7, 1, chain);
    g.rect(17, 25, 3, 3, gem);
    g.set(18, 25, gemLight);
  }
}

function goldNecklace(g: PixelGrid, _p: AvatarPalette, pose: Pose) {
  const gold = '#f5c518';
  const goldShade = '#c8970a';
  if (pose.dir === 'down') {
    g.rect(11, 24, 10, 1, gold);
    g.rect(13, 25, 6, 1, gold);
    g.rect(14, 26, 4, 2, gold);
    g.rect(15, 26, 2, 1, goldShade);
  } else if (pose.dir === 'right') {
    g.rect(14, 24, 7, 1, gold);
    g.rect(16, 25, 5, 1, gold);
    g.rect(17, 26, 3, 2, gold);
    g.set(18, 26, goldShade);
  }
}

export function drawNeckAccessory(g: PixelGrid, p: AvatarPalette, acc: NeckAccessory, pose: Pose) {
  if (acc === 'necklace') necklace(g, p, pose);
  else if (acc === 'diamond_necklace') diamondNecklace(g, p, pose);
  else if (acc === 'gold_necklace') goldNecklace(g, p, pose);
}

/** @deprecated 하위 호환용 */
export function drawAccessory(g: PixelGrid, p: AvatarPalette, acc: string, pose: Pose) {
  drawEyeAccessory(g, p, acc as EyeAccessory, pose);
  drawHeadAccessory(g, p, acc as HeadAccessory, pose);
}
