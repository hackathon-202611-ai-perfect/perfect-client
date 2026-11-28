// 우상단 HUD: 접속자 목록(썸네일 + 닉네임 + 구역), 접기/펼치기 가능.
import { useState } from 'react';
import type { PlayerState, ZoneKind } from '@office/shared';
import { zoneLabel } from '../world/zones';
import { AvatarThumb } from './AvatarThumb';

interface Props {
  players: Record<string, PlayerState>;
  selfId: string | null;
  selfZone: ZoneKind;
}

const startCollapsed = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches;

export function PlayerList({ players, selfId, selfZone }: Props) {
  const [open, setOpen] = useState(() => !startCollapsed());
  const list = Object.values(players).sort((a, b) =>
    a.id === selfId ? -1 : b.id === selfId ? 1 : a.nickname.localeCompare(b.nickname, 'ko'),
  );
  return (
    <div className="office-panel office-players">
      <button type="button" className="office-players__head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>접속자 {list.length}명</span>
        <span className="office-chevron">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <ul className="office-players__list">
          {list.map((p) => {
            const isSelf = p.id === selfId;
            const zone = isSelf ? selfZone : p.zone;
            return (
              <li key={p.id} className="office-player">
                <AvatarThumb appearance={p.appearance} />
                <span className="office-player__name">
                  {p.nickname}
                  {isSelf && <em> (나)</em>}
                </span>
                <span className={`office-zone office-zone--${zone ?? 'lobby'}`}>{zoneLabel(zone)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
