// 커스터마이징 화면용 프리셋 색·옵션 라벨과 랜덤 외형 생성.
import type { Appearance, EyeAccessory, HairStyle, HeadAccessory, NeckAccessory } from '@office/shared';
import { getOwnedValues } from '../lib/shopItems';

export const SKIN_SWATCHES = ['#ffe3cc', '#f2c9a0', '#e0ac7e', '#c68b5e', '#8d5a3b', '#5c3a24'];
export const HAIR_SWATCHES = ['#1f1a1c', '#3b2a20', '#7a4a2a', '#c98b3c', '#e8d27a', '#d9534f', '#7c5cff', '#b8bdd1'];
export const TOP_SWATCHES = ['#4f7cff', '#3ccf91', '#ff7a59', '#ffcf4a', '#e75480', '#8f6cff', '#f1f2f6', '#2d3142'];
export const BOTTOM_SWATCHES = ['#2d3142', '#3d4b7a', '#5a4636', '#6b7280', '#1f2937', '#a3825a'];
export const SHOE_SWATCHES = ['#2a2433', '#5a3e2b', '#ffffff', '#ff4444', '#4f7cff', '#3ccf91', '#ffcf4a', '#1a1a1a'];

export const HAIR_STYLE_OPTIONS: { value: HairStyle; label: string }[] = [
  { value: 'short', label: '짧은 머리' },
  { value: 'long', label: '긴 머리' },
  { value: 'bob', label: '단발' },
  { value: 'spiky', label: '삐죽 머리' },
  { value: 'bald', label: '민머리' },
  { value: 'twintail', label: '트윈테일' },
  { value: 'afro', label: '아프로' },
  { value: 'mohawk', label: '모히칸' },
];

export const EYE_ACCESSORY_OPTIONS: { value: EyeAccessory; label: string }[] = [
  { value: 'none', label: '없음' },
  { value: 'glasses', label: '안경' },
  { value: 'sunglasses', label: '선글라스' },
  { value: 'monocle', label: '외눈안경' },
  { value: 'sparkling_eyes', label: '반짝이 눈' },
];

export const HEAD_ACCESSORY_OPTIONS: { value: HeadAccessory; label: string }[] = [
  { value: 'none', label: '없음' },
  { value: 'headset', label: '헤드셋' },
  { value: 'cap', label: '모자' },
  { value: 'crown', label: '왕관' },
  { value: 'bunny', label: '토끼귀' },
  { value: 'halo', label: '천사링' },
  { value: 'devil', label: '악마뿔' },
];

export const NECK_ACCESSORY_OPTIONS: { value: NeckAccessory; label: string }[] = [
  { value: 'none', label: '없음' },
  { value: 'necklace', label: '목걸이' },
  { value: 'diamond_necklace', label: '다이아 목걸이' },
  { value: 'gold_necklace', label: '금목걸이' },
];

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function randomAppearance(): Appearance {
  const ownedHair = getOwnedValues('hair', []) as HairStyle[];
  const ownedEye = getOwnedValues('eye', []) as EyeAccessory[];
  const ownedHead = getOwnedValues('head', []) as HeadAccessory[];
  const ownedNeck = getOwnedValues('neck', []) as NeckAccessory[];
  const ownedShoe = getOwnedValues('shoe', []);

  return {
    skin: pick(SKIN_SWATCHES),
    hairStyle: ownedHair.length > 0 ? pick(ownedHair) : 'short',
    hairColor: pick(HAIR_SWATCHES),
    top: pick(TOP_SWATCHES),
    bottom: pick(BOTTOM_SWATCHES),
    eyeAccessory: ownedEye.length > 0 ? pick(ownedEye) : 'none',
    headAccessory: ownedHead.length > 0 ? pick(ownedHead) : 'none',
    neckAccessory: ownedNeck.length > 0 ? pick(ownedNeck) : 'none',
    shoeColor: ownedShoe.length > 0 ? pick(ownedShoe) : '#2a2433',
  };
}
