// 큰 아바타 미리보기 무대: 걷기 애니메이션, 방향 회전 버튼, 자동 회전/걷기 토글, 랜덤 버튼
import { useState } from 'react';
import type { Appearance, Direction } from '@office/shared';
import AvatarPreview from './AvatarPreview';

const PREVIEW_SCALE = 5;
const TURN_ORDER: Direction[] = ['down', 'left', 'up', 'right'];
const DIR_LABEL: Record<Direction, string> = { down: '앞', left: '왼쪽', up: '뒤', right: '오른쪽' };

interface Props {
  appearance: Appearance;
  nickname: string;
  onRandom: () => void;
}

export default function PreviewStage({ appearance, nickname, onRandom }: Props) {
  const [dir, setDir] = useState<Direction>('down');
  const [walking, setWalking] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const turn = (step: 1 | -1) => {
    setAutoRotate(false);
    setDir((d) => TURN_ORDER[(TURN_ORDER.indexOf(d) + step + TURN_ORDER.length) % TURN_ORDER.length]);
  };
  return (
    <div className="stage">
      <div className="stage-floor">
        <div className="stage-name">{nickname.trim() || '닉네임'}</div>
        <AvatarPreview appearance={appearance} scale={PREVIEW_SCALE} dir={dir} animate={walking || autoRotate} autoRotate={autoRotate} shadow />
      </div>
      <div className="stage-controls">
        <button type="button" className="icon-btn lg" onClick={() => turn(-1)} aria-label="왼쪽으로 돌리기">⟲</button>
        <span className="muted stage-dir">{autoRotate ? '자동 회전' : DIR_LABEL[dir]}</span>
        <button type="button" className="icon-btn lg" onClick={() => turn(1)} aria-label="오른쪽으로 돌리기">⟳</button>
      </div>
      <div className="stage-toggles">
        <label className="check"><input type="checkbox" checked={walking} onChange={(e) => setWalking(e.target.checked)} /> 걷기</label>
        <label className="check"><input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} /> 자동 회전</label>
        <button type="button" className="btn btn-sm" onClick={onRandom}>🎲 랜덤</button>
      </div>
    </div>
  );
}
