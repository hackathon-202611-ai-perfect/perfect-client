// 전체공지 배너: 소켓 'announcement' 이벤트를 받아 화면 상단에 5초간 표시합니다.
import { useEffect, useRef, useState } from 'react';

export interface AnnouncementPayload {
  authorName: string;
  authorRole: string;
  message: string;
  createdAt: string;
}

interface BannerItem extends AnnouncementPayload {
  id: number;
}

interface Props {
  pending: AnnouncementPayload | null;
}

let _id = 0;

export function AnnouncementBanner({ pending }: Props) {
  const [items, setItems] = useState<BannerItem[]>([]);
  const seenRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!pending) return;
    const key = `${pending.createdAt}:${pending.message}`;
    if (seenRef.current.has(key)) return;
    seenRef.current.add(key);
    const item: BannerItem = { ...pending, id: ++_id };
    setItems((prev) => [...prev, item]);
    const t = setTimeout(() => setItems((prev) => prev.filter((i) => i.id !== item.id)), 5000);
    return () => clearTimeout(t);
  }, [pending]);

  if (items.length === 0) return null;

  return (
    <div style={{
      position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)',
      zIndex: 50, display: 'flex', flexDirection: 'column', gap: 6,
      pointerEvents: 'none', width: 'min(480px, calc(100vw - 32px))',
    }}>
      {items.map((item) => (
        <div key={item.id} style={{
          background: 'rgba(20,20,30,0.92)', color: '#fff',
          borderRadius: 10, padding: '10px 16px',
          borderLeft: '4px solid #f59e0b',
          boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
          animation: 'announcement-slide-in 0.25s ease',
        }}>
          <div style={{ fontSize: 11, color: '#f59e0b', fontWeight: 700, marginBottom: 3 }}>
            📢 전체공지 · {item.authorName}
          </div>
          <div style={{ fontSize: 14, lineHeight: 1.5 }}>{item.message}</div>
        </div>
      ))}
      <style>{`
        @keyframes announcement-slide-in {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
