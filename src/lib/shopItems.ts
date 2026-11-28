// 상점 아이템 목록 및 소유 목록 관리
import type { Accessory, HairStyle } from '@office/shared';

export type ShopCategory = 'hair' | 'accessory' | 'shoe';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  label: string;
  price: number; // 0 = 무료 기본 아이템
  value: string; // HairStyle | Accessory | shoe hex
}

export const SHOP_ITEMS: ShopItem[] = [
  // ── 기본 무료 ──
  { id: 'hair_short',    category: 'hair',      label: '짧은 머리',  price: 0,   value: 'short' },
  { id: 'hair_long',     category: 'hair',      label: '긴 머리',    price: 0,   value: 'long' },
  { id: 'hair_bob',      category: 'hair',      label: '단발',       price: 0,   value: 'bob' },
  { id: 'hair_bald',     category: 'hair',      label: '민머리',     price: 0,   value: 'bald' },
  { id: 'acc_none',      category: 'accessory', label: '없음',       price: 0,   value: 'none' },
  { id: 'acc_glasses',   category: 'accessory', label: '안경',       price: 0,   value: 'glasses' },
  { id: 'shoe_black',    category: 'shoe',      label: '검정 신발',  price: 0,   value: '#2a2433' },
  { id: 'shoe_brown',    category: 'shoe',      label: '브라운 신발', price: 0,  value: '#5a3e2b' },

  // ── 유료 아이템 ──
  { id: 'hair_spiky',    category: 'hair',      label: '삐죽 머리',  price: 100, value: 'spiky' },
  { id: 'hair_twintail', category: 'hair',      label: '트윈테일',   price: 150, value: 'twintail' },
  { id: 'hair_afro',     category: 'hair',      label: '아프로',     price: 200, value: 'afro' },
  { id: 'hair_mohawk',   category: 'hair',      label: '모히칸',     price: 250, value: 'mohawk' },
  { id: 'acc_headset',   category: 'accessory', label: '헤드셋',     price: 100, value: 'headset' },
  { id: 'acc_cap',       category: 'accessory', label: '모자',       price: 150, value: 'cap' },
  { id: 'acc_bunny',     category: 'accessory', label: '토끼귀',     price: 200, value: 'bunny' },
  { id: 'acc_crown',     category: 'accessory', label: '왕관',       price: 300, value: 'crown' },
  { id: 'acc_halo',      category: 'accessory', label: '후광',       price: 400, value: 'halo' },
  { id: 'acc_devil',     category: 'accessory', label: '악마뿔',     price: 350, value: 'devil' },
  { id: 'shoe_white',    category: 'shoe',      label: '흰 운동화',  price: 100, value: '#ffffff' },
  { id: 'shoe_red',      category: 'shoe',      label: '빨간 신발',  price: 150, value: '#ff4444' },
  { id: 'shoe_blue',     category: 'shoe',      label: '파란 신발',  price: 150, value: '#4f7cff' },
  { id: 'shoe_green',    category: 'shoe',      label: '초록 신발',  price: 150, value: '#3ccf91' },
  { id: 'shoe_gold',     category: 'shoe',      label: '골드 신발',  price: 300, value: '#ffcf4a' },
];

const FREE_IDS = SHOP_ITEMS.filter((i) => i.price === 0).map((i) => i.id);
const OWNED_KEY = 'office.ownedItems';

export function getOwnedIds(): string[] {
  try {
    const raw = localStorage.getItem(OWNED_KEY);
    if (raw) {
      const parsed: string[] = JSON.parse(raw);
      // 항상 무료 아이템 포함
      return Array.from(new Set([...FREE_IDS, ...parsed]));
    }
  } catch {}
  return [...FREE_IDS];
}

export function addOwnedId(id: string): void {
  const owned = getOwnedIds();
  if (!owned.includes(id)) {
    localStorage.setItem(OWNED_KEY, JSON.stringify([...owned, id]));
  }
}

export function isOwned(id: string): boolean {
  return getOwnedIds().includes(id);
}

export function getOwnedValues(category: ShopCategory): string[] {
  const owned = getOwnedIds();
  return SHOP_ITEMS
    .filter((i) => i.category === category && owned.includes(i.id))
    .map((i) => i.value);
}

export const getItemByValue = (category: ShopCategory, value: string): ShopItem | undefined =>
  SHOP_ITEMS.find((i) => i.category === category && i.value === value);
