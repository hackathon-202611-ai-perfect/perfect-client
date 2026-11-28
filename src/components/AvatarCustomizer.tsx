// 아바타 외형 편집 폼: 소유한 아이템만 선택 가능 (서버 DB 기반, 3슬롯 액세서리)
import type { Appearance, EyeAccessory, HairStyle, HeadAccessory, NeckAccessory } from '@office/shared';
import { BOTTOM_SWATCHES, HAIR_SWATCHES, SKIN_SWATCHES, TOP_SWATCHES } from '../avatar/presets';
import { getItemByValue, getOwnedValues } from '../lib/shopItems';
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
  const ownedEyeValues = getOwnedValues('eye', ownedIds);
  const ownedHeadValues = getOwnedValues('head', ownedIds);
  const ownedNeckValues = getOwnedValues('neck', ownedIds);
  const ownedShoeValues = getOwnedValues('shoe', ownedIds);

  const hairOptions = ownedHairValues.map((v) => ({ value: v as HairStyle, label: getItemByValue('hair', v)?.label ?? v }));
  const eyeOptions = ownedEyeValues.map((v) => ({ value: v as EyeAccessory, label: getItemByValue('eye', v)?.label ?? v }));
  const headOptions = ownedHeadValues.map((v) => ({ value: v as HeadAccessory, label: getItemByValue('head', v)?.label ?? v }));
  const neckOptions = ownedNeckValues.map((v) => ({ value: v as NeckAccessory, label: getItemByValue('neck', v)?.label ?? v }));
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
        label="눈"
        value={value.eyeAccessory}
        options={eyeOptions}
        onChange={(v) => set('eyeAccessory', v)}
        renderIcon={(v) => <AvatarPreview appearance={{ ...value, eyeAccessory: v }} scale={2} cropHeight={THUMB_CROP} />}
      />
      <OptionPicker
        label="머리 장식"
        value={value.headAccessory}
        options={headOptions}
        onChange={(v) => set('headAccessory', v)}
        renderIcon={(v) => <AvatarPreview appearance={{ ...value, headAccessory: v }} scale={2} cropHeight={THUMB_CROP} />}
      />
      <OptionPicker
        label="목걸이"
        value={value.neckAccessory}
        options={neckOptions}
        onChange={(v) => set('neckAccessory', v)}
        renderIcon={(v) => <AvatarPreview appearance={{ ...value, neckAccessory: v }} scale={2} cropHeight={THUMB_CROP} />}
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
