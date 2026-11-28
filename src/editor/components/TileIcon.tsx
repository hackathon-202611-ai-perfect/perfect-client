// 팔레트 버튼 안의 작은 타일 아이콘 (drawTile 로 그린 캔버스, 회전 가능한 타일은 방향 반영)
import { useEffect, useRef } from 'react';
import type { Rotation, TileKind } from '@office/shared';
import { PALETTE_ICON_PX } from '../constants';
import { drawTile } from '../drawTiles';

interface Props {
  kind: TileKind;
  size?: number;
  rotation?: Rotation;
}

export default function TileIcon({ kind, size = PALETTE_ICON_PX, rotation = 0 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    drawTile(ctx, kind, 0, 0, size, rotation);
  }, [kind, size, rotation]);
  return <canvas ref={ref} width={size} height={size} className="pixelated tile-icon" aria-hidden />;
}
