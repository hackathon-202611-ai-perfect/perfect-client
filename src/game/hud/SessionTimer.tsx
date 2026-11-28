// 접속 시간 타이머: 마운트 시점부터 경과 시간을 HH:MM:SS 형식으로 표시
import { useEffect, useState } from 'react';

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function SessionTimer() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="office-timer office-panel">
      <span className="office-timer__icon">⏱</span>
      <span className="office-timer__time">{formatTime(seconds)}</span>
    </div>
  );
}
