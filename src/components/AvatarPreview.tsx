// 아바타 미리보기 캔버스. animate=true 면 requestAnimationFrame 으로 걷기 애니메이션 + (선택) 자동 회전.
import { useEffect, useRef } from 'react';
import type { Appearance, Direction } from '@office/shared';
import { FRAME_H, FRAME_W, FRAMES_PER_DIR, drawAvatarFrame } from '../avatar/renderAvatar';
import { PREVIEW_FRAME_MS, PREVIEW_ROTATE_MS } from '../avatar/constants';

/** 자동 회전 순서 (시계 방향) */
const ROTATE_ORDER: Direction[] = ['down', 'left', 'up', 'right'];

interface Props {
  appearance: Appearance;
  scale?: number;
  dir?: Direction;
  animate?: boolean;
  autoRotate?: boolean;
  /** 발밑 그림자 (렌더러는 그리지 않으므로 미리보기에서만) */
  shadow?: boolean;
  /** 위쪽 일부만 잘라 보여주기 (썸네일 얼굴용), 논리 픽셀 높이 */
  cropHeight?: number;
  className?: string;
}

export default function AvatarPreview({
  appearance, scale = 4, dir = 'down', animate = false, autoRotate = false, shadow = false, cropHeight, className,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const h = cropHeight ?? FRAME_H;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const draw = (d: Direction, frame: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (shadow) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse((FRAME_W / 2) * scale, (FRAME_H - 2) * scale, 9 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      drawAvatarFrame(ctx, appearance, d, frame, 0, 0, scale);
    };
    if (!animate) { draw(dir, 0); return; }

    let raf = 0;
    const start = performance.now();
    const startIdx = Math.max(0, ROTATE_ORDER.indexOf(dir));
    const tick = (now: number) => {
      const t = now - start;
      const frame = Math.floor(t / PREVIEW_FRAME_MS) % FRAMES_PER_DIR;
      const d = autoRotate
        ? ROTATE_ORDER[(startIdx + Math.floor(t / PREVIEW_ROTATE_MS)) % ROTATE_ORDER.length]
        : dir;
      draw(d, frame);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [appearance, scale, dir, animate, autoRotate, shadow]);

  return (
    <canvas
      ref={ref}
      width={FRAME_W * scale}
      height={h * scale}
      className={`pixelated ${className ?? ''}`}
      aria-label="아바타 미리보기"
      role="img"
    />
  );
}
