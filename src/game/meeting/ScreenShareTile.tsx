// 화면 공유 타일 — 공유 화면을 contain으로 표시하고 발표자 이름 라벨을 올린다.
// 클릭 가능(활성 공유 전환용)
import { memo } from 'react';
import type { TrackReference } from '@livekit/components-core';
import { VideoTrack } from '@livekit/components-react';

interface ScreenShareTileProps {
  trackRef: TrackReference;
  presenterName: string;
  /** 현재 메인 공유와 같으면 false(active), 썸네일이면 true */
  isThumbnail?: boolean;
  onClick?: () => void;
}

export const ScreenShareTile = memo(function ScreenShareTile({
  trackRef, presenterName, isThumbnail = false, onClick,
}: ScreenShareTileProps) {
  return (
    <div
      className={`ss-tile${isThumbnail ? ' ss-tile--thumb' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); } : undefined}
      aria-label={onClick ? `${presenterName}의 화면 공유 선택` : undefined}
    >
      <VideoTrack
        trackRef={trackRef}
        className="ss-tile__video"
      />
      <span className="ss-tile__label">{presenterName}님의 화면</span>
    </div>
  );
});
