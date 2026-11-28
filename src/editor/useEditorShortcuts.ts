// 에디터 단축키: 도구(B/R/G/E/I/T), 타일(1~7), 브러시 방향(Q / Shift+Q), 실행 취소/다시 실행, 저장, 줌(+/-).
import { useEffect, useRef } from 'react';
import type { TileKind } from '@office/shared';
import { rotateBrush } from './brushStore';
import { TILE_LIST } from './tileInfo';
import { TOOLS, type ToolId } from './tools';

export const isTypingTarget = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);

interface Handlers {
  setTool: (t: ToolId) => void;
  setTile: (k: TileKind) => void;
  undo: () => void;
  redo: () => void;
  save: () => void;
  zoomBy: (dir: 1 | -1) => void;
}

export function useEditorShortcuts(handlers: Handlers) {
  // 매 렌더마다 리스너를 다시 달지 않도록 최신 핸들러를 ref 로 참조
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const h = ref.current;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 's') { e.preventDefault(); h.save(); return; }
      if (isTypingTarget(e.target)) return;
      if (mod && key === 'z') { e.preventDefault(); if (e.shiftKey) h.redo(); else h.undo(); return; }
      if (mod && key === 'y') { e.preventDefault(); h.redo(); return; }
      if (mod || e.altKey) return;
      if (key === 'q') { rotateBrush(e.shiftKey ? -1 : 1); return; }
      const tool = TOOLS.find((t) => t.key.toLowerCase() === key);
      if (tool) { h.setTool(tool.id); return; }
      const tile = TILE_LIST.find((t) => t.key === e.key);
      if (tile) { h.setTile(tile.kind); return; }
      if (e.key === '+' || e.key === '=') h.zoomBy(1);
      if (e.key === '-' || e.key === '_') h.zoomBy(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
