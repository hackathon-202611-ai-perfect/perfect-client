// 하단 컨트롤 바 — 마이크·카메라·화면공유·스피커·최소화·나가기.
// Ctrl+D/E 단축키는 회의 화면이 떠 있을 때만 동작한다.
import { memo, useState, useCallback, useEffect, useRef } from 'react';
import {
  useTrackToggle,
  useLocalParticipant,
  useRoomContext,
  MediaDeviceSelect,
  StartAudio,
} from '@livekit/components-react';
import { Track } from 'livekit-client';

interface MeetingControlsProps {
  onLeave: () => void;
  onMinimize: () => void;
  chatOpen?: boolean;
  onChatToggle?: () => void;
}

/** 아이콘 버튼 (인라인 SVG) */
const Mic = ({ muted }: { muted: boolean }) => muted ? (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/>
  </svg>
) : (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
  </svg>
);

const Cam = ({ muted }: { muted: boolean }) => muted ? (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M21 6.5l-4-4-9.5 9.5-2.5-2.5L3.5 11l3.56 3.56L3 18.5l1.5 1.5L21 6.5zM3.27 5.27L2 6.54l3.72 3.72L5 11v6h9.46l5 5 1.27-1.27L3.27 5.27zM17 10.46V7l-4 4h2.54l3.72 3.72L20.73 13 17 10.46z"/>
  </svg>
) : (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
  </svg>
);

const Share = ({ active }: { active: boolean }) => active ? (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M20 18c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z"/>
    <path d="M12 7l-5 5h3v4h4v-4h3l-5-5z"/>
  </svg>
) : (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M20 18c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z"/>
    <path d="M12 7l-5 5h3v4h4v-4h3l-5-5z"/>
  </svg>
);

/** 장치 선택 드롭다운 */
function DeviceDropdown({ kind, label }: { kind: MediaDeviceKind; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="mc-device-wrap" ref={ref}>
      <button
        type="button"
        className="mc-device-arrow"
        onClick={() => setOpen((v) => !v)}
        aria-label={`${label} 장치 선택`}
        aria-expanded={open}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
          <path d="M5 7L1 3h8L5 7z"/>
        </svg>
      </button>
      {open && (
        <div className="mc-device-menu" role="menu" aria-label={`${label} 장치 목록`}>
          <MediaDeviceSelect kind={kind} requestPermissions />
        </div>
      )}
    </div>
  );
}

export const MeetingControls = memo(function MeetingControls({ onLeave, onMinimize, chatOpen, onChatToggle }: MeetingControlsProps) {
  const { localParticipant } = useLocalParticipant();
  const room = useRoomContext();

  const { toggle: toggleMic, enabled: micOn, pending: micPending } =
    useTrackToggle({ source: Track.Source.Microphone });
  const { toggle: toggleCam, enabled: camOn, pending: camPending } =
    useTrackToggle({ source: Track.Source.Camera });
  const { toggle: toggleScreen, enabled: screenOn, pending: screenPending } =
    useTrackToggle({ source: Track.Source.ScreenShare });

  // 스피커 선택 지원 여부
  const supportsSinkId = typeof AudioContext !== 'undefined' &&
    'setSinkId' in HTMLMediaElement.prototype;

  // Ctrl+D / Ctrl+E 단축키
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!e.ctrlKey) return;
      if (e.key === 'd' || e.key === 'D') { e.preventDefault(); toggleMic(); }
      if (e.key === 'e' || e.key === 'E') { e.preventDefault(); toggleCam(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [toggleMic, toggleCam]);

  return (
    <div className="mc-bar">
      {/* 소리 자동재생 차단 시 버튼 */}
      <StartAudio label="🔊 소리 켜기" className="mc-start-audio" />

      <div className="mc-bar__left">
        {/* 마이크 */}
        <div className="mc-btn-group">
          <button
            type="button"
            className={`mc-btn${!micOn ? ' mc-btn--off' : ''}`}
            onClick={() => toggleMic()}
            disabled={micPending}
            title={`마이크 ${micOn ? '끄기' : '켜기'} (Ctrl+D)`}
            aria-label={`마이크 ${micOn ? '끄기' : '켜기'}`}
            aria-pressed={micOn}
          >
            <Mic muted={!micOn} />
            <span className="mc-btn__label">{micOn ? '마이크 끄기' : '마이크 켜기'}</span>
          </button>
          <DeviceDropdown kind="audioinput" label="마이크" />
        </div>

        {/* 카메라 */}
        <div className="mc-btn-group">
          <button
            type="button"
            className={`mc-btn${!camOn ? ' mc-btn--off' : ''}`}
            onClick={() => toggleCam()}
            disabled={camPending}
            title={`카메라 ${camOn ? '끄기' : '켜기'} (Ctrl+E)`}
            aria-label={`카메라 ${camOn ? '끄기' : '켜기'}`}
            aria-pressed={camOn}
          >
            <Cam muted={!camOn} />
            <span className="mc-btn__label">{camOn ? '카메라 끄기' : '카메라 켜기'}</span>
          </button>
          <DeviceDropdown kind="videoinput" label="카메라" />
        </div>

        {/* 화면 공유 */}
        <button
          type="button"
          className={`mc-btn${screenOn ? ' mc-btn--active' : ''}`}
          onClick={() => toggleScreen()}
          disabled={screenPending}
          title={screenOn ? '화면 공유 중지' : '화면 공유'}
          aria-label={screenOn ? '화면 공유 중지' : '화면 공유'}
          aria-pressed={screenOn}
        >
          <Share active={screenOn} />
          <span className="mc-btn__label">{screenOn ? '공유 중지' : '화면 공유'}</span>
        </button>

        {/* 스피커 선택 (지원 시) */}
        {supportsSinkId && (
          <div className="mc-btn-group">
            <span className="mc-btn mc-btn--label-only" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
              </svg>
              <span className="mc-btn__label">스피커</span>
            </span>
            <DeviceDropdown kind="audiooutput" label="스피커" />
          </div>
        )}
      </div>

      <div className="mc-bar__right">
        {/* 채팅 */}
        {onChatToggle && (
          <button
            type="button"
            className={`mc-btn${chatOpen ? ' mc-btn--active' : ''}`}
            onClick={onChatToggle}
            title={chatOpen ? '채팅 닫기' : '채팅 열기'}
            aria-label={chatOpen ? '채팅 닫기' : '채팅 열기'}
            aria-pressed={chatOpen}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
            </svg>
            <span className="mc-btn__label">채팅</span>
          </button>
        )}

        {/* 최소화 */}
        <button
          type="button"
          className="mc-btn"
          onClick={onMinimize}
          title="최소화"
          aria-label="회의 화면 최소화"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M6 19h12v2H6z"/>
          </svg>
          <span className="mc-btn__label">최소화</span>
        </button>

        {/* 나가기 */}
        <button
          type="button"
          className="mc-btn mc-btn--leave"
          onClick={onLeave}
          title="회의실 나가기"
          aria-label="회의실 나가기"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
          </svg>
          <span className="mc-btn__label">나가기</span>
        </button>
      </div>
    </div>
  );
});
