// 커스터마이징 화면용 프리셋 색·옵션 라벨과 랜덤 외형 생성.
import type { Accessory, Appearance, HairStyle } from '@office/shared';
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

export const ACCESSORY_OPTIONS: { value: Accessory; label: string }[] = [
  { value: 'none', label: '없음' },
  { value: 'glasses', label: '안경' },
  { value: 'headset', label: '헤드셋' },
  { value: 'cap', label: '모자' },
  { value: 'crown', label: '왕관' },
  { value: 'bunny', label: '토끼귀' },
  { value: 'halo', label: '후광' },
  { value: 'devil', label: '악마뿔' },
];

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function randomAppearance(): Appearance {
  // 소유한 아이템 안에서만 랜덤 선택
  const ownedHair = getOwnedValues('hair', []) as HairStyle[];
  const ownedAcc = getOwnedValues('accessory', []) as Accessory[];
  const ownedShoe = getOwnedValues('shoe', []);

  return {
    skin: pick(SKIN_SWATCHES),
    hairStyle: ownedHair.length > 0 ? pick(ownedHair) : 'short',
    hairColor: pick(HAIR_SWATCHES),
    top: pick(TOP_SWATCHES),
    bottom: pick(BOTTOM_SWATCHES),
    accessory: ownedAcc.length > 0 ? pick(ownedAcc) : 'none',
    shoeColor: ownedShoe.length > 0 ? pick(ownedShoe) : '#2a2433',
  };
}
