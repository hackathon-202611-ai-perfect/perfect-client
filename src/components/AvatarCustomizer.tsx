// 아바타 외형 편집 폼: 소유한 아이템만 선택 가능 (서버 DB 기반)
import type { Accessory, Appearance, HairStyle } from '@office/shared';
import { BOTTOM_SWATCHES, HAIR_SWATCHES, SKIN_SWATCHES, TOP_SWATCHES } from '../avatar/presets';
import { getOwnedValues } from '../lib/shopItems';
import AvatarPreview from './AvatarPreview';
import OptionPicker from './OptionPicker';
import SwatchPicker from './SwatchPicker';

const THUMB_CROP = 28;

interface Props {
  value: Appearance;
  onChange: (a: Appearance) => void;
  ownedIds: string[];
}

export default function AvatarCustomizer({ value, onChange, ownedIds }: Props) {
  const set = <K extends keyof Appearance>(k: K, v: Appearance[K]) => onChange({ ...value, [k]: v });

  const ownedHairValues = getOwnedValues('hair', ownedIds);
  const ownedAccValues = getOwnedValues('accessory', ownedIds);
  const ownedShoeValues = getOwnedValues('shoe', ownedIds);

  const hairOptions = ownedHairValues.map((v) => ({
    value: v as HairStyle,
    label: v,
  }));

  const accOptions = ownedAccValues.map((v) => ({
    value: v as Accessory,
    label: v,
  }));

  const shoeSwatches = ownedShoeValues;

  return (
    <div className="customizer">
      <SwatchPicker label="피부" value={value.skin} swatches={SKIN_SWATCHES} onChange={(c) => set('skin', c)} />
      <OptionPicker
        label="머리 스타일"
        value={value.hairStyle}
        options={hairOptions}
        onChange={(v) => set('hairStyle', v)}
        renderIcon={(v) => <AvatarPreview appearance={{ ...value, hairStyle: v }} scale={2} cropHeight={THUMB_CROP} />}
      />
      <SwatchPicker label="머리 색" value={value.hairColor} swatches={HAIR_SWATCHES} onChange={(c) => set('hairColor', c)} />
      <SwatchPicker label="상의" value={value.top} swatches={TOP_SWATCHES} onChange={(c) => set('top', c)} />
      <SwatchPicker label="하의" value={value.bottom} swatches={BOTTOM_SWATCHES} onChange={(c) => set('bottom', c)} />
      <OptionPicker
        label="액세서리"
        value={value.accessory}
        options={accOptions}
        onChange={(v) => set('accessory', v)}
        renderIcon={(v) => <AvatarPreview appearance={{ ...value, accessory: v }} scale={2} cropHeight={THUMB_CROP} />}
      />
      {shoeSwatches.length > 0 && (
        <SwatchPicker
          label="신발"
          value={value.shoeColor ?? '#2a2433'}
          swatches={shoeSwatches}
          onChange={(c) => set('shoeColor', c)}
        />
      )}
    </div>
  );
}
