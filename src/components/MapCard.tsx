// 홈 맵 목록의 카드 한 장: 이름, 크기, 접속자 수, 입장/편집/삭제
import { Link } from 'react-router-dom';
import type { MapSummary } from '@office/shared';

interface Props {
  map: MapSummary;
  deleting: boolean;
  onDelete: (m: MapSummary) => void;
}

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export default function MapCard({ map, deleting, onDelete }: Props) {
  return (
    <li className="map-card">
      <div className="map-card-head">
        <h3 className="map-name" title={map.name}>{map.name}</h3>
        <span className={`online ${map.online > 0 ? 'on' : ''}`}>
          <span className="dot" aria-hidden />
          {map.online}명 접속 중
        </span>
      </div>
      <p className="muted map-meta">
        {map.width} × {map.height}칸 · 수정 {formatDate(map.updatedAt)}
      </p>
      <div className="map-card-actions">
        <Link className="btn btn-primary btn-sm" to={`/office/${map.id}`}>입장</Link>
        <Link className="btn btn-sm" to={`/editor/${map.id}`}>편집</Link>
        <button type="button" className="btn btn-sm btn-danger-ghost" disabled={deleting} onClick={() => onDelete(map)}>
          {deleting ? '삭제 중…' : '삭제'}
        </button>
      </div>
    </li>
  );
}
