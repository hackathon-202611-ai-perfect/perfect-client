// 오피스/홈 상단 메뉴바: 로고·유저 배지, 커스터마이징·내 정보·로그아웃 버튼
import type { ReactNode } from 'react';
import type { MemberUser } from '../lib/api';

const TEAM_LABEL: Record<string, string> = { dev: '개발팀', plan: '기획팀', design: '디자인팀' };
const ROLE_LABEL: Record<string, string> = { admin: '관리자', lead: '팀장', member: '팀원' };
const ROLE_COLOR: Record<string, string> = { admin: '#a78bfa', lead: '#6c8cff', member: '#3ccf91' };

interface Props {
  member: MemberUser;
  onMyInfo: () => void;
  onCustomize: () => void;
  onLogout: () => void;
  rightExtra?: ReactNode;
}

export function TopMenuBar({ member, onMyInfo, onCustomize, onLogout, rightExtra }: Props) {
  const roleColor = ROLE_COLOR[member.role] ?? '#6c8cff';

  return (
    <div style={barStyle}>
      {/* 좌측: 로고 + 유저 배지 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8, flexShrink: 0,
            background: 'linear-gradient(135deg,#6c8cff,#a78bfa)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
          }}>🏢</div>
          <span style={{ fontSize: 13, fontWeight: 800, color: '#e2e8f0', letterSpacing: '-0.2px', flexShrink: 0 }}>
            AI 오피스
          </span>
        </div>

        <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.1)', flexShrink: 0 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
          <span style={{
            fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 999,
            background: `rgba(${hexToRgbRaw(roleColor)},0.14)`,
            color: roleColor, border: `1px solid rgba(${hexToRgbRaw(roleColor)},0.35)`,
            whiteSpace: 'nowrap', flexShrink: 0,
          }}>
            {TEAM_LABEL[member.team_id] ?? member.team_id} · {ROLE_LABEL[member.role] ?? member.role}
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {member.username}
          </span>
        </div>
      </div>

      {/* 우측: 액션 버튼들 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
        <MenuButton onClick={onCustomize} icon="🎨" label="커스터마이징" />
        <MenuButton onClick={onMyInfo} icon="👤" label="내 정보" accent />
        {rightExtra && (
          <>
            <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.1)', margin: '0 2px' }} />
            {rightExtra}
          </>
        )}
        <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.1)', margin: '0 2px' }} />
        <button
          type="button"
          onClick={onLogout}
          style={{
            display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px',
            background: 'transparent', border: '1px solid rgba(255,92,122,0.3)',
            borderRadius: 7, cursor: 'pointer', fontSize: 12, fontWeight: 600,
            color: '#ff7b93', transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,92,122,0.1)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          <span style={{ fontSize: 13 }}>→</span>
          <span>로그아웃</span>
        </button>
      </div>
    </div>
  );
}

function MenuButton({ onClick, icon, label, accent }: { onClick: () => void; icon: string; label: string; accent?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px',
        background: accent ? 'rgba(108,140,255,0.1)' : 'transparent',
        border: `1px solid ${accent ? 'rgba(108,140,255,0.3)' : 'rgba(255,255,255,0.1)'}`,
        borderRadius: 7, cursor: 'pointer', fontSize: 12, fontWeight: 600,
        color: accent ? '#6c8cff' : '#a0a8cc',
        transition: 'all 0.15s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = accent ? 'rgba(108,140,255,0.18)' : 'rgba(255,255,255,0.07)';
        e.currentTarget.style.color = accent ? '#8ba4ff' : '#e2e8f0';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = accent ? 'rgba(108,140,255,0.1)' : 'transparent';
        e.currentTarget.style.color = accent ? '#6c8cff' : '#a0a8cc';
      }}
    >
      <span style={{ fontSize: 13 }}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function hexToRgbRaw(hex: string): string {
  const h = hex.replace('#', '');
  return `${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)}`;
}

const barStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0, left: 0, right: 0,
  zIndex: 1000,
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  height: 52, padding: '0 16px',
  margin: 0,
  width: '100%',
  boxSizing: 'border-box',
  background: 'rgba(8,10,20,0.92)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  borderBottom: '1px solid rgba(255,255,255,0.07)',
  borderRadius: 0,
  gap: 12,
};
