// 직급 권한 유틸: admin(3) > lead(2) > member(1)
import type { MemberRole } from './types';

export const ROLE_LEVEL: Record<MemberRole, number> = {
  admin: 3,
  lead: 2,
  member: 1,
};

export const ROLE_LABEL: Record<MemberRole, string> = {
  admin: '관리자',
  lead: '팀장',
  member: '팀원',
};

export const ROLE_DESC: Record<MemberRole, string> = {
  admin: '모든 팀원에게 업무 지시 가능',
  lead: '팀원에게 업무 지시 가능',
  member: '배정된 업무 체크리스트 조회만 가능',
};

export function getRoleLevel(role: string): number {
  return ROLE_LEVEL[role as MemberRole] ?? 0;
}

export function canAssign(authorRole: string, targetRole: string): boolean {
  return getRoleLevel(authorRole) > getRoleLevel(targetRole);
}

export function canInstruct(role: string): boolean {
  return getRoleLevel(role) >= 2;
}
