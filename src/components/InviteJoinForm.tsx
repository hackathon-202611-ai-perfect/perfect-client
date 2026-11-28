// 초대 링크(또는 맵 ID)를 붙여넣어 입장 화면으로 이동하는 입력 폼
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

/** ".../join/abc", ".../office/abc", ".../editor/abc" 또는 "abc" → "abc" */
export function parseMapId(text: string): string | null {
  const t = text.trim();
  if (!t) return null;
  const m = /\/(?:join|office|editor)\/([^/?#\s]+)/.exec(t);
  if (m) {
    try {
      const id = decodeURIComponent(m[1]);
      return /^[\w-]+$/.test(id) ? id : null;
    } catch {
      return null; // 잘못된 퍼센트 인코딩 (예: %E0)
    }
  }
  return /^[\w-]+$/.test(t) ? t : null;
}

export default function InviteJoinForm() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const id = parseMapId(value);
    if (!id) { setError('올바른 초대 링크가 아니에요'); return; }
    navigate(`/office/${id}`);
  };
  return (
    <form className="invite-form" onSubmit={submit}>
      <input
        className="input"
        value={value}
        placeholder="초대 링크 붙여넣기 (예: …/join/abc123)"
        aria-label="초대 링크"
        onChange={(e) => { setValue(e.target.value); setError(null); }}
      />
      <button className="btn" type="submit">링크로 입장</button>
      {error && <p className="form-error">{error}</p>}
    </form>
  );
}
