// 좌상단 HUD: 맵 이름 + 연결 상태 점 + 내 구역 배지.
import type { ZoneKind } from '@office/shared';
import { zoneLabel } from '../world/zones';

interface Props {
  mapName: string;
  connected: boolean;
  zone: ZoneKind;
  sitting?: boolean;
}

export function StatusPanel({ mapName, connected, zone, sitting }: Props) {
  return (
    <div className="office-panel office-status">
      <span
        className={`office-dot ${connected ? 'is-on' : 'is-off'}`}
        title={connected ? '연결됨' : '연결 끊김 — 재연결 중'}
      />
      <strong className="office-mapname">{mapName || '오피스'}</strong>
      <span className={`office-zone office-zone--${zone ?? 'lobby'}`}>{zoneLabel(zone, sitting)}</span>
    </div>
  );
}
