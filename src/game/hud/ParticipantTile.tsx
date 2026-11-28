// 회의실 참석자 타일: 원격 참석자의 video·audio를 attach/detach합니다.
import { useEffect, useRef } from 'react';
import type { Appearance } from '@office/shared';
import type { RemoteParticipantInfo } from '../media/meetingRoom';
import { AvatarThumb } from './AvatarThumb';

interface ParticipantTileProps {
  participant: RemoteParticipantInfo;
  appearance?: Appearance;
  isSelf?: boolean;
  selfStream?: MediaStream | null;
}

export function ParticipantTile({ participant, appearance, isSelf = false, selfStream }: ParticipantTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // 원격 비디오 attach
  useEffect(() => {
    if (isSelf) return;
    const pub = participant.cameraPublication;
    const el = videoRef.current;
    if (!pub || !el) return;
    pub.track?.attach(el);
    return () => { pub.track?.detach(el); };
  }, [participant.cameraPublication, isSelf]);

  // 원격 오디오 attach (숨긴 요소로 재생)
  useEffect(() => {
    if (isSelf) return;
    const pub = participant.micPublication;
    const el = audioRef.current;
    if (!pub || !el) return;
    pub.track?.attach(el);
    return () => { pub.track?.detach(el); };
  }, [participant.micPublication, isSelf]);

  // 자신의 로컬 스트림
  useEffect(() => {
    if (!isSelf) return;
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = selfStream ?? null;
  }, [isSelf, selfStream]);

  const hasCamera = isSelf ? Boolean(selfStream) : Boolean(participant.cameraPublication?.track);

  return (
    <div
      className={`participant-tile${participant.isSpeaking ? ' participant-tile--speaking' : ''}`}
      aria-label={`${participant.name} 참석자 타일`}
    >
      {hasCamera ? (
        <video
          ref={videoRef}
          autoPlay
          muted={isSelf}
          playsInline
          style={{ transform: isSelf ? 'scaleX(-1)' : undefined }}
          className="participant-tile__video"
          aria-label={`${participant.name} 카메라`}
        />
      ) : (
        <div className="participant-tile__avatar" aria-label={`${participant.name} 아바타`}>
          {appearance && <AvatarThumb appearance={appearance} size={48} />}
        </div>
      )}

      {!isSelf && <audio ref={audioRef} autoPlay aria-hidden />}

      <div className="participant-tile__footer">
        <span className="participant-tile__name">{participant.name}</span>
        {participant.isMuted && <span className="participant-tile__muted" aria-label="음소거">🔇</span>}
      </div>
    </div>
  );
}
