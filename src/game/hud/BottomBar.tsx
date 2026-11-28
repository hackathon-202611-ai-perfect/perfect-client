// 하단 HUD: 초대 링크 복사 / 아바타 변경 / 나가기 / 줌 버튼 / 조작 안내.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ZOOM_MAX, ZOOM_MIN } from '../constants';

interface Props {
  mapId: string;
  zoom: number;
  onZoomStep: (d: number) => void;
  coins: number;
  questOpen: boolean;
  onQuestToggle: () => void;
  onInstructClick?: () => void;
  onChecklistClick?: () => void;
  checklistOpen?: boolean;
  onAnnouncementClick?: () => void;
  canAnnounce?: boolean;
  onClockOut?: () => void;
  isMember?: boolean;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // http(비보안) 환경 대비 대체 방법
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export function BottomBar({ mapId, zoom, onZoomStep, coins, questOpen, onQuestToggle, onInstructClick, onChecklistClick, checklistOpen, onAnnouncementClick, canAnnounce, onClockOut, isMember }: Props) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const invite = async () => {
    const ok = await copyText(`${window.location.origin}/join/${mapId}`);
    setCopied(ok ? 'ok' : 'fail');
  };

  return (
    <div className="office-bottom">
      <div className="office-panel office-actions">
        <button type="button" className="office-btn office-btn--primary" onClick={invite}>
          {copied === 'ok' ? '복사됨!' : copied === 'fail' ? '복사 실패' : '초대 링크 복사'}
        </button>
        <button
          type="button"
          className={`office-btn office-btn--quest${questOpen ? ' is-active' : ''}`}
          onClick={onQuestToggle}
        >
          퀘스트
        </button>
        <span className="office-coins-badge">💰 {coins}</span>
        {onInstructClick && (
          <button type="button" className="office-btn" onClick={onInstructClick}>📋 업무 지시</button>
        )}
        {onChecklistClick && (
          <button
            type="button"
            className={`office-btn${checklistOpen ? ' office-btn--primary' : ''}`}
            onClick={onChecklistClick}
          >
            ✅ 내 할 일
          </button>
        )}
        {canAnnounce && onAnnouncementClick && (
          <button type="button" className="office-btn" onClick={onAnnouncementClick}>📢 전체공지</button>
        )}
        <button type="button" className="office-btn" onClick={() => navigate(`/join/${mapId}`)}>아바타 변경</button>
        {isMember && onClockOut && (
          <button type="button" className="office-btn office-btn--primary" onClick={onClockOut} aria-label="퇴근">🌙 퇴근</button>
        )}
        <button type="button" className="office-btn office-btn--danger" onClick={() => navigate('/')}>나가기</button>
      </div>
      <div className="office-panel office-zoom">
        <button type="button" className="office-btn office-btn--icon" onClick={() => onZoomStep(-1)} disabled={zoom <= ZOOM_MIN} aria-label="축소">−</button>
        <span className="office-zoom__value">{zoom.toFixed(1)}x</span>
        <button type="button" className="office-btn office-btn--icon" onClick={() => onZoomStep(1)} disabled={zoom >= ZOOM_MAX} aria-label="확대">+</button>
      </div>
      <div className="office-hint">
        <span className="office-hint--desktop">방향키 / WASD 로 이동 · 클릭한 곳으로 걷기 · 휠로 확대/축소</span>
        <span className="office-hint--touch">화면을 탭하면 그곳으로 걸어가요</span>
      </div>
    </div>
  );
}
