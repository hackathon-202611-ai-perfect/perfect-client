// 머리(피부)·얼굴·귀 그리기. 머리 영역: 정면/뒷면 x8~23, 옆모습 x9~23, 세로 y9~23.
import type { Appearance } from '@office/shared';
import type { PixelGrid } from '../pixelGrid';
import type { AvatarPalette } from '../palette';
import type { Pose } from './pose';

function eye(g: PixelGrid, p: AvatarPalette, x: number) {
  g.rect(x, 16, 2, 3, p.eye);
  g.set(x + 1, 16, p.eyeLight);
}

export function drawHead(g: PixelGrid, p: AvatarPalette, a: Appearance, pose: Pose) {
  if (pose.dir === 'right') {
    g.roundRect(9, 9, 15, 15, 2, p.skin);
    g.rect(11, 23, 11, 1, p.skinShade);
    eye(g, p, 19);
    g.rect(19, 20, 2, 1, p.blush);
    g.set(22, 20, p.mouth);
    // 귀 (단발/긴머리는 머리카락이 덮음)
    if (a.hairStyle !== 'long' && a.hairStyle !== 'bob') {
      g.rect(13, 16, 2, 3, p.skinShade);
      g.set(14, 17, p.skin);
    }
    return;
  }

  g.roundRect(8, 9, 16, 15, 2, p.skin);
  g.rect(10, 23, 12, 1, p.skinShade);
  if (pose.dir === 'down') {
    eye(g, p, 11);
    eye(g, p, 19);
    g.rect(9, 19, 2, 1, p.blush);
    g.rect(21, 19, 2, 1, p.blush);
    g.rect(15, 20, 2, 1, p.mouth);
  }
  if (a.hairStyle === 'bald') {
    // 귀 + 정수리 반짝임
    g.rect(7, 15, 1, 3, p.skinShade);
    g.rect(24, 15, 1, 3, p.skinShade);
    g.rect(11, 10, 3, 1, p.skinLight);
    g.set(10, 11, p.skinLight);
  }
}
