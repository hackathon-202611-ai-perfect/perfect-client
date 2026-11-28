// 캔버스 아래 상태 표시줄: 호버 좌표/타일, 맵 크기, 줌 조절
import { ROTATABLE_TILES, type TileKind } from '@office/shared';
import { ZOOM_MAX, ZOOM_MIN } from '../constants';
import type { Snapshot } from '../history';
import { ROTATION_INFO } from '../rotation';
import { tileLabel } from '../tileInfo';
import type { Cell } from '../tools';

interface Props {
  doc: Snapshot;
  hover: Cell | null;
  zoom: number;
  onZoomBy: (dir: 1 | -1) => void;
}

export default function StatusBar({ doc, hover, zoom, onZoomBy }: Props) {
  const i = hover ? hover.y * doc.width + hover.x : -1;
  const kind: TileKind | null = hover ? doc.tiles[i] : null;
  const dirText = kind && ROTATABLE_TILES.has(kind) ? ` · ${ROTATION_INFO[doc.rotations[i]].arrow} ${ROTATION_INFO[doc.rotations[i]].label}` : '';
  return (
    <div className="editor-status">
      <span>{hover ? `(${hover.x}, ${hover.y}) · ${tileLabel(kind!)}${dirText}` : '캔버스 위에 마우스를 올려보세요'}</span>
      <span className="muted">{doc.width} × {doc.height}칸</span>
      <span className="zoom-ctl">
        <button type="button" className="icon-btn" onClick={() => onZoomBy(-1)} disabled={zoom <= ZOOM_MIN} aria-label="축소">−</button>
        <span>{zoom}px</span>
        <button type="button" className="icon-btn" onClick={() => onZoomBy(1)} disabled={zoom >= ZOOM_MAX} aria-label="확대">+</button>
      </span>
    </div>
  );
}
