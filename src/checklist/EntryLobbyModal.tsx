// 오피스 입장 전 닉네임 + 직급 선택 모달
import { useState } from 'react';
import { ROLE_DESC, ROLE_LABEL } from './roleUtils';
import type { MemberRole, UserSession } from './types';

interface Props {
  onEnter: (session: UserSession) => void;
}

const ROLES: { role: MemberRole; icon: string; color: string; border: string }[] = [
  { role: 'admin', icon: '👑', color: '#a78bfa', border: 'rgba(167,139,250,0.5)' },
  { role: 'lead',  icon: '🎯', color: '#6c8cff', border: 'rgba(108,140,255,0.5)' },
  { role: 'member',icon: '💼', color: '#3ccf91', border: 'rgba(60,207,145,0.5)'  },
];

let _uid = 1;
function genId() { return `u${Date.now()}-${_uid++}`; }

export function EntryLobbyModal({ onEnter }: Props) {
  const [name, setName] = useState('');
  const [role, setRole] = useState<MemberRole | null>(null);
  const [err, setErr] = useState('');

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) { setErr('닉네임을 입력해 주세요'); return; }
    if (trimmed.length > 20) { setErr('닉네임은 20자 이하로 입력해 주세요'); return; }
    if (!role) { setErr('직급을 선택해 주세요'); return; }
    setErr('');
    onEnter({ id: genId(), name: trimmed, role });
  };

  return (
    <div style={overlay}>
      <div style={modal} role="dialog" aria-modal="true" aria-label="오피스 입장">
        {/* 헤더 */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>🏢</div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>AI 메타버스 오피스</h1>
          <p style={{ fontSize: 13, color: 'var(--muted,#9aa0bd)', margin: '6px 0 0' }}>
            입장 전 닉네임과 직급을 선택해 주세요
          </p>
        </div>

        {/* 닉네임 */}
        <label className="field" style={{ marginBottom: 20 }}>
          <span className="field-label">닉네임</span>
          <input
            className="input"
            value={name}
            maxLength={20}
            placeholder="표시될 이름을 입력하세요"
            autoFocus
            onChange={(e) => { setName(e.target.value); setErr(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
          />
        </label>

        {/* 직급 선택 */}
        <div style={{ marginBottom: 20 }}>
          <span className="field-label" style={{ display: 'block', marginBottom: 10 }}>직급 선택</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ROLES.map(({ role: r, icon, color, border }) => {
              const selected = role === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => { setRole(r); setErr(''); }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    padding: '14px 16px', borderRadius: 10, cursor: 'pointer',
                    background: selected ? `rgba(${hexToRgb(color)},0.12)` : 'var(--panel-2,#222842)',
                    border: `1.5px solid ${selected ? border : 'var(--line,#2e3555)'}`,
                    transition: 'all 0.15s', textAlign: 'left',
                  }}
                >
                  <span style={{
                    fontSize: 24, width: 40, height: 40, display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                    borderRadius: 10, background: selected ? `rgba(${hexToRgb(color)},0.18)` : 'var(--panel,#181c2e)',
                    flexShrink: 0,
                  }}>
                    {icon}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: selected ? color : 'var(--text,#e2e8f0)' }}>
                        {ROLE_LABEL[r]}
                      </span>
                      <span style={{
                        fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 999,
                        background: `rgba(${hexToRgb(color)},0.15)`, color,
                        border: `1px solid rgba(${hexToRgb(color)},0.3)`,
                      }}>
                        Lv.{r === 'admin' ? 3 : r === 'lead' ? 2 : 1}
                      </span>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--muted,#9aa0bd)', margin: 0 }}>
                      {ROLE_DESC[r]}
                    </p>
                  </div>
                  {selected && (
                    <span style={{ fontSize: 18, color, flexShrink: 0 }}>✓</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 오류 */}
        {err && (
          <p style={{ fontSize: 12, color: 'var(--danger,#ff5c7a)', margin: '0 0 12px', textAlign: 'center' }}>
            {err}
          </p>
        )}

        {/* 입장 버튼 */}
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={submit}
          style={{ width: '100%' }}
        >
          오피스 입장하기 →
        </button>
      </div>
    </div>
  );
}

// hex #rrggbb → "r,g,b" (rgba() 에서 사용)
function hexToRgb(hex: string): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `${r},${g},${b}`;
}

const overlay: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 2000,
  display: 'grid', placeItems: 'center',
  background: 'rgba(11,13,23,0.92)', backdropFilter: 'blur(6px)',
  padding: 16,
};

const modal: React.CSSProperties = {
  width: '100%', maxWidth: 440, maxHeight: '90vh', overflowY: 'auto',
  background: 'var(--panel,#181c2e)', borderRadius: 'var(--radius,12px)',
  border: '1px solid var(--line,#2e3555)', padding: '28px 28px 24px',
  boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
};
