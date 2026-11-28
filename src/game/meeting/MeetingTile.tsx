// 참석자 한 명의 카메라 타일 — 영상 또는 아바타 썸네일, 발화 중 테두리, 마이크/품질 표시.
// 이 컴포넌트 안에서만 발화 상태를 구독해 타일 단위 리렌더로 최소화한다.
import { memo } from 'react';
import type { TrackReferenceOrPlaceholder } from '@livekit/components-core';
import { VideoTrack, useConnectionQualityIndicator } from '@livekit/components-react';
import { useIsSpeaking, useIsMuted } from '@livekit/components-react';
import { Track, ConnectionQuality } from 'livekit-client';
import type { Participant } from 'livekit-client';
import type { PlayerState } from '@office/shared';
import { AvatarThumb } from '../hud/AvatarThumb';

interface MeetingTileProps {
  trackRef: TrackReferenceOrPlaceholder;
  /** 로컬 참가자이면 true (영상 좌우반전, "(나)" 라벨) */
  isLocal: boolean;
  /** 로컬 닉네임 */
  nickname: string;
  /** 오피스 플레이어 목록 — 아바타 외형용 */
  players: Record<string, PlayerState>;
  /** ResizeObserver 가 계산한 px 크기 (그리드 모드에서만 전달) */
  tileStyle?: { width: number; height: number };
}

/** 발화 중 테두리만 담당하는 작은 wrapper — 이것만 리렌더됨 */
const SpeakingBorder = memo(function SpeakingBorder({
  participant,
  isMuted,
  children,
}: {
  participant: Participant;
  isMuted: boolean;
  children: React.ReactNode;
}) {
  const isSpeaking = useIsSpeaking(participant);
  const speaking = isSpeaking && !isMuted;
  return (
    <div className={`mt-tile__inner${speaking ? ' mt-tile__inner--speaking' : ''}`}>
      {children}
    </div>
  );
});

/** 연결 품질 배지 */
const QualityBadge = memo(function QualityBadge({ participant }: { participant: Participant }) {
  const { quality } = useConnectionQualityIndicator({ participant });
  if (quality === ConnectionQuality.Good || quality === ConnectionQuality.Excellent) return null;
  const label =
    quality === ConnectionQuality.Poor ? '연결 불안정' :
    quality === ConnectionQuality.Lost ? '연결 끊김' : '알 수 없음';
  return <span className="mt-tile__quality" title={label}>⚠</span>;
});

export const MeetingTile = memo(function MeetingTile({
  trackRef, isLocal, nickname, players, tileStyle,
}: MeetingTileProps) {
  const participant = trackRef.participant;
  const hasVideo = trackRef.publication && !trackRef.publication.isMuted;

  // 마이크 소거 여부 — Track.Source.Microphone 플레이스홀더 참조
  const micTrackRef: TrackReferenceOrPlaceholder = {
    participant,
    source: Track.Source.Microphone,
    publication: participant.getTrackPublication(Track.Source.Microphone),
  };
  const isMuted = useIsMuted(micTrackRef);

  // 아바타: identity 는 소켓 id — players 에서 외형 조회
  const player = players[participant.identity];
  const displayName = isLocal ? `${nickname} (나)` : (player?.nickname ?? participant.name ?? participant.identity);

  return (
    <div className="mt-tile" style={tileStyle}>
      <SpeakingBorder participant={participant} isMuted={isMuted}>
        {hasVideo && trackRef.publication ? (
          <VideoTrack
            trackRef={trackRef as import('@livekit/components-core').TrackReference}
            className={`mt-tile__video${isLocal ? ' mt-tile__video--mirror' : ''}`}
          />
        ) : (
          <div className="mt-tile__avatar">
            {player?.appearance ? (
              <AvatarThumb appearance={player.appearance} size={56} />
            ) : (
              <span className="mt-tile__initial">{displayName.charAt(0).toUpperCase()}</span>
            )}
          </div>
        )}
        <div className="mt-tile__bar">
          <span className="mt-tile__name">{displayName}</span>
          <div className="mt-tile__icons">
            {isMuted && (
              <span className="mt-tile__muted" title="마이크 꺼짐">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>
                </svg>
              </span>
            )}
            <QualityBadge participant={participant} />
          </div>
        </div>
      </SpeakingBorder>
    </div>
  );
});
