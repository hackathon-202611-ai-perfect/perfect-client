// 다른 플레이어의 공유 화면을 확대해서 보는 오버레이.
import { useEffect, useState } from 'react';
import type { PlayerState } from '@office/shared';

interface Props {
  player: PlayerState | null;
  onClose: () => void;
}

export function ScreenViewer({ player, onClose }: Props) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (player?.screenFrame) {
      setSrc(`data:image/jpeg;base64,${player.screenFrame}`);
    } else {
      setSrc(null);
    }
  }, [player?.screenFrame]);

  if (!player || !src) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.75)',
        cursor: 'pointer',
      }}
      onClick={onClose}
    >
      <div
        style={{
          position: 'relative',
          width: '95vw',
          maxWidth: 1600,
          background: '#1a1a2e',
          borderRadius: 12,
          padding: 10,
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 8,
          padding: '0 4px',
        }}>
          <span style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>
            {player.nickname}의 화면
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 'none',
              color: '#fff',
              fontSize: 18,
              cursor: 'pointer',
              borderRadius: 6,
              width: 32,
              height: 32,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>
        <img
          src={src}
          alt={`${player.nickname}의 화면`}
          style={{
            display: 'block',
            width: '100%',
            height: 'auto',
            borderRadius: 8,
          }}
        />
      </div>
    </div>
  );
}
