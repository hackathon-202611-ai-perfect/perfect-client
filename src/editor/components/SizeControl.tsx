// 맵 가로/세로 크기 입력. Enter 또는 포커스 이탈 시 적용(범위는 훅에서 보정)
import { useEffect, useState } from 'react';
import { MAP_MAX_SIZE, MAP_MIN_SIZE } from '@office/shared';

interface Props {
  width: number;
  height: number;
  onResize: (w: number, h: number) => void;
}

export default function SizeControl({ width, height, onResize }: Props) {
  const [w, setW] = useState(String(width));
  const [h, setH] = useState(String(height));
  useEffect(() => { setW(String(width)); setH(String(height)); }, [width, height]);

  /** 빈 값·숫자가 아닌 값은 적용하지 않고 현재 크기를 유지 */
  const parse = (v: string, current: number) => {
    const n = v.trim() === '' ? NaN : Number(v);
    return Number.isFinite(n) ? n : current;
  };
  const apply = () => {
    onResize(parse(w, width), parse(h, height));
    // 보정된 값으로 되돌아오지 않는 경우(같은 크기)를 위해 입력값 동기화
    setW(String(width));
    setH(String(height));
  };
  const field = (value: string, set: (v: string) => void, label: string) => (
    <input
      className="input size-input"
      type="number"
      min={MAP_MIN_SIZE}
      max={MAP_MAX_SIZE}
      value={value}
      aria-label={label}
      onChange={(e) => set(e.target.value)}
      onBlur={apply}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
    />
  );
  return (
    <div className="size-control" title={`${MAP_MIN_SIZE}~${MAP_MAX_SIZE}칸`}>
      {field(w, setW, '가로 칸 수')}
      <span className="muted">×</span>
      {field(h, setH, '세로 칸 수')}
    </div>
  );
}
