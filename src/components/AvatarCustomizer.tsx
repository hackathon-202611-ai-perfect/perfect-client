// 아바타 외형 편집 폼: 피부/머리 스타일/머리색/상의/하의/액세서리
import type { Appearance } from '@office/shared';
import {
  ACCESSORY_OPTIONS, BOTTOM_SWATCHES, HAIR_STYLE_OPTIONS, HAIR_SWATCHES, SKIN_SWATCHES, TOP_SWATCHES,
} from '../avatar/presets';
import AvatarPreview from './AvatarPreview';
import OptionPicker from './OptionPicker';
import SwatchPicker from './SwatchPicker';

/** 옵션 버튼 안 얼굴 썸네일 높이(논리 픽셀) */
const THUMB_CROP = 28;

interface Props {
  value: Appearance;
  onChange: (a: Appearance) => void;
}

export default function AvatarCustomizer({ value, onChange }: Props) {
  const set = <K extends keyof Appearance>(k: K, v: Appearance[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="customizer">
      <SwatchPicker label="피부" value={value.skin} swatches={SKIN_SWATCHES} onChange={(c) => set('skin', c)} />
      <OptionPicker
        label="머리 스타일"
        value={value.hairStyle}
        options={HAIR_STYLE_OPTIONS}
        onChange={(v) => set('hairStyle', v)}
        renderIcon={(v) => <AvatarPreview appearance={{ ...value, hairStyle: v }} scale={2} cropHeight={THUMB_CROP} />}
      />
      <SwatchPicker label="머리 색" value={value.hairColor} swatches={HAIR_SWATCHES} onChange={(c) => set('hairColor', c)} />
      <SwatchPicker label="상의" value={value.top} swatches={TOP_SWATCHES} onChange={(c) => set('top', c)} />
      <SwatchPicker label="하의" value={value.bottom} swatches={BOTTOM_SWATCHES} onChange={(c) => set('bottom', c)} />
      <OptionPicker
        label="액세서리"
        value={value.accessory}
        options={ACCESSORY_OPTIONS}
        onChange={(v) => set('accessory', v)}
        renderIcon={(v) => <AvatarPreview appearance={{ ...value, accessory: v }} scale={2} cropHeight={THUMB_CROP} />}
      />
    </div>
  );
}
