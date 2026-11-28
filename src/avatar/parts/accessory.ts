// 액세서리 7종(glasses/headset/cap/crown/bunny/halo/devil)을 방향별로 그린다.
import type { Accessory } from '@office/shared';
import type { PixelGrid } from '../pixelGrid';
import type { AvatarPalette } from '../palette';
import type { Pose } from './pose';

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
  // 뒷모습에서는 보이지 않음
}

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
  // 정면/뒷면: 머리 위 밴드 + 양쪽 이어컵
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
  g.clearAbove(6 + g.dy); // 모자 위로 삐져나온 머리카락 제거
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

function crown(g: PixelGrid, p: AvatarPalette, pose: Pose) {
  g.clearAbove(4 + g.dy);
  const gold = '#f5c518';
  const goldShade = '#c8970a';
  const gem = '#e84393';
  if (pose.dir === 'right') {
    // 왕관 밴드
    g.rect(10, 7, 12, 4, gold);
    // 왕관 톱니 3개
    g.spike(11, 5, 3, gold);
    g.spike(15, 4, 3, gold);
    g.spike(19, 5, 3, gold);
    g.set(15, 5, gem);
    g.rect(10, 10, 12, 1, goldShade);
    return;
  }
  // 정면/뒷면
  g.rect(8, 7, 16, 4, gold);
  g.spike(9, 5, 3, gold);
  g.spike(14, 4, 3, gold);
  g.spike(19, 5, 3, gold);
  g.set(14, 5, gem);
  g.set(16, 5, gem);
  g.rect(8, 10, 16, 1, goldShade);
}

function bunny(g: PixelGrid, p: AvatarPalette, pose: Pose) {
  g.clearAbove(2 + g.dy);
  const earColor = '#f8c8d4';
  const earInner = '#ff9bb0';
  if (pose.dir === 'right') {
    g.rect(20, 2, 4, 10, earColor);
    g.rect(21, 3, 2, 7, earInner);
    return;
  }
  // 정면/뒷면: 양쪽 귀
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
  // 정면: 타원 헤일로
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
  // 정면: 양쪽 뿔
  g.spike(10, 4, 4, red);
  g.spike(22, 4, 4, red);
  g.set(11, 5, redLight);
  g.set(23, 5, redLight);
}

export function drawAccessory(g: PixelGrid, p: AvatarPalette, acc: Accessory, pose: Pose) {
  if (acc === 'glasses') glasses(g, p, pose);
  else if (acc === 'headset') headset(g, p, pose);
  else if (acc === 'cap') cap(g, p, pose);
  else if (acc === 'crown') crown(g, p, pose);
  else if (acc === 'bunny') bunny(g, p, pose);
  else if (acc === 'halo') halo(g, p, pose);
  else if (acc === 'devil') devil(g, p, pose);
}
