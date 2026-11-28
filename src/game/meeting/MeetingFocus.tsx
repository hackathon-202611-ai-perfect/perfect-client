// (b) 화면 공유 중 — 메인 공유 화면을 위쪽 크게, 모든 카메라 타일을 아래 가로 한 줄로 보여준다.
// 공유가 여럿이면 최근 것을 메인으로 하고, 다른 공유 썸네일을 클릭해 전환할 수 있다.
import { memo, useState } from 'react';
import type { TrackReference, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import type { PlayerState } from '@office/shared';
import { ScreenShareTile } from './ScreenShareTile';
import { MeetingTile } from './MeetingTile';

interface MeetingFocusProps {
  screenTracks: TrackReference[];
  cameraTracks: TrackReferenceOrPlaceholder[];
  localIdentity: string;
  localNickname: string;
  players: Record<string, PlayerState>;
}

export const MeetingFocus = memo(function MeetingFocus({
  screenTracks, cameraTracks, localIdentity, localNickname, players,
}: MeetingFocusProps) {
  // 기본 메인 = 마지막(가장 최근) 공유
  const [mainIdx, setMainIdx] = useState(() => screenTracks.length - 1);
  const safeIdx = Math.min(mainIdx, screenTracks.length - 1);
  const mainTrack = screenTracks[safeIdx];

  const getPresenterName = (t: TrackReference) => {
    const p = players[t.participant.identity];
    return p?.nickname ?? t.participant.name ?? t.participant.identity;
  };

  return (
    <div className="mf-focus">
      {/* 메인 공유 화면 */}
      <div className="mf-focus__main">
        {mainTrack && (
          <ScreenShareTile
            trackRef={mainTrack}
            presenterName={getPresenterName(mainTrack)}
          />
        )}
      </div>

      {/* 하단 가로 한 줄 */}
      <div className="mf-focus__strip">
        {/* 다른 공유 화면 썸네일 */}
        {screenTracks.length > 1 && screenTracks
          .filter((_, i) => i !== safeIdx)
          .map((t, i) => (
            <ScreenShareTile
              key={t.participant.identity + t.publication.trackSid}
              trackRef={t}
              presenterName={getPresenterName(t)}
              isThumbnail
              onClick={() => {
                const original = screenTracks.indexOf(t);
                setMainIdx(original);
              }}
            />
          ))
        }
        {/* 카메라 타일 */}
        {cameraTracks.map((t) => (
          <MeetingTile
            key={t.participant.identity + (t.publication?.trackSid ?? 'placeholder')}
            trackRef={t}
            isLocal={t.participant.identity === localIdentity}
            nickname={localNickname}
            players={players}
          />
        ))}
      </div>
    </div>
  );
});
