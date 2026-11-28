// localStorage 기반 사용자 세션 훅
import { useState } from 'react';
import type { UserSession } from './types';

const SESSION_KEY = 'office.userSession';

export function loadSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch { /* 저장 불가 환경 무시 */ }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch { /* 무시 */ }
}

export function useUserSession() {
  const [session, setSession] = useState<UserSession | null>(() => loadSession());

  const enter = (s: UserSession) => {
    saveSession(s);
    setSession(s);
  };

  const leave = () => {
    clearSession();
    setSession(null);
  };

  return { session, enter, leave };
}
