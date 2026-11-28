// 색 선택: 프리셋 스와치 + 커스텀 color input
interface Props {
  label: string;
  value: string;
  swatches: string[];
  onChange: (hex: string) => void;
}

export default function SwatchPicker({ label, value, swatches, onChange }: Props) {
  const custom = !swatches.some((s) => s.toLowerCase() === value.toLowerCase());
  return (
    <fieldset className="field">
      <legend className="field-label">{label}</legend>
      <div className="swatches">
        {swatches.map((c) => (
          <button
            key={c}
            type="button"
            className={`swatch ${c.toLowerCase() === value.toLowerCase() ? 'active' : ''}`}
            style={{ background: c }}
            onClick={() => onChange(c)}
            aria-label={`${label} ${c}`}
            aria-pressed={c.toLowerCase() === value.toLowerCase()}
          />
        ))}
        <label className={`swatch swatch-custom ${custom ? 'active' : ''}`} title="직접 고르기" style={custom ? { background: value } : undefined}>
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} 직접 고르기`} />
          {!custom && <span aria-hidden>+</span>}
        </label>
      </div>
    </fieldset>
  );
}
