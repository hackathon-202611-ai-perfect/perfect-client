// 중앙 편집 캔버스: 타일 레이어 + 오버레이(호버 미리보기/사각형 미리보기) 2장. 드래그 페인팅, 휠 줌(커서 기준), 스페이스+드래그 팬.
// 호버 미리보기는 현재 브러시 타일을 현재 방향으로 반투명하게 보여준다.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ROTATABLE_TILES } from '@office/shared';
import { useBrush } from '../brushStore';
import { GRID_MIN_ZOOM, HOVER_PREVIEW_ALPHA, ZOOM_MAX, ZOOM_MIN, ZOOM_WHEEL_FACTOR } from '../constants';
import { drawTile } from '../drawTiles';
import type { Snapshot } from '../history';
import { ERASE_TILE, type Cell, type ToolId } from '../tools';
import type { StrokeModifiers } from '../useEditorState';
import { isTypingTarget } from '../useEditorShortcuts';

interface Props {
  doc: Snapshot;
  zoom: number;
  onZoom: (z: number) => void;
  tool: ToolId;
  rectPreview: { a: Cell; b: Cell } | null;
  hover: Cell | null;
  onHover: (c: Cell | null) => void;
  onBegin: (c: Cell, erase: boolean, mods: StrokeModifiers) => void;
  onMove: (c: Cell) => void;
  onEnd: () => void;
}

export default function MapCanvas({ doc, zoom, onZoom, tool, rectPreview, hover, onHover, onBegin, onMove, onEnd }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const pendingScroll = useRef<{ dx: number; dy: number } | null>(null);
  const pan = useRef<{ x: number; y: number; sl: number; st: number } | null>(null);
  const [spaceDown, setSpaceDown] = useState(false);
  const [panning, setPanning] = useState(false);
  const brush = useBrush();
  const W = doc.width * zoom;
  const H = doc.height * zoom;

  // 타일 레이어
  useEffect(() => {
    const ctx = baseRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < doc.height; y++)
      for (let x = 0; x < doc.width; x++) {
        const i = y * doc.width + x;
        drawTile(ctx, doc.tiles[i], x * zoom, y * zoom, zoom, doc.rotations[i]);
      }
    if (zoom >= GRID_MIN_ZOOM) {
      ctx.fillStyle = 'rgba(20, 24, 44, 0.18)';
      for (let x = 1; x < doc.width; x++) ctx.fillRect(x * zoom, 0, 1, H);
      for (let y = 1; y < doc.height; y++) ctx.fillRect(0, y * zoom, W, 1);
    }
  }, [doc, zoom, W, H]);

  // 오버레이 (호버 칸, 사각형 미리보기)
  useEffect(() => {
    const ctx = overlayRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    if (rectPreview) {
      const x0 = Math.min(rectPreview.a.x, rectPreview.b.x), y0 = Math.min(rectPreview.a.y, rectPreview.b.y);
      const w = Math.abs(rectPreview.a.x - rectPreview.b.x) + 1, h = Math.abs(rectPreview.a.y - rectPreview.b.y) + 1;
      ctx.fillStyle = 'rgba(108, 140, 255, 0.35)';
      ctx.fillRect(x0 * zoom, y0 * zoom, w * zoom, h * zoom);
      ctx.strokeStyle = '#6c8cff';
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 * zoom + 1, y0 * zoom + 1, w * zoom - 2, h * zoom - 2);
    } else if (hover && !spaceDown) {
      const hx = hover.x * zoom, hy = hover.y * zoom;
      let outline = '#ffffff';
      if (tool === 'brush' || tool === 'rect' || tool === 'fill' || tool === 'eraser') {
        // 칠해질 모습을 반투명하게 미리 보여줌
        ctx.globalAlpha = HOVER_PREVIEW_ALPHA;
        drawTile(ctx, tool === 'eraser' ? ERASE_TILE : brush.tile, hx, hy, zoom, brush.rotation);
        ctx.globalAlpha = 1;
        if (tool === 'eraser') outline = '#ff5c7a';
      } else if (tool === 'rotate') {
        const rotatable = ROTATABLE_TILES.has(doc.tiles[hover.y * doc.width + hover.x]);
        outline = rotatable ? '#6c8cff' : 'rgba(255, 255, 255, 0.35)';
      }
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.strokeRect(hx + 1, hy + 1, zoom - 2, zoom - 2);
    }
  }, [rectPreview, hover, zoom, W, H, tool, spaceDown, brush, doc]);

  // 휠 줌: 커서 아래 지점이 고정되도록 스크롤 보정 (passive:false 필요해서 직접 등록)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const canvas = baseRef.current!;
      const r = canvas.getBoundingClientRect();
      const factor = e.deltaY < 0 ? ZOOM_WHEEL_FACTOR : 1 / ZOOM_WHEEL_FACTOR;
      const next = Math.round(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom * factor)));
      if (next === zoom) return;
      const mx = (e.clientX - r.left) / zoom, my = (e.clientY - r.top) / zoom;
      pendingScroll.current = { dx: mx * (next - zoom), dy: my * (next - zoom) };
      onZoom(next);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoom, onZoom]);

  useLayoutEffect(() => {
    const el = scrollRef.current, p = pendingScroll.current;
    if (!el || !p) return;
    el.scrollLeft += p.dx;
    el.scrollTop += p.dy;
    pendingScroll.current = null;
  }, [zoom]);

  // 스페이스 누르는 동안 팬 모드
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTypingTarget(e.target)) { e.preventDefault(); setSpaceDown(true); }
    };
    const up = (e: KeyboardEvent) => { if (e.code === 'Space') setSpaceDown(false); };
    // 스페이스를 누른 채 창을 벗어나면 keyup 이 오지 않으므로 포커스를 잃을 때 해제
    const blur = () => { setSpaceDown(false); pan.current = null; setPanning(false); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  const cellOf = (e: React.PointerEvent): Cell => {
    const r = overlayRef.current!.getBoundingClientRect();
    return { x: Math.floor((e.clientX - r.left) / zoom), y: Math.floor((e.clientY - r.top) / zoom) };
  };
  const inside = (c: Cell) => c.x >= 0 && c.y >= 0 && c.x < doc.width && c.y < doc.height;

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const el = scrollRef.current!;
    if (spaceDown || e.button === 1) {
      pan.current = { x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop };
      setPanning(true);
      return;
    }
    const c = cellOf(e);
    if (inside(c) && (e.button === 0 || e.button === 2)) onBegin(c, e.button === 2, { shift: e.shiftKey });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (pan.current) {
      const el = scrollRef.current!;
      el.scrollLeft = pan.current.sl - (e.clientX - pan.current.x);
      el.scrollTop = pan.current.st - (e.clientY - pan.current.y);
      return;
    }
    const c = cellOf(e);
    const clamped = { x: Math.max(0, Math.min(doc.width - 1, c.x)), y: Math.max(0, Math.min(doc.height - 1, c.y)) };
    onHover(inside(c) ? c : null);
    onMove(clamped);
  };

  const onPointerUp = () => {
    if (pan.current) { pan.current = null; setPanning(false); return; }
    onEnd();
  };

  const cursor = panning ? 'grabbing' : spaceDown ? 'grab' : tool === 'picker' ? 'copy' : tool === 'rotate' ? 'pointer' : 'crosshair';

  return (
    <div className="editor-canvas-scroll" ref={scrollRef}>
      <div className="editor-canvas-inner">
        <div className="editor-canvas-stack" style={{ width: W, height: H }}>
          <canvas ref={baseRef} width={W} height={H} className="pixelated" />
          <canvas
            ref={overlayRef}
            width={W}
            height={H}
            className="pixelated editor-overlay"
            style={{ cursor }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => onHover(null)}
            onContextMenu={(e) => e.preventDefault()}
          />
        </div>
      </div>
    </div>
  );
}
