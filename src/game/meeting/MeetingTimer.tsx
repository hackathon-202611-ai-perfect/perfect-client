// 회의 경과 시간 — 이 컴포넌트 안에서만 1초마다 갱신하여 상위 리렌더 없음.
import { useState, useEffect } from 'react';

function fmt(sec: number) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export function MeetingTimer() {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSec((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="mc-header__time" aria-label={`경과 시간 ${fmt(sec)}`}>{fmt(sec)}</span>;
}
