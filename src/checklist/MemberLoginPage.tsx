// 업무 계정 로그인/회원가입 풀스크린 페이지.
// 미로그인 상태일 때 OfficePage 대신 렌더링된다. 닫기 버튼 없음.
import { useState } from 'react';
import { useMemberAuth } from './AuthContext';

type Tab = 'login' | 'signup';

const TEAM_OPTIONS = [
  { id: 'dev',    label: '개발팀',   icon: '💻', color: '#6c8cff' },
  { id: 'plan',   label: '기획팀',   icon: '📋', color: '#a78bfa' },
  { id: 'design', label: '디자인팀', icon: '🎨', color: '#3ccf91' },
];

const ROLE_OPTIONS = [
  { id: 'admin',  label: '관리자', desc: '팀 전체 관리 권한', icon: '👑', color: '#a78bfa' },
  { id: 'lead',   label: '팀장',   desc: '팀 내 업무 조율',   icon: '🎯', color: '#6c8cff' },
  { id: 'member', label: '팀원',   desc: '업무 수행 담당',   icon: '💼', color: '#3ccf91' },
];

interface PwStrength {
  hasLength: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

function checkPwStrength(pw: string): PwStrength {
  return {
    hasLength: pw.length >= 8,
    hasUpper: /[A-Z]/.test(pw),
    hasNumber: /[0-9]/.test(pw),
    hasSpecial: /[^A-Za-z0-9]/.test(pw),
  };
}

function pwStrengthScore(s: PwStrength): number {
  return [s.hasLength, s.hasUpper, s.hasNumber, s.hasSpecial].filter(Boolean).length;
}

const STRENGTH_COLORS = ['#ff5c7a', '#ff9f43', '#ffd32a', '#3ccf91'];
const STRENGTH_LABELS = ['취약', '보통', '양호', '강함'];

function EyeIcon({ show }: { show: boolean }) {
  return show ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  );
}

function PasswordInput({
  value, onChange, placeholder, autoComplete,
}: {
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
        style={{ ...inputStyle, paddingRight: 40 }}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        style={{
          position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--muted,#9aa0bd)', display: 'flex', alignItems: 'center', padding: 2,
        }}
        tabIndex={-1}
      >
        <EyeIcon show={show} />
      </button>
    </div>
  );
}

function StrengthBar({ password }: { password: string }) {
  if (!password) return null;
  const s = checkPwStrength(password);
  const score = pwStrengthScore(s);
  const color = STRENGTH_COLORS[score - 1] ?? '#ff5c7a';

  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} style={{
            flex: 1, height: 3, borderRadius: 2,
            background: i <= score ? color : 'var(--line,#2e3555)',
            transition: 'background 0.2s',
          }} />
        ))}
      </div>
      {score > 0 && (
        <p style={{ fontSize: 11, color, margin: '0 0 6px', fontWeight: 700 }}>
          비밀번호 강도: {STRENGTH_LABELS[score - 1]}
        </p>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {[
          { ok: s.hasLength, text: '8자 이상' },
          { ok: s.hasUpper, text: '대문자 포함' },
          { ok: s.hasNumber, text: '숫자 포함' },
          { ok: s.hasSpecial, text: '특수문자 포함' },
        ].map(({ ok, text }) => (
          <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
            <span style={{ color: ok ? '#3ccf91' : '#4a5080', fontSize: 12 }}>{ok ? '✓' : '○'}</span>
            <span style={{ color: ok ? '#3ccf91' : 'var(--muted,#9aa0bd)' }}>{text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MemberLoginPage() {
  const { login, signup } = useMemberAuth();
  const [tab, setTab] = useState<Tab>('login');
  const [isAnimating, setIsAnimating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // 로그인 폼
  const [loginId, setLoginId] = useState('');
  const [loginPw, setLoginPw] = useState('');

  // 회원가입 폼
  const [signupId, setSignupId] = useState('');
  const [signupPw, setSignupPw] = useState('');
  const [signupPwConfirm, setSignupPwConfirm] = useState('');
  const [signupTeam, setSignupTeam] = useState('');
  const [signupRole, setSignupRole] = useState('');

  const pwStrength = checkPwStrength(signupPw);
  const pwOk = pwStrengthScore(pwStrength) === 4;
  const pwMatch = signupPw.length > 0 && signupPw === signupPwConfirm;
  const signupReady = signupId.trim().length >= 2 && pwOk && pwMatch && !!signupTeam && !!signupRole;

  const switchTab = (t: Tab) => {
    if (t === tab || isAnimating) return;
    setIsAnimating(true);
    setError('');
    setTimeout(() => { setTab(t); setIsAnimating(false); }, 180);
  };

  const handleLogin = async () => {
    if (!loginId.trim() || !loginPw) { setError('아이디와 비밀번호를 입력해 주세요'); return; }
    setError(''); setSubmitting(true);
    try {
      await login(loginId.trim(), loginPw);
    } catch (e) {
      setError(e instanceof Error ? e.message : '로그인에 실패했습니다');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async () => {
    if (!signupReady) return;
    setError(''); setSubmitting(true);
    try {
      await signup({ username: signupId.trim(), password: signupPw, passwordConfirm: signupPwConfirm, team_id: signupTeam, role: signupRole });
    } catch (e) {
      setError(e instanceof Error ? e.message : '회원가입에 실패했습니다');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={overlay}>
      {/* 배경 오브 */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <div style={orb('#6c8cff', '20%', '-10%', 400)} />
        <div style={orb('#a78bfa', '70%', '60%', 300)} />
        <div style={orb('#3ccf91', '80%', '20%', 200)} />
      </div>

      <div style={card}>
        {/* 로고 */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, margin: '0 auto 12px',
            background: 'linear-gradient(135deg,#6c8cff,#a78bfa)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, boxShadow: '0 8px 24px rgba(108,140,255,0.3)',
          }}>🏢</div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: '#e2e8f0', letterSpacing: '-0.3px' }}>
            AI 메타버스 오피스
          </h1>
          <p style={{ fontSize: 12, color: '#6b7399', margin: '6px 0 0' }}>
            업무 계정으로 접속해 주세요
          </p>
        </div>

        {/* 탭 바 */}
        <div style={{ display: 'flex', background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: 4, marginBottom: 24, gap: 4 }}>
          {(['login', 'signup'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => switchTab(t)}
              style={{
                flex: 1, padding: '8px 0', fontSize: 13, fontWeight: 700,
                border: 'none', borderRadius: 7, cursor: 'pointer',
                background: tab === t ? 'rgba(108,140,255,0.2)' : 'transparent',
                color: tab === t ? '#6c8cff' : '#6b7399',
                transition: 'all 0.15s',
                boxShadow: tab === t ? 'inset 0 0 0 1px rgba(108,140,255,0.3)' : 'none',
              }}
            >
              {t === 'login' ? '로그인' : '회원가입'}
            </button>
          ))}
        </div>

        {/* 폼 영역 */}
        <div style={{ opacity: isAnimating ? 0 : 1, transform: isAnimating ? 'translateY(4px)' : 'none', transition: 'all 0.18s' }}>
          {tab === 'login' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <label style={fieldStyle}>
                <span style={labelStyle}>아이디</span>
                <input
                  type="text" autoComplete="username" autoFocus
                  value={loginId}
                  onChange={(e) => { setLoginId(e.target.value); setError(''); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') void handleLogin(); }}
                  placeholder="아이디 입력"
                  style={inputStyle}
                />
              </label>
              <label style={fieldStyle}>
                <span style={labelStyle}>비밀번호</span>
                <PasswordInput
                  value={loginPw} onChange={(v) => { setLoginPw(v); setError(''); }}
                  placeholder="비밀번호 입력" autoComplete="current-password"
                />
              </label>
              {error && <p style={errStyle}>{error}</p>}
              <button
                type="button"
                disabled={submitting || !loginId.trim() || !loginPw}
                onClick={() => void handleLogin()}
                style={btnPrimary(submitting || !loginId.trim() || !loginPw)}
              >
                {submitting ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                    <span style={spinnerStyle} /> 로그인 중…
                  </span>
                ) : '로그인'}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <label style={fieldStyle}>
                <span style={labelStyle}>아이디</span>
                <input
                  type="text" autoComplete="username" autoFocus
                  value={signupId}
                  onChange={(e) => { setSignupId(e.target.value); setError(''); }}
                  placeholder="2자 이상 (로그인·게임 표시명)"
                  style={{ ...inputStyle, borderColor: signupId.length > 0 && signupId.trim().length < 2 ? '#ff5c7a' : undefined }}
                />
                {signupId.length > 0 && signupId.trim().length < 2 && (
                  <span style={{ fontSize: 11, color: '#ff5c7a', marginTop: 2 }}>2자 이상 입력해 주세요</span>
                )}
              </label>

              <label style={fieldStyle}>
                <span style={labelStyle}>비밀번호</span>
                <PasswordInput
                  value={signupPw} onChange={(v) => { setSignupPw(v); setError(''); }}
                  placeholder="8자 이상, 대문자·숫자·특수문자 포함" autoComplete="new-password"
                />
                <StrengthBar password={signupPw} />
              </label>

              <label style={fieldStyle}>
                <span style={labelStyle}>비밀번호 확인</span>
                <div style={{ position: 'relative' }}>
                  <PasswordInput
                    value={signupPwConfirm} onChange={(v) => { setSignupPwConfirm(v); setError(''); }}
                    placeholder="비밀번호 재입력" autoComplete="new-password"
                  />
                </div>
                {signupPwConfirm.length > 0 && (
                  <span style={{ fontSize: 11, color: pwMatch ? '#3ccf91' : '#ff5c7a', marginTop: 2 }}>
                    {pwMatch ? '✓ 비밀번호가 일치합니다' : '✗ 비밀번호가 일치하지 않습니다'}
                  </span>
                )}
              </label>

              {/* 부서 선택 */}
              <div>
                <span style={{ ...labelStyle, display: 'block', marginBottom: 8 }}>부서</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
                  {TEAM_OPTIONS.map(({ id, label, icon, color }) => {
                    const sel = signupTeam === id;
                    return (
                      <button key={id} type="button"
                        onClick={() => { setSignupTeam(id); setError(''); }}
                        style={{
                          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
                          padding: '12px 6px', borderRadius: 10, cursor: 'pointer',
                          background: sel ? hexToRgb(color, 0.12) : 'rgba(255,255,255,0.03)',
                          border: `1.5px solid ${sel ? hexToRgb(color, 0.5) : 'rgba(255,255,255,0.07)'}`,
                          transition: 'all 0.15s', boxShadow: sel ? `0 0 12px ${hexToRgb(color, 0.15)}` : 'none',
                        }}>
                        <span style={{ fontSize: 20 }}>{icon}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: sel ? color : '#6b7399' }}>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 직급 선택 */}
              <div>
                <span style={{ ...labelStyle, display: 'block', marginBottom: 8 }}>직급</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {ROLE_OPTIONS.map(({ id, label, desc, icon, color }) => {
                    const sel = signupRole === id;
                    return (
                      <button key={id} type="button"
                        onClick={() => { setSignupRole(id); setError(''); }}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          padding: '10px 12px', borderRadius: 10, cursor: 'pointer', textAlign: 'left',
                          background: sel ? hexToRgb(color, 0.1) : 'rgba(255,255,255,0.03)',
                          border: `1.5px solid ${sel ? hexToRgb(color, 0.45) : 'rgba(255,255,255,0.07)'}`,
                          transition: 'all 0.15s', boxShadow: sel ? `0 0 10px ${hexToRgb(color, 0.12)}` : 'none',
                        }}>
                        <span style={{ fontSize: 18 }}>{icon}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: sel ? color : '#e2e8f0' }}>{label}</div>
                          <div style={{ fontSize: 10, color: '#6b7399', marginTop: 1 }}>{desc}</div>
                        </div>
                        {sel && <span style={{ color, fontSize: 14 }}>✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && <p style={errStyle}>{error}</p>}
              <button
                type="button"
                disabled={submitting || !signupReady}
                onClick={() => void handleSignup()}
                style={btnPrimary(submitting || !signupReady)}
              >
                {submitting ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                    <span style={spinnerStyle} /> 가입 중…
                  </span>
                ) : '가입하고 오피스 입장'}
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

function hexToRgb(hex: string, alpha?: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0,2),16);
  const g = parseInt(h.slice(2,4),16);
  const b = parseInt(h.slice(4,6),16);
  return alpha !== undefined ? `rgba(${r},${g},${b},${alpha})` : `${r},${g},${b}`;
}

function orb(color: string, left: string, top: string, size: number): React.CSSProperties {
  return {
    position: 'absolute', left, top,
    width: size, height: size, borderRadius: '50%',
    background: color, opacity: 0.07,
    filter: `blur(${size * 0.6}px)`,
    transform: 'translate(-50%,-50%)',
  };
}

const overlay: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 2000,
  display: 'grid', placeItems: 'center',
  background: 'linear-gradient(135deg, #080a14 0%, #0d1028 50%, #080e20 100%)',
  padding: 16, overflowY: 'auto',
};

const card: React.CSSProperties = {
  position: 'relative', zIndex: 1,
  width: '100%', maxWidth: 420,
  background: 'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  borderRadius: 20,
  border: '1px solid rgba(255,255,255,0.09)',
  padding: '32px 28px 28px',
  boxShadow: '0 24px 64px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.08)',
};

const fieldStyle: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: 5,
};

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, color: '#6b7399',
  textTransform: 'uppercase', letterSpacing: '0.07em',
};

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', borderRadius: 9, fontSize: 14,
  background: 'rgba(255,255,255,0.05)', color: '#e2e8f0',
  border: '1px solid rgba(255,255,255,0.1)', outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.15s',
};

const errStyle: React.CSSProperties = {
  fontSize: 12, color: '#ff5c7a', margin: 0, textAlign: 'center',
  padding: '8px 12px', borderRadius: 8, background: 'rgba(255,92,122,0.1)',
  border: '1px solid rgba(255,92,122,0.2)',
};

const btnPrimary = (disabled: boolean): React.CSSProperties => ({
  padding: '12px 0', borderRadius: 10, border: 'none', fontSize: 14, fontWeight: 700,
  background: disabled
    ? 'rgba(108,140,255,0.3)'
    : 'linear-gradient(135deg,#6c8cff,#a78bfa)',
  color: disabled ? 'rgba(255,255,255,0.4)' : '#fff',
  width: '100%', marginTop: 4, cursor: disabled ? 'not-allowed' : 'pointer',
  transition: 'all 0.15s',
  boxShadow: disabled ? 'none' : '0 4px 16px rgba(108,140,255,0.3)',
});

const spinnerStyle: React.CSSProperties = {
  display: 'inline-block', width: 14, height: 14, borderRadius: '50%',
  border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff',
  animation: 'spin 0.6s linear infinite',
};
