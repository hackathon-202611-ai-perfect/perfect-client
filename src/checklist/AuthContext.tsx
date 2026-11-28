// 업무 계정(members) 전역 인증 컨텍스트
// 앱 전체에서 useMemberAuth() 로 로그인 상태·조작 접근
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getMemberToken, memberApi, MEMBER_TOKEN_KEY, type MemberUser } from '../lib/api';

interface AuthState {
  member: MemberUser | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (username: string, password: string) => Promise<MemberUser>;
  signup: (body: { username: string; password: string; passwordConfirm: string; team_id: string; role: string }) => Promise<MemberUser>;
  changePassword: (currentPassword: string, newPassword: string, newPasswordConfirm: string) => Promise<void>;
  updateProfile: (team_id: string, role: string) => Promise<MemberUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ member: null, loading: true });

  // 앱 시작 / 새로고침 시 저장된 토큰으로 로그인 복원
  useEffect(() => {
    const token = getMemberToken();
    if (!token) { setState({ member: null, loading: false }); return; }
    memberApi.me()
      .then(({ member }) => setState({ member, loading: false }))
      .catch(() => {
        try { localStorage.removeItem(MEMBER_TOKEN_KEY); } catch { /* ignore */ }
        setState({ member: null, loading: false });
      });
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<MemberUser> => {
    const { token, member } = await memberApi.login({ username, password });
    try { localStorage.setItem(MEMBER_TOKEN_KEY, token); } catch { /* ignore */ }
    setState({ member, loading: false });
    return member;
  }, []);

  const signup = useCallback(async (body: { username: string; password: string; passwordConfirm: string; team_id: string; role: string }): Promise<MemberUser> => {
    const { token, member } = await memberApi.signup(body);
    try { localStorage.setItem(MEMBER_TOKEN_KEY, token); } catch { /* ignore */ }
    setState({ member, loading: false });
    return member;
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string, newPasswordConfirm: string): Promise<void> => {
    await memberApi.changePassword({ currentPassword, newPassword, newPasswordConfirm });
  }, []);

  const updateProfile = useCallback(async (team_id: string, role: string): Promise<MemberUser> => {
    const { member, token } = await memberApi.updateProfile({ team_id, role });
    try { localStorage.setItem(MEMBER_TOKEN_KEY, token); } catch { /* ignore */ }
    setState((prev) => ({ ...prev, member }));
    return member;
  }, []);

  const logout = useCallback(() => {
    try { localStorage.removeItem(MEMBER_TOKEN_KEY); } catch { /* ignore */ }
    setState({ member: null, loading: false });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, signup, changePassword, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useMemberAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useMemberAuth는 AuthProvider 안에서 사용해야 합니다');
  return ctx;
}
