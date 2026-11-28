// 여러 선택지 중 하나를 고르는 버튼 그룹. renderIcon 으로 버튼 안에 미리보기를 넣을 수 있다.
import type { ReactNode } from 'react';

interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  renderIcon?: (v: T) => ReactNode;
}

export default function OptionPicker<T extends string>({ label, value, options, onChange, renderIcon }: Props<T>) {
  return (
    <fieldset className="field">
      <legend className="field-label">{label}</legend>
      <div className="options">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`option ${o.value === value ? 'active' : ''}`}
            onClick={() => onChange(o.value)}
            aria-pressed={o.value === value}
          >
            {renderIcon?.(o.value)}
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
