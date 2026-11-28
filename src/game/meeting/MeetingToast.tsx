// 회의 화면 내 토스트 알림 — 입퇴장·공유 시작·재연결 이벤트를 3초 표시.
// useRoomContext 를 직접 쓰지 않고 외부에서 메시지 배열을 받는다.
import { memo } from 'react';

export interface ToastItem {
  id: number;
  text: string;
}

interface MeetingToastProps {
  toasts: ToastItem[];
}

export const MeetingToast = memo(function MeetingToast({ toasts }: MeetingToastProps) {
  if (!toasts.length) return null;
  return (
    <div className="mc-toasts" aria-live="polite" role="status">
      {toasts.map((t) => (
        <div key={t.id} className="mc-toast">{t.text}</div>
      ))}
    </div>
  );
});
