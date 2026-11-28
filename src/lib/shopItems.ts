// 상점 아이템 목록 및 소유 목록 관리 (서버 DB 기반)
import { walletApi } from './walletApi';

export type ShopCategory = 'hair' | 'eye' | 'head' | 'neck' | 'shoe';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  label: string;
  price: number;
  value: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  // 머리 스타일
  { id: 'hair_short',    category: 'hair', label: '짧은 머리',  price: 0,   value: 'short' },
  { id: 'hair_long',     category: 'hair', label: '긴 머리',    price: 0,   value: 'long' },
  { id: 'hair_bob',      category: 'hair', label: '단발',       price: 0,   value: 'bob' },
  { id: 'hair_bald',     category: 'hair', label: '민머리',     price: 0,   value: 'bald' },
  { id: 'hair_spiky',    category: 'hair', label: '삐죽 머리',  price: 100, value: 'spiky' },
  { id: 'hair_twintail', category: 'hair', label: '트윈테일',   price: 150, value: 'twintail' },
  { id: 'hair_afro',     category: 'hair', label: '아프로',     price: 200, value: 'afro' },
  { id: 'hair_mohawk',   category: 'hair', label: '모히칸',     price: 250, value: 'mohawk' },

  // 눈 액세서리
  { id: 'eye_none',           category: 'eye', label: '없음',       price: 0,   value: 'none' },
  { id: 'eye_glasses',        category: 'eye', label: '안경',       price: 0,   value: 'glasses' },
  { id: 'eye_sunglasses',     category: 'eye', label: '선글라스',   price: 150, value: 'sunglasses' },
  { id: 'eye_monocle',        category: 'eye', label: '외눈안경',   price: 200, value: 'monocle' },
  { id: 'eye_sparkling_eyes', category: 'eye', label: '반짝이 눈',  price: 250, value: 'sparkling_eyes' },

  // 머리 액세서리
  { id: 'head_none',    category: 'head', label: '없음',     price: 0,   value: 'none' },
  { id: 'head_headset', category: 'head', label: '헤드셋',   price: 100, value: 'headset' },
  { id: 'head_cap',     category: 'head', label: '모자',     price: 150, value: 'cap' },
  { id: 'head_crown',   category: 'head', label: '왕관',     price: 300, value: 'crown' },
  { id: 'head_bunny',   category: 'head', label: '토끼귀',   price: 200, value: 'bunny' },
  { id: 'head_halo',    category: 'head', label: '천사링',   price: 400, value: 'halo' },
  { id: 'head_devil',   category: 'head', label: '악마뿔',   price: 350, value: 'devil' },

  // 목 액세서리
  { id: 'neck_none',             category: 'neck', label: '없음',         price: 0,   value: 'none' },
  { id: 'neck_necklace',         category: 'neck', label: '목걸이',       price: 150, value: 'necklace' },
  { id: 'neck_diamond_necklace', category: 'neck', label: '다이아 목걸이', price: 400, value: 'diamond_necklace' },
  { id: 'neck_gold_necklace',    category: 'neck', label: '금목걸이',     price: 300, value: 'gold_necklace' },

  // 신발
  { id: 'shoe_black', category: 'shoe', label: '검정 신발',   price: 0,   value: '#2a2433' },
  { id: 'shoe_brown', category: 'shoe', label: '브라운 신발',  price: 0,   value: '#5a3e2b' },
  { id: 'shoe_white', category: 'shoe', label: '흰 운동화',   price: 100, value: '#ffffff' },
  { id: 'shoe_red',   category: 'shoe', label: '빨간 신발',   price: 150, value: '#ff4444' },
  { id: 'shoe_blue',  category: 'shoe', label: '파란 신발',   price: 150, value: '#4f7cff' },
  { id: 'shoe_green', category: 'shoe', label: '초록 신발',   price: 150, value: '#3ccf91' },
  { id: 'shoe_gold',  category: 'shoe', label: '골드 신발',   price: 300, value: '#ffcf4a' },
];

const FREE_IDS = SHOP_ITEMS.filter((i) => i.price === 0).map((i) => i.id);

export function getOwnedIdsFromList(serverOwned: string[]): string[] {
  return Array.from(new Set([...FREE_IDS, ...serverOwned]));
}

export async function buyItem(id: string, price: number): Promise<{ coins: number; already: boolean }> {
  return walletApi.buyItem(id, price);
}

export function isOwned(id: string, ownedIds: string[]): boolean {
  return ownedIds.includes(id) || FREE_IDS.includes(id);
}

export function getOwnedValues(category: ShopCategory, ownedIds: string[]): string[] {
  return SHOP_ITEMS
    .filter((i) => i.category === category && (ownedIds.includes(i.id) || FREE_IDS.includes(i.id)))
    .map((i) => i.value);
}

export const getItemByValue = (category: ShopCategory, value: string): ShopItem | undefined =>
  SHOP_ITEMS.find((i) => i.category === category && i.value === value);
