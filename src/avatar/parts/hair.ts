// 머리 스타일 8종(short/long/bob/spiky/bald/twintail/afro/mohawk)을 방향별로 그린다.
import type { HairStyle } from '@office/shared';
import type { PixelGrid } from '../pixelGrid';
import type { AvatarPalette } from '../palette';
import type { Pose } from './pose';

type HairDrawer = (g: PixelGrid, p: AvatarPalette) => void;

// ── 정면 ──
const front: Record<HairStyle, HairDrawer> = {
  short: (g, p) => {
    g.roundRect(7, 7, 18, 8, 3, p.hair);
    g.rect(7, 13, 2, 5, p.hair);
    g.rect(23, 13, 2, 5, p.hair);
    g.rect(9, 15, 4, 1, p.hair);
    g.rect(17, 15, 5, 1, p.hair);
    g.rect(11, 9, 4, 1, p.hairLight);
  },
  long: (g, p) => {
    g.roundRect(7, 7, 18, 8, 3, p.hair);
    g.rect(6, 12, 3, 16, p.hair);
    g.rect(23, 12, 3, 16, p.hair);
    g.rect(8, 15, 6, 1, p.hair);
    g.rect(18, 15, 6, 1, p.hair);
    g.rect(8, 16, 1, 11, p.hairShade);
    g.rect(23, 16, 1, 11, p.hairShade);
    g.rect(11, 9, 4, 1, p.hairLight);
  },
  bob: (g, p) => {
    g.roundRect(6, 6, 20, 10, 4, p.hair);
    g.rect(6, 13, 3, 9, p.hair);
    g.rect(23, 13, 3, 9, p.hair);
    g.rect(8, 15, 16, 1, p.hair);
    g.rect(6, 21, 3, 1, p.hairShade);
    g.rect(23, 21, 3, 1, p.hairShade);
    g.rect(10, 8, 5, 1, p.hairLight);
  },
  spiky: (g, p) => {
    [[10, 5], [14, 4], [18, 4], [22, 5]].forEach(([cx, top]) => g.spike(cx, top, 4, p.hair));
    g.roundRect(8, 8, 16, 7, 2, p.hair);
    g.rect(7, 12, 2, 5, p.hair);
    g.rect(23, 12, 2, 5, p.hair);
    [10, 11, 14, 17, 18, 21].forEach((x) => g.set(x, 15, p.hair));
    g.rect(13, 9, 3, 1, p.hairLight);
  },
  bald: () => {},
  twintail: (g, p) => {
    // 정수리 베이스
    g.roundRect(8, 7, 16, 8, 3, p.hair);
    // 왼쪽 트윈테일
    g.rect(6, 12, 4, 14, p.hair);
    g.rect(5, 20, 3, 4, p.hairShade);
    // 오른쪽 트윈테일
    g.rect(22, 12, 4, 14, p.hair);
    g.rect(23, 20, 3, 4, p.hairShade);
    g.rect(10, 9, 4, 1, p.hairLight);
  },
  afro: (g, p) => {
    // 큰 둥근 아프로
    g.roundRect(4, 4, 24, 20, 8, p.hair);
    g.rect(8, 7, 3, 1, p.hairLight);
    g.rect(14, 5, 3, 1, p.hairLight);
    g.rect(20, 7, 3, 1, p.hairLight);
  },
  mohawk: (g, p) => {
    // 양옆은 짧고 가운데만 세워진 모히칸
    g.rect(7, 13, 3, 5, p.hair);
    g.rect(22, 13, 3, 5, p.hair);
    // 가운데 볏
    g.rect(13, 4, 6, 10, p.hair);
    g.spike(14, 3, 3, p.hair);
    g.spike(17, 2, 3, p.hair);
    g.spike(20, 3, 3, p.hair);
    g.rect(14, 5, 3, 1, p.hairLight);
  },
};

// ── 뒷모습 ──
const back: Record<HairStyle, HairDrawer> = {
  short: (g, p) => {
    g.roundRect(7, 7, 18, 15, 3, p.hair);
    g.rect(9, 20, 14, 1, p.hairShade);
    g.rect(11, 9, 4, 1, p.hairLight);
  },
  long: (g, p) => {
    g.roundRect(6, 7, 20, 16, 3, p.hair);
    g.rect(7, 20, 18, 10, p.hair);
    g.rect(16, 12, 1, 18, p.hairShade);
    [8, 12, 20, 24].forEach((x) => g.set(x, 30, p.hair));
    g.rect(10, 9, 4, 1, p.hairLight);
  },
  bob: (g, p) => {
    g.roundRect(6, 6, 20, 16, 4, p.hair);
    g.rect(7, 21, 18, 1, p.hairShade);
    g.rect(10, 8, 5, 1, p.hairLight);
  },
  spiky: (g, p) => {
    [[10, 5], [14, 4], [18, 4], [22, 5]].forEach(([cx, top]) => g.spike(cx, top, 4, p.hair));
    g.roundRect(7, 8, 18, 14, 2, p.hair);
    [10, 14, 18, 22].forEach((x) => g.set(x, 22, p.hair));
    g.rect(13, 9, 3, 1, p.hairLight);
  },
  bald: () => {},
  twintail: (g, p) => {
    g.roundRect(7, 7, 18, 10, 3, p.hair);
    // 왼쪽 트윈테일 (뒤에서는 양쪽 보임)
    g.rect(6, 14, 4, 14, p.hair);
    g.rect(22, 14, 4, 14, p.hair);
    g.rect(10, 9, 4, 1, p.hairLight);
  },
  afro: (g, p) => {
    g.roundRect(4, 4, 24, 22, 8, p.hair);
    g.rect(8, 6, 3, 1, p.hairLight);
  },
  mohawk: (g, p) => {
    g.rect(13, 4, 6, 12, p.hair);
    g.spike(14, 3, 3, p.hair);
    g.spike(17, 2, 3, p.hair);
    g.rect(14, 5, 3, 1, p.hairLight);
  },
};

// ── 옆모습 (오른쪽) ──
const side: Record<HairStyle, HairDrawer> = {
  short: (g, p) => {
    g.roundRect(8, 7, 16, 7, 3, p.hair);
    g.rect(8, 12, 5, 8, p.hair);
    g.rect(19, 14, 4, 1, p.hair);
    g.rect(13, 8, 5, 1, p.hairLight);
  },
  long: (g, p) => {
    g.roundRect(8, 7, 16, 7, 3, p.hair);
    g.rect(7, 12, 8, 17, p.hair);
    g.rect(19, 14, 4, 1, p.hair);
    g.rect(14, 14, 1, 14, p.hairShade);
    g.rect(13, 8, 5, 1, p.hairLight);
  },
  bob: (g, p) => {
    g.roundRect(7, 6, 18, 9, 4, p.hair);
    g.rect(7, 12, 9, 10, p.hair);
    g.rect(18, 14, 6, 1, p.hair);
    g.rect(7, 21, 9, 1, p.hairShade);
    g.rect(12, 8, 5, 1, p.hairLight);
  },
  spiky: (g, p) => {
    [[11, 4], [15, 4], [19, 5]].forEach(([cx, top]) => g.spike(cx, top, 4, p.hair));
    g.spike(8, 7, 4, p.hair);
    g.roundRect(9, 8, 15, 6, 2, p.hair);
    g.rect(8, 11, 5, 8, p.hair);
    g.set(20, 14, p.hair);
    g.set(22, 14, p.hair);
    g.rect(13, 9, 3, 1, p.hairLight);
  },
  bald: (g, p) => {
    g.rect(12, 10, 3, 1, p.skinLight);
  },
  twintail: (g, p) => {
    g.roundRect(8, 7, 16, 8, 3, p.hair);
    // 옆에서는 앞쪽 트윈테일만 보임
    g.rect(7, 13, 5, 14, p.hair);
    g.rect(8, 21, 3, 4, p.hairShade);
    g.rect(13, 8, 5, 1, p.hairLight);
  },
  afro: (g, p) => {
    g.roundRect(5, 4, 22, 20, 8, p.hair);
    g.rect(9, 6, 3, 1, p.hairLight);
  },
  mohawk: (g, p) => {
    g.rect(8, 11, 4, 8, p.hair);
    // 옆에서 본 볏
    g.rect(13, 4, 5, 10, p.hair);
    g.spike(15, 3, 3, p.hair);
    g.spike(18, 2, 3, p.hair);
    g.rect(14, 5, 3, 1, p.hairLight);
  },
};

export function drawHair(g: PixelGrid, p: AvatarPalette, style: HairStyle, pose: Pose) {
  const table = pose.dir === 'down' ? front : pose.dir === 'up' ? back : side;
  table[style](g, p);
}

