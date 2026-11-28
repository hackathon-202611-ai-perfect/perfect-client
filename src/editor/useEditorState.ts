// 에디터 문서 상태 훅: 맵 이름/크기/타일/회전, 도구 선택, 드래그 스트로크, 실행 취소, 저장 여부(dirty).
// 브러시(타일+방향)는 brushStore 에 있어 팔레트·캔버스·단축키와 공유된다.
import { useCallback, useMemo, useReducer, useRef, useState } from 'react';
import { MAP_MAX_SIZE, MAP_MIN_SIZE, ROTATABLE_TILES, type MapInput, type OfficeMap, type Rotation, type TileKind } from '@office/shared';
import { getBrush, rotateBrush, setBrushRotation, setBrushTile, useBrush } from './brushStore';
import { DEFAULT_MAP_H, DEFAULT_MAP_NAME, DEFAULT_MAP_W } from './constants';
import { History, type Snapshot } from './history';
import { normalizeRotations } from './rotation';
import { buildTemplate, emptyRoom, type TemplateId } from './templates';
import { ERASE_TILE, fillRect, floodFill, lineCells, paintCells, resizeDoc, rotateCell, type Cell, type ToolId } from './tools';

interface Stroke {
  before: Snapshot;
  tool: ToolId;
  kind: TileKind;
  rotation: Rotation;
  start: Cell;
  last: Cell;
}

/** 마우스를 누를 때 함께 눌린 보조 키 */
export interface StrokeModifiers {
  shift?: boolean;
}

type DocLike = Pick<OfficeMap, 'width' | 'height' | 'tiles' | 'rotations'>;

const docKey = (name: string, d: DocLike) =>
  `${name.trim()}|${d.width}x${d.height}|${d.tiles.join(',')}|${normalizeRotations(d.tiles, d.rotations).join('')}`;
const clampSize = (n: number) => Math.max(MAP_MIN_SIZE, Math.min(MAP_MAX_SIZE, Math.round(n) || MAP_MIN_SIZE));

export function useEditorState() {
  const [name, setName] = useState(DEFAULT_MAP_NAME);
  const [doc, setDocState] = useState<Snapshot>(() => emptyRoom(DEFAULT_MAP_W, DEFAULT_MAP_H));
  const docRef = useRef(doc);
  const setDoc = useCallback((d: Snapshot) => { docRef.current = d; setDocState(d); }, []);

  const history = useRef(new History());
  const [, rerender] = useReducer((n: number) => n + 1, 0);

  const [tool, setToolState] = useState<ToolId>('brush');
  const lastPaintTool = useRef<ToolId>('brush');
  const setTool = useCallback((t: ToolId) => {
    if (t !== 'picker') lastPaintTool.current = t;
    setToolState(t);
  }, []);
  const { tile, rotation: brushRotation } = useBrush();
  const [rectPreview, setRectPreview] = useState<{ a: Cell; b: Cell } | null>(null);
  const stroke = useRef<Stroke | null>(null);

  const [savedKey, setSavedKey] = useState(() => docKey(DEFAULT_MAP_NAME, doc));
  const dirty = useMemo(() => docKey(name, doc) !== savedKey, [name, doc, savedKey]);

  /** 현재 상태를 히스토리에 넣고 새 상태로 교체 */
  const commit = useCallback((next: Snapshot) => {
    if (next === docRef.current) return;
    history.current.push(docRef.current);
    setDoc(next);
    rerender();
  }, [setDoc]);

  /** 서버에서 받은 맵으로 교체 (rotations 가 없으면 전부 0) */
  const load = useCallback((m: Pick<OfficeMap, 'name'> & DocLike) => {
    const d: Snapshot = { width: m.width, height: m.height, tiles: m.tiles, rotations: normalizeRotations(m.tiles, m.rotations) };
    setName(m.name);
    setDoc(d);
    history.current.clear();
    setSavedKey(docKey(m.name, d));
    rerender();
  }, [setDoc]);

  const markSaved = useCallback((m: MapInput) => setSavedKey(docKey(m.name, m)), []);

  const applyTemplate = useCallback((id: TemplateId) => {
    const d = docRef.current;
    commit(buildTemplate(id, d.width, d.height));
  }, [commit]);

  const resize = useCallback((w: number, h: number) => {
    const d = docRef.current;
    const nw = clampSize(w), nh = clampSize(h);
    if (nw === d.width && nh === d.height) return;
    commit(resizeDoc(d, nw, nh));
  }, [commit]);

  // 드래그(스트로크) 중에는 실행 취소/다시 실행을 무시한다 — 스트로크가 끝날 때 히스토리를 기록하므로 섞이면 꼬인다
  const undo = useCallback(() => {
    if (stroke.current) return;
    const prev = history.current.undo(docRef.current);
    if (prev) { setDoc(prev); rerender(); }
  }, [setDoc]);

  const redo = useCallback(() => {
    if (stroke.current) return;
    const next = history.current.redo(docRef.current);
    if (next) { setDoc(next); rerender(); }
  }, [setDoc]);

  const paintLine = useCallback((from: Cell, to: Cell, kind: TileKind, rot: Rotation) => {
    const d = docRef.current;
    const next = paintCells(d, lineCells(from, to), kind, rot);
    if (next !== d) setDoc(next);
  }, [setDoc]);

  /** 마우스 누름. erase=true 면 (우클릭) 도구와 상관없이 지우개. 회전 도구는 Shift 면 반시계 */
  const beginStroke = useCallback((cell: Cell, erase = false, mods: StrokeModifiers = {}) => {
    const d = docRef.current;
    const t: ToolId = erase ? 'eraser' : tool;
    const { tile: brushTile, rotation } = getBrush();
    if (t === 'picker') {
      if (cell.x >= 0 && cell.y >= 0 && cell.x < d.width && cell.y < d.height) {
        const i = cell.y * d.width + cell.x;
        setBrushTile(d.tiles[i]);
        // 방향이 있는 타일이면 방향도 가져온다 (방향 없는 타일은 현재 브러시 방향 유지)
        if (ROTATABLE_TILES.has(d.tiles[i])) setBrushRotation(d.rotations[i]);
      }
      setToolState(lastPaintTool.current);
      return;
    }
    if (t === 'rotate') {
      commit(rotateCell(d, cell, mods.shift ? -1 : 1));
      return;
    }
    if (t === 'fill') {
      commit(floodFill(d, cell, brushTile, rotation));
      return;
    }
    const kind = t === 'eraser' ? ERASE_TILE : brushTile;
    stroke.current = { before: d, tool: t, kind, rotation, start: cell, last: cell };
    if (t === 'rect') setRectPreview({ a: cell, b: cell });
    else paintLine(cell, cell, kind, rotation);
  }, [tool, commit, paintLine]);

  const moveStroke = useCallback((cell: Cell) => {
    const s = stroke.current;
    if (!s || (cell.x === s.last.x && cell.y === s.last.y)) return;
    if (s.tool === 'rect') setRectPreview({ a: s.start, b: cell });
    else paintLine(s.last, cell, s.kind, s.rotation);
    s.last = cell;
  }, [paintLine]);

  const endStroke = useCallback(() => {
    const s = stroke.current;
    if (!s) return;
    stroke.current = null;
    if (s.tool === 'rect') {
      setRectPreview(null);
      commit(fillRect(docRef.current, s.start, s.last, s.kind, s.rotation));
      return;
    }
    if (docRef.current !== s.before) {
      history.current.push(s.before);
      rerender();
    }
  }, [commit]);

  const input: MapInput = { name: name.trim(), width: doc.width, height: doc.height, tiles: doc.tiles, rotations: doc.rotations };

  return {
    name, setName, doc, input, dirty,
    tool, setTool, tile, setTile: setBrushTile, brushRotation, rotateBrush, rectPreview,
    beginStroke, moveStroke, endStroke,
    undo, redo, canUndo: history.current.canUndo, canRedo: history.current.canRedo,
    applyTemplate, resize, load, markSaved,
  };
}

export type EditorState = ReturnType<typeof useEditorState>;
