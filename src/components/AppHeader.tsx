// 홈/입장 화면 공통 상단 바 (로고 + 오른쪽 슬롯)
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export default function AppHeader({ right }: { right?: ReactNode }) {
  return (
    <header className="app-header">
      <Link to="/" className="logo">
        <span className="logo-mark" aria-hidden>◆</span>
        <span>AI 메타버스 오피스</span>
      </Link>
      <div className="app-header-right">{right}</div>
    </header>
  );
}
