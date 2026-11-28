// 최소화 패널 — 오른쪽 아래 작은 패널, 공유 중이면 공유 화면 썸네일, 아니면 발화자 타일.
// 최소화 중에는 Phaser 키 입력 동결 해제, 펼치면 다시 동결.
import { memo } from 'react';
import type { TrackReference, TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { VideoTrack, useTrackToggle, useLocalParticipant } from '@livekit/components-react';
import { Track } from 'livekit-client';
import { useSpeakingParticipants } from '@livekit/components-react';

interface MeetingMinimizedProps {
  screenTrack: TrackReference | null;
  cameraTracks: TrackReferenceOrPlaceholder[];
  onExpand: () => void;
  onLeave: () => void;
}

export const MeetingMinimized = memo(function MeetingMinimized({
  screenTrack, cameraTracks, onExpand, onLeave,
}: MeetingMinimizedProps) {
  const { toggle: toggleMic, enabled: micOn } = useTrackToggle({ source: Track.Source.Microphone });
  const { toggle: toggleCam, enabled: camOn } = useTrackToggle({ source: Track.Source.Camera });
  const speaking = useSpeakingParticipants();

  // 보여줄 카메라 트랙: 발화자 우선, 없으면 첫 번째
  const speakerTrack = cameraTracks.find((t) =>
    speaking.some((p) => p.identity === t.participant.identity),
  ) ?? cameraTracks[0];

  const previewTrack = screenTrack ?? speakerTrack;

  return (
    <div className="mm-panel">
      <div className="mm-panel__preview">
        {previewTrack && previewTrack.publication && !previewTrack.publication.isMuted ? (
          <VideoTrack
            trackRef={previewTrack as TrackReference}
            className="mm-panel__video"
          />
        ) : (
          <div className="mm-panel__placeholder" aria-label="영상 없음">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="rgba(255,255,255,0.3)" aria-hidden="true">
              <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
            </svg>
          </div>
        )}
      </div>
      <div className="mm-panel__controls">
        <button
          type="button"
          className={`mm-btn${!micOn ? ' mm-btn--off' : ''}`}
          onClick={() => toggleMic()}
          aria-label={micOn ? '마이크 끄기' : '마이크 켜기'}
          title={micOn ? '마이크 끄기' : '마이크 켜기'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            {micOn
              ? <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
              : <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>
            }
          </svg>
        </button>
        <button
          type="button"
          className={`mm-btn${!camOn ? ' mm-btn--off' : ''}`}
          onClick={() => toggleCam()}
          aria-label={camOn ? '카메라 끄기' : '카메라 켜기'}
          title={camOn ? '카메라 끄기' : '카메라 켜기'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            {camOn
              ? <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
              : <path d="M21 6.5l-4-4-9.5 9.5-2.5-2.5L3.5 11l3.56 3.56L3 18.5l1.5 1.5L21 6.5zM3.27 5.27L2 6.54l3.72 3.72L5 11v6h9.46l5 5 1.27-1.27L3.27 5.27zM17 10.46V7l-4 4h2.54l3.72 3.72L20.73 13 17 10.46z"/>
            }
          </svg>
        </button>
        <button
          type="button"
          className="mm-btn"
          onClick={onExpand}
          aria-label="회의 화면 펼치기"
          title="펼치기"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/>
          </svg>
        </button>
        <button
          type="button"
          className="mm-btn mm-btn--leave"
          onClick={onLeave}
          aria-label="회의실 나가기"
          title="나가기"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
          </svg>
        </button>
      </div>
    </div>
  );
});
