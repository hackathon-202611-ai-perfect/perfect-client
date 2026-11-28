// 접속 중 / 오류 / 맵 삭제 화면 (게임 캔버스 위를 덮음). 오류 시 재시도·홈 버튼, 삭제 시 홈 버튼만.
import { Link } from 'react-router-dom';
import type { SessionPhase } from '../useOfficeSession';

interface Props {
  phase: SessionPhase;
  error: string | null;
  onRetry: () => void;
}

export function SessionOverlay({ phase, error, onRetry }: Props) {
  if (phase === 'ready') return null;
  return (
    <div className="office-overlay">
      {phase === 'connecting' ? (
        <div className="office-overlay__card">
          <div className="office-spinner" />
          <p>오피스에 접속하는 중…</p>
        </div>
      ) : phase === 'deleted' ? (
        <div className="office-overlay__card" role="alert">
          <h2>이 오피스가 삭제되었어요</h2>
          <p className="office-overlay__muted">오피스 맵이 삭제되어 더 이상 머무를 수 없어요. 홈에서 다른 오피스를 골라 주세요.</p>
          <div className="office-overlay__actions">
            <Link className="office-btn office-btn--primary" to="/">홈으로</Link>
          </div>
        </div>
      ) : (
        <div className="office-overlay__card">
          <h2>접속하지 못했어요</h2>
          <p className="office-overlay__error">{error ?? '알 수 없는 오류'}</p>
          <div className="office-overlay__actions">
            <button type="button" className="office-btn office-btn--primary" onClick={onRetry}>다시 시도</button>
            <Link className="office-btn" to="/">홈으로</Link>
          </div>
        </div>
      )}
    </div>
  );
}
