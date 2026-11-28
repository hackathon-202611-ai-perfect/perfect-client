// 화면 우하단 토스트 스택
import type { Toast } from './useToast';

interface Props {
  toasts: Toast[];
  onDismiss: (id: number) => void;
}

export function ToastStack({ toasts, onDismiss }: Props) {
  if (toasts.length === 0) return null;
  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 360,
    }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          style={{
            display: 'flex', alignItems: 'flex-start', gap: 10,
            padding: '12px 14px', borderRadius: 10,
            background: t.kind === 'error' ? 'rgba(255,92,122,0.18)' : 'rgba(60,207,145,0.18)',
            border: `1px solid ${t.kind === 'error' ? 'rgba(255,92,122,0.5)' : 'rgba(60,207,145,0.5)'}`,
            color: t.kind === 'error' ? 'var(--danger,#ff5c7a)' : 'var(--ok,#3ccf91)',
            fontSize: 13, lineHeight: 1.5, backdropFilter: 'blur(6px)',
          }}
        >
          <span style={{ flex: 1 }}>{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            style={{
              background: 'none', border: 'none', color: 'inherit',
              cursor: 'pointer', padding: 0, fontSize: 16, lineHeight: 1, opacity: 0.7,
            }}
            aria-label="닫기"
          >×</button>
        </div>
      ))}
    </div>
  );
}
