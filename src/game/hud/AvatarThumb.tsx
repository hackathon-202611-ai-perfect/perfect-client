// 접속자 목록용 작은 아바타 썸네일 (drawAvatarFrame 으로 캔버스에 정면 프레임을 그림).
import { useEffect, useRef } from 'react';
import type { Appearance } from '@office/shared';
import { FRAME_H, FRAME_W, drawAvatarFrame } from '../../avatar/renderAvatar';

export function AvatarThumb({ appearance, size = 28 }: { appearance: Appearance; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, FRAME_W, FRAME_H);
    ctx.imageSmoothingEnabled = false;
    drawAvatarFrame(ctx, appearance, 'down', 0, 0, 0, 1);
  }, [appearance]);
  // 머리~상체가 보이도록 위쪽 정사각형만 보여줌
  return (
    <span className="office-thumb" style={{ width: size, height: size }}>
      <canvas ref={ref} width={FRAME_W} height={FRAME_H} style={{ width: size, height: (size * FRAME_H) / FRAME_W }} />
    </span>
  );
}
