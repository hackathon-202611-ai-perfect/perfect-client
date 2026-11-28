// 내 정보 모달: 프로필 조회 + 비밀번호 변경
import { useState } from 'react';
import type { MemberUser } from '../lib/api';
import { useMemberAuth } from '../checklist/AuthContext';

const TEAM_LABEL: Record<string, string> = { dev: '개발팀', plan: '기획팀', design: '디자인팀' };
const ROLE_LABEL: Record<string, string> = { admin: '관리자', lead: '팀장', member: '팀원' };
const ROLE_COLOR: Record<string, string> = { admin: '#a78bfa', lead: '#6c8cff', member: '#3ccf91' };

interface Props {
  member: MemberUser;
  onClose: () => void;
}

function EyeIcon({ show }: { show: boolean }) {
  return show ? (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  ) : (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  );
}

function PwInput({ value, onChange, placeholder, autoComplete }: {
  value: string; onChange: (v: string) => void; placeholder: string; autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      <input
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={inputStyle}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setShow((v) => !v)}
        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7399', display: 'flex', alignItems: 'center', padding: 2 }}
      >
        <EyeIcon show={show} />
      </button>
    </div>
  );
}

interface PwStrength { hasLength: boolean; hasUpper: boolean; hasNumber: boolean; hasSpecial: boolean; }
function checkStrength(pw: string): PwStrength {
  return { hasLength: pw.length >= 8, hasUpper: /[A-Z]/.test(pw), hasNumber: /[0-9]/.test(pw), hasSpecial: /[^A-Za-z0-9]/.test(pw) };
}
function score(s: PwStrength) { return [s.hasLength, s.hasUpper, s.hasNumber, s.hasSpecial].filter(Boolean).length; }

export function MyInfoModal({ member, onClose }: Props) {
  const { changePassword, logout } = useMemberAuth();
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPwConfirm, setNewPwConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const strength = checkStrength(newPw);
  const pwOk = score(strength) === 4;
  const pwMatch = newPw.length > 0 && newPw === newPwConfirm;
  const canSubmit = !!curPw && pwOk && pwMatch;

  const handleChange = async () => {
    if (!canSubmit) return;
    setError(''); setSubmitting(true);
    try {
      await changePassword(curPw, newPw, newPwConfirm);
      setToast('비밀번호가 안전하게 변경되었습니다. 다시 로그인해 주세요.');
      setTimeout(() => { logout(); }, 2600);
    } catch (e) {
      setError(e instanceof Error ? e.message : '비밀번호 변경에 실패했습니다');
    } finally {
      setSubmitting(false);
    }
  };

  const roleColor = ROLE_COLOR[member.role] ?? '#6c8cff';

  return (
    <div style={overlayStyle} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={modalStyle}>
        {/* 헤더 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#e2e8f0' }}>내 정보</h2>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7399', fontSize: 20, lineHeight: 1, padding: '2px 6px', borderRadius: 6 }}
          >
            ×
          </button>
        </div>

        {/* 프로필 섹션 */}
        <div style={{ marginBottom: 28 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 14,
            padding: '14px 16px', borderRadius: 12,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            marginBottom: 12,
          }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12, flexShrink: 0,
              background: `linear-gradient(135deg, ${roleColor}33, ${roleColor}66)`,
              border: `1.5px solid ${roleColor}66`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
            }}>
              {member.role === 'admin' ? '👑' : member.role === 'lead' ? '🎯' : '💼'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#e2e8f0', marginBottom: 5 }}>
                {member.username}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Badge label={TEAM_LABEL[member.team_id] ?? member.team_id} color="#6c8cff" />
                <Badge label={ROLE_LABEL[member.role] ?? member.role} color={roleColor} />
              </div>
            </div>
          </div>
        </div>

        {/* 구분선 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
          <span style={{ fontSize: 11, color: '#4a5080', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase' }}>보안</span>
          <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
        </div>

        {/* 비밀번호 변경 섹션 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <label style={fieldStyle}>
            <span style={labelStyle}>현재 비밀번호</span>
            <PwInput value={curPw} onChange={(v) => { setCurPw(v); setError(''); }} placeholder="현재 비밀번호" autoComplete="current-password" />
          </label>

          <label style={fieldStyle}>
            <span style={labelStyle}>새 비밀번호</span>
            <PwInput value={newPw} onChange={(v) => { setNewPw(v); setError(''); }} placeholder="8자 이상, 대문자·숫자·특수문자 포함" autoComplete="new-password" />
            {newPw.length > 0 && (
              <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 3 }}>
                {[{ ok: strength.hasLength, text: '8자 이상' }, { ok: strength.hasUpper, text: '대문자 포함' }, { ok: strength.hasNumber, text: '숫자 포함' }, { ok: strength.hasSpecial, text: '특수문자 포함' }].map(({ ok, text }) => (
                  <div key={text} style={{ display: 'flex', gap: 5, fontSize: 11, alignItems: 'center' }}>
                    <span style={{ color: ok ? '#3ccf91' : '#4a5080' }}>{ok ? '✓' : '○'}</span>
                    <span style={{ color: ok ? '#3ccf91' : '#6b7399' }}>{text}</span>
                  </div>
                ))}
              </div>
            )}
          </label>

          <label style={fieldStyle}>
            <span style={labelStyle}>새 비밀번호 확인</span>
            <PwInput value={newPwConfirm} onChange={(v) => { setNewPwConfirm(v); setError(''); }} placeholder="새 비밀번호 재입력" autoComplete="new-password" />
            {newPwConfirm.length > 0 && (
              <span style={{ fontSize: 11, color: pwMatch ? '#3ccf91' : '#ff5c7a', marginTop: 2 }}>
                {pwMatch ? '✓ 비밀번호가 일치합니다' : '✗ 비밀번호가 일치하지 않습니다'}
              </span>
            )}
          </label>

          {error && (
            <p style={{ fontSize: 12, color: '#ff5c7a', margin: 0, padding: '8px 12px', borderRadius: 8, background: 'rgba(255,92,122,0.1)', border: '1px solid rgba(255,92,122,0.2)' }}>
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={submitting || !canSubmit}
            onClick={() => void handleChange()}
            style={{
              padding: '11px 0', borderRadius: 10, border: 'none', fontSize: 14, fontWeight: 700,
              background: canSubmit && !submitting ? 'linear-gradient(135deg,#6c8cff,#a78bfa)' : 'rgba(108,140,255,0.2)',
              color: canSubmit && !submitting ? '#fff' : 'rgba(255,255,255,0.35)',
              cursor: canSubmit && !submitting ? 'pointer' : 'not-allowed',
              boxShadow: canSubmit && !submitting ? '0 4px 14px rgba(108,140,255,0.3)' : 'none',
              transition: 'all 0.15s', marginTop: 4,
            }}
          >
            {submitting ? '변경 중…' : '비밀번호 변경'}
          </button>
        </div>

        {/* 성공 토스트 */}
        {toast && (
          <div style={{
            position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(60,207,145,0.15)', border: '1px solid rgba(60,207,145,0.35)',
            color: '#3ccf91', fontSize: 12, fontWeight: 600,
            padding: '10px 18px', borderRadius: 10, whiteSpace: 'nowrap',
            boxShadow: '0 4px 16px rgba(60,207,145,0.15)',
          }}>
            ✓ {toast}
          </div>
        )}
      </div>
    </div>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  const r = parseInt(color.replace('#','').slice(0,2),16);
  const g = parseInt(color.replace('#','').slice(2,4),16);
  const b = parseInt(color.replace('#','').slice(4,6),16);
  return (
    <span style={{
      fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
      background: `rgba(${r},${g},${b},0.14)`, color,
      border: `1px solid rgba(${r},${g},${b},0.3)`,
    }}>{label}</span>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 3000,
  display: 'grid', placeItems: 'center',
  background: 'rgba(0,0,0,0.65)',
  backdropFilter: 'blur(4px)',
  WebkitBackdropFilter: 'blur(4px)',
  padding: 16,
};

const modalStyle: React.CSSProperties = {
  position: 'relative',
  width: '100%', maxWidth: 400,
  background: 'rgba(13,16,40,0.95)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  borderRadius: 18,
  border: '1px solid rgba(255,255,255,0.1)',
  padding: '24px 24px 28px',
  boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
};

const fieldStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 5 };
const labelStyle: React.CSSProperties = { fontSize: 11, fontWeight: 700, color: '#6b7399', textTransform: 'uppercase', letterSpacing: '0.07em' };
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 40px 10px 12px', borderRadius: 9, fontSize: 14,
  background: 'rgba(255,255,255,0.05)', color: '#e2e8f0',
  border: '1px solid rgba(255,255,255,0.1)', outline: 'none', boxSizing: 'border-box',
};
