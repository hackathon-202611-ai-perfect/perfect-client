// 우상단 HUD: 접속자 목록(썸네일 + 닉네임 + 구역), 접기/펼치기 가능.
import { useState } from 'react';
import type { PlayerState, ZoneKind } from '@office/shared';
import { zoneLabel } from '../world/zones';
import { AvatarThumb } from './AvatarThumb';

interface Props {
  players: Record<string, PlayerState>;
  selfId: string | null;
  selfZone: ZoneKind;
  selfSitting?: boolean;
  onViewScreen?: (player: PlayerState) => void;
}

const startCollapsed = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches;

export function PlayerList({ players, selfId, selfZone, selfSitting, onViewScreen }: Props) {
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
            const isSitting = isSelf ? !!selfSitting : !!p.sit;
            const sharing = !!p.screenFrame;
            return (
              <li
                key={p.id}
                className="office-player"
                style={sharing && !isSelf ? { cursor: 'pointer' } : undefined}
                onClick={sharing && !isSelf ? () => onViewScreen?.(p) : undefined}
              >
                <AvatarThumb appearance={p.appearance} />
                <span className="office-player__name">
                  {p.nickname}
                  {isSelf && <em> (나)</em>}
                </span>
                {sharing && !isSelf && (
                  <span style={{
                    fontSize: 10,
                    color: '#8ba4ff',
                    marginRight: 4,
                  }}>🖥</span>
                )}
                <span className={`office-zone office-zone--${isSitting ? 'desk' : (zone ?? 'lobby')}`}>{zoneLabel(zone, isSitting)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
