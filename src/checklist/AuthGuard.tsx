// 전역 인증 가드: 미로그인 시 모든 경로에서 로그인 화면만 표시
import type { ReactNode } from 'react';
import { MemberLoginPage } from './MemberLoginPage';
import { useMemberAuth } from './AuthContext';

export function AuthGuard({ children }: { children: ReactNode }) {
  const { member, loading } = useMemberAuth();
  if (loading) return null;
  if (!member) return <MemberLoginPage />;
  return <>{children}</>;
}
