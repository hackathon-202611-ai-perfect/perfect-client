// 클라이언트 활동 이벤트를 서버(POST /api/events)로 전송하는 헬퍼
import { getMemberToken } from './api';
import type { ClientEventInput, PresenceState } from '@office/shared';

const sent = new Set<string>();
let lastPresence: PresenceState | null = null;
let presenceTimer: ReturnType<typeof setTimeout> | null = null;

function dedupKey(input: ClientEventInput): string | null {
  if (input.type === 'task_viewed' && input.payload?.taskId) return `task_viewed:${input.payload.taskId}`;
  if (input.type === 'check_in') {
    const today = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' })
      .format(new Date()).replace(/\. /g, '-').replace('.', '');
    return `check_in:${today}`;
  }
  return null;
}

export async function logEvent(input: ClientEventInput): Promise<void> {
  const token = getMemberToken();
  if (!token) return;

  const key = dedupKey(input);
  if (key && sent.has(key)) return;

  try {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
    });
    if (key && res.ok) sent.add(key);
    if (!res.ok && res.status === 404) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((import.meta as any).env?.DEV) console.debug('[eventLog] 서버 이벤트 API 없음 (404)', input.type);
    }
  } catch {
    // 네트워크 오류: 조용히 무시
  }
}

export function logCheckIn(): void {
  const key = dedupKey({ type: 'check_in' });
  if (key) {
    try {
      const stored = localStorage.getItem('eventLog.lastCheckIn');
      if (stored === key) return;
    } catch { /* ignore */ }
  }

  void logEvent({ type: 'check_in' }).then(() => {
    if (key) try { localStorage.setItem('eventLog.lastCheckIn', key); } catch { /* ignore */ }
  });
}

export function logTaskViewed(taskId: string): void {
  void logEvent({ type: 'task_viewed', payload: { taskId } });
}

export function logFileDownloaded(taskId: string, fileName: string): void {
  void logEvent({ type: 'file_downloaded', payload: { taskId, fileName } });
}

export function logPresenceChanged(state: PresenceState): void {
  if (state === lastPresence) return;
  if (presenceTimer) clearTimeout(presenceTimer);
  presenceTimer = setTimeout(() => {
    presenceTimer = null;
    if (state === lastPresence) return;
    lastPresence = state;
    void logEvent({ type: 'presence_changed', payload: { state } });
  }, 2000);
}

export function logMeetingJoined(): void {
  void logEvent({ type: 'meeting_joined' });
}

export function logMeetingLeft(): void {
  void logEvent({ type: 'meeting_left' });
}
