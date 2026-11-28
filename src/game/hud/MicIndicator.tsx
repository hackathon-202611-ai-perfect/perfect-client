// 마이크 상태 아이콘, 입력 레벨 막대, 음소거 버튼
import type { MediaStatus } from '../media/useMeetingMedia';

interface MicIndicatorProps {
  status: MediaStatus;
  level: number; // 0~1
  onToggleMute: () => void;
}

const STATUS_ICON: Partial<Record<MediaStatus, string>> = {
  on: '🎤',
  muted: '🔇',
  requesting: '🎤',
  denied: '⚠',
  'no-device': '⚠',
  'in-use': '⚠',
  unsupported: '⚠',
};

const STATUS_LABEL: Partial<Record<MediaStatus, string>> = {
  requesting: '마이크 켜는 중...',
  denied: '마이크 권한 거부됨',
  'no-device': '마이크 없음',
  'in-use': '마이크 사용 중',
  unsupported: '마이크 미지원',
};

export function MicIndicator({ status, level, onToggleMute }: MicIndicatorProps) {
  if (status === 'idle') return null;

  const icon = STATUS_ICON[status] ?? '🎤';
  const label = STATUS_LABEL[status];
  const canToggle = status === 'on' || status === 'muted';
  const isMuted = status === 'muted';
  const barWidth = status === 'on' ? Math.round(level * 100) : 0;

  return (
    <div className="mic-indicator">
      <div className="mic-indicator__row">
        <span className="mic-indicator__icon" aria-hidden="true">{icon}</span>
        {label && <span className="mic-indicator__label">{label}</span>}
        {!label && (
          <div className="mic-indicator__level" aria-label={`마이크 입력 레벨 ${barWidth}%`}>
            <div className="mic-indicator__bar" style={{ width: `${barWidth}%` }} />
          </div>
        )}
        {canToggle && (
          <button
            className="mic-indicator__mute office-btn office-btn--icon"
            onClick={onToggleMute}
            aria-label="마이크 음소거 토글"
            aria-pressed={isMuted}
            type="button"
          >
            {isMuted ? '🔇' : '🎤'}
          </button>
        )}
      </div>
    </div>
  );
}
