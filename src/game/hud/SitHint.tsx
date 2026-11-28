// 책상 구역 접근 시 스페이스바 상호작용 힌트 표시
import type { ZoneKind } from '@office/shared';

interface Props {
  zone: ZoneKind;
  sitting: boolean;
}

export function SitHint({ zone, sitting }: Props) {
  if (zone !== 'desk' && !sitting) return null;
  return (
    <div className="sit-hint">
      <kbd>SPACE</kbd>
      <span>{sitting ? '일어서기' : '앉기'}</span>
    </div>
  );
}
