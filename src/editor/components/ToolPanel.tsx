// 왼쪽 사이드바: 도구 목록 + 브러시 방향 + 타일 팔레트 + 조작 도움말
import { ROTATABLE_TILES, type TileKind } from '@office/shared';
import { rotateBrush, useBrush } from '../brushStore';
import { ROTATION_INFO } from '../rotation';
import { TILE_LIST } from '../tileInfo';
import { TOOLS, type ToolId } from '../tools';
import TileIcon from './TileIcon';
import '../editor.css';

interface Props {
  tool: ToolId;
  onTool: (t: ToolId) => void;
  tile: TileKind;
  onTile: (k: TileKind) => void;
}

export default function ToolPanel({ tool, onTool, tile, onTile }: Props) {
  const { rotation } = useBrush();
  const dir = ROTATION_INFO[rotation];
  return (
    <aside className="editor-side">
      <section>
        <h3 className="side-title">도구</h3>
        <div className="tool-grid">
          {TOOLS.map((t) => (
            <button type="button"
              key={t.id}
              className={`tool-btn ${tool === t.id ? 'active' : ''}`}
              onClick={() => onTool(t.id)}
              title={`${t.label} (${t.key})${t.hint ? ` — ${t.hint}` : ''}`}
            >
              <span className="tool-icon">{t.icon}</span>
              <span className="tool-label">{t.label}</span>
              <kbd>{t.key}</kbd>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3 className="side-title">브러시 방향</h3>
        <div className="brush-dir">
          <TileIcon kind="desk" rotation={rotation} />
          <span className="brush-dir-text" title="책상처럼 방향이 있는 타일에 적용돼요">
            <span className="brush-dir-arrow" aria-hidden>{dir.arrow}</span> {dir.label}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={(e) => rotateBrush(e.shiftKey ? -1 : 1)}
            title="시계 방향 회전 (Q) · Shift+Q: 반시계"
          >
            ↻ 회전 <kbd>Q</kbd>
          </button>
        </div>
      </section>
      <section>
        <h3 className="side-title">타일</h3>
        <div className="tile-list">
          {TILE_LIST.map((t) => (
            <button type="button"
              key={t.kind}
              className={`tile-btn ${tile === t.kind ? 'active' : ''}`}
              onClick={() => onTile(t.kind)}
              title={ROTATABLE_TILES.has(t.kind) ? `${t.hint} · 방향: ${dir.label} (Q로 회전)` : t.hint}
            >
              <TileIcon kind={t.kind} rotation={rotation} />
              <span className="tile-text">
                <span className="tile-name">{t.label}</span>
                <span className="tile-hint">{t.hint}</span>
              </span>
              <kbd>{t.key}</kbd>
            </button>
          ))}
        </div>
      </section>
      <section className="side-help">
        <p>휠: 확대/축소 · 스페이스+드래그: 이동</p>
        <p>우클릭 드래그: 지우기</p>
        <p>Q / Shift+Q: 브러시 방향 회전 · T: 회전 도구(Shift+클릭은 반시계)</p>
        <p>Ctrl+Z / Ctrl+Shift+Z: 실행 취소/다시 실행 · Ctrl+S: 저장</p>
      </section>
    </aside>
  );
}
