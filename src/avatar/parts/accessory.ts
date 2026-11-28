// 액세서리 3종(glasses/headset/cap)을 방향별로 그린다. 머리카락 위에 덧그린다.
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

export function drawAccessory(g: PixelGrid, p: AvatarPalette, acc: Accessory, pose: Pose) {
  if (acc === 'glasses') glasses(g, p, pose);
  else if (acc === 'headset') headset(g, p, pose);
  else if (acc === 'cap') cap(g, p, pose);
}
