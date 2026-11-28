// Appearance 에서 실제로 칠할 색 묶음(그림자/하이라이트 포함)을 만든다.
import type { Appearance } from '@office/shared';
import { mix, shade } from './color';

export interface AvatarPalette {
  outline: string;
  skin: string; skinShade: string; skinLight: string; blush: string;
  hair: string; hairShade: string; hairLight: string;
  top: string; topShade: string; topLight: string;
  bottom: string; bottomShade: string;
  shoe: string; shoeLight: string;
  eye: string; eyeLight: string; mouth: string;
  cap: string; capShade: string; capLight: string;
  gear: string; gearLight: string; micTip: string;
  glassFrame: string;
}

export function makePalette(a: Appearance): AvatarPalette {
  const shoeBase = a.shoeColor ?? '#2a2433';
  return {
    outline: '#1b1626',
    skin: a.skin, skinShade: shade(a.skin, -0.18), skinLight: shade(a.skin, 0.35), blush: mix(a.skin, '#ff6b8b', 0.35),
    hair: a.hairColor, hairShade: shade(a.hairColor, -0.25), hairLight: shade(a.hairColor, 0.25),
    top: a.top, topShade: shade(a.top, -0.22), topLight: shade(a.top, 0.2),
    bottom: a.bottom, bottomShade: shade(a.bottom, -0.25),
    shoe: shoeBase, shoeLight: shade(shoeBase, 0.3),
    eye: '#241b2f', eyeLight: '#ffffff', mouth: mix(a.skin, '#8a2b3a', 0.55),
    cap: a.top, capShade: shade(a.top, -0.3), capLight: shade(a.top, 0.45),
    gear: '#2c3140', gearLight: '#5d6578', micTip: '#3ccf91',
    glassFrame: '#2a2238',
  };
}
