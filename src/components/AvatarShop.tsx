// 아바타 상점: 5개 카테고리(머리/눈/머리장식/목/신발) 아이템 구매 (서버 DB 기반)
import { useState } from 'react';
import type { Appearance } from '@office/shared';
import { SHOP_ITEMS, type ShopCategory, buyItem, isOwned } from '../lib/shopItems';
import AvatarPreview from './AvatarPreview';

interface Props {
  appearance: Appearance;
  coins: number;
  ownedIds: string[];
  onCoinsChange: (coins: number) => void;
  onOwnershipChange: (ids: string[]) => void;
}

const CATEGORY_LABELS: Record<ShopCategory, string> = {
  hair: '머리',
  eye: '눈',
  head: '머리 장식',
  neck: '목',
  shoe: '신발',
};

export default function AvatarShop({ appearance, coins, ownedIds, onCoinsChange, onOwnershipChange }: Props) {
  const [category, setCategory] = useState<ShopCategory>('hair');
  const [buyMsg, setBuyMsg] = useState<string | null>(null);

  const items = SHOP_ITEMS.filter((i) => i.category === category);

  const handleBuy = async (id: string, price: number, label: string) => {
    if (isOwned(id, ownedIds)) return;
    try {
      const { coins: newCoins, already } = await buyItem(id, price);
      if (already) return;
      onCoinsChange(newCoins);
      onOwnershipChange([...ownedIds, id]);
      setBuyMsg(`${label} 구매 완료!`);
      setTimeout(() => setBuyMsg(null), 2000);
    } catch {
      setBuyMsg(`코인이 부족해요 (필요: ${price})`);
      setTimeout(() => setBuyMsg(null), 2000);
    }
  };

  const previewFor = (item: { category: ShopCategory; value: string }): Appearance => {
    if (item.category === 'hair') return { ...appearance, hairStyle: item.value as Appearance['hairStyle'] };
    if (item.category === 'eye') return { ...appearance, eyeAccessory: item.value as Appearance['eyeAccessory'] };
    if (item.category === 'head') return { ...appearance, headAccessory: item.value as Appearance['headAccessory'] };
    if (item.category === 'neck') return { ...appearance, neckAccessory: item.value as Appearance['neckAccessory'] };
    return { ...appearance, shoeColor: item.value };
  };

  return (
    <div className="shop">
      <div className="shop-header">
        <span className="shop-coins">💰 {coins} 코인</span>
        {buyMsg && <span className="shop-msg">{buyMsg}</span>}
      </div>

      <div className="shop-tabs">
        {(Object.keys(CATEGORY_LABELS) as ShopCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`shop-tab${category === cat ? ' active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="shop-grid">
        {items.map((item) => {
          const owned = isOwned(item.id, ownedIds);
          const preview = previewFor(item);
          return (
            <div key={item.id} className={`shop-item${owned ? ' owned' : ''}`}>
              <div className="shop-item-preview">
                {item.category === 'shoe' ? (
                  <div className="shoe-swatch" style={{ background: item.value }} />
                ) : (
                  <AvatarPreview appearance={preview} scale={2} cropHeight={36} />
                )}
              </div>
              <span className="shop-item-label">{item.label}</span>
              {owned ? (
                <span className="shop-item-owned">보유 중</span>
              ) : (
                <button
                  type="button"
                  className="shop-item-buy"
                  onClick={() => handleBuy(item.id, item.price, item.label)}
                  disabled={coins < item.price}
                >
                  {item.price === 0 ? '무료' : `${item.price}코인`}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
