import { DEFAULT_APPEARANCE, type Profile } from '@office/shared';

const KEY = 'office.profile';

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Profile;
    return { nickname: p.nickname ?? '', appearance: { ...DEFAULT_APPEARANCE, ...p.appearance } };
  } catch {
    return null;
  }
}

export function saveProfile(p: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* 저장 불가 환경은 무시 */
  }
}
