// (a) 화면 공유 없을 때 — ResizeObserver 로 컨테이너를 재서 16:9 타일을 최적 크기로 배치한다.
import { memo, useRef, useEffect, useState, useMemo } from 'react';
import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import type { PlayerState } from '@office/shared';
import { MeetingTile } from './MeetingTile';

interface MeetingGridProps {
  tracks: TrackReferenceOrPlaceholder[];
  localIdentity: string;
  localNickname: string;
  players: Record<string, PlayerState>;
}

const GAP = 10; // --mc-tile-gap 과 동일

/** W×H 컨테이너에 n 개 타일을 16:9 비율로 배치할 때 타일을 최대화하는 열 수·크기를 반환한다. */
export function calcOptimalTile(
  n: number, W: number, H: number, gap: number,
): { cols: number; w: number; h: number } {
  if (n <= 0 || W <= 0 || H <= 0) return { cols: 1, w: W, h: W * 9 / 16 };
  let best = { cols: 1, w: 0, h: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const tileW = Math.min(
      (W - gap * (cols - 1)) / cols,
      ((H - gap * (rows - 1)) / rows) * (16 / 9),
    );
    if (tileW > best.w) {
      best = { cols, w: tileW, h: tileW * 9 / 16 };
    }
  }
  return best;
}

export const MeetingGrid = memo(function MeetingGrid({
  tracks, localIdentity, localNickname, players,
}: MeetingGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setContainerSize((prev) => {
        if (prev.w === width && prev.h === height) return prev;
        return { w: width, h: height };
      });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const tileStyle = useMemo(() => {
    const { w, h } = containerSize;
    if (w === 0 || h === 0) return undefined;
    const { w: tw, h: th } = calcOptimalTile(tracks.length || 1, w, h, GAP);
    return { width: Math.floor(tw), height: Math.floor(th) };
  }, [containerSize, tracks.length]);

  return (
    <div className="mg-grid" ref={containerRef}>
      {tracks.map((t) => (
        <MeetingTile
          key={t.participant.identity + (t.publication?.trackSid ?? 'placeholder')}
          trackRef={t}
          isLocal={t.participant.identity === localIdentity}
          nickname={localNickname}
          players={players}
          tileStyle={tileStyle}
        />
      ))}
    </div>
  );
});
