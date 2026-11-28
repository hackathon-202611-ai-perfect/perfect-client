// 회의실 입장 전 장치 점검 팝업 — PreJoin 컴포넌트를 감싸는 오버레이 모달.
// 카메라·마이크 미리보기, 장치 선택, 입장·취소를 제공한다.
// 주의: PreJoin 에 넘기는 객체·함수는 반드시 메모이즈할 것 — 레퍼런스가 바뀌면 카메라 트랙 재시작됨.
import { memo, useMemo, useCallback } from 'react';
import { PreJoin } from '@livekit/components-react';
import type { LocalUserChoices } from '@livekit/components-react';
import '@livekit/components-styles';
import './PreJoinModal.css';

interface PreJoinModalProps {
  nickname: string;
  onJoin: (choices: LocalUserChoices) => void;
  onCancel: () => void;
}

export const PreJoinModal = memo(function PreJoinModal({ nickname, onJoin, onCancel }: PreJoinModalProps) {
  const defaults = useMemo<Partial<LocalUserChoices>>(
    () => ({ username: nickname, videoEnabled: true, audioEnabled: true }),
    [nickname],
  );

  const handleError = useCallback((err: Error) => {
    console.warn('[PreJoin] 장치 오류:', err.message);
  }, []);

  const handleSubmit = useCallback((choices: LocalUserChoices) => {
    console.info('[PreJoin] 입장', {
      audio: choices.audioEnabled,
      audioDeviceId: choices.audioDeviceId || '(기본)',
      video: choices.videoEnabled,
      videoDeviceId: choices.videoDeviceId || '(기본)',
    });
    onJoin(choices);
  }, [onJoin]);

  return (
    <div className="prejoin-overlay">
      <div className="prejoin-modal">
        <div className="prejoin-modal__header">
          <h2 className="prejoin-modal__title">회의실 입장</h2>
          <button className="prejoin-modal__close" onClick={onCancel} type="button" aria-label="닫기">✕</button>
        </div>
        <PreJoin
          defaults={defaults}
          joinLabel="입장"
          micLabel="마이크"
          camLabel="카메라"
          userLabel="닉네임"
          persistUserChoices={false}
          onSubmit={handleSubmit}
          onError={handleError}
        />
      </div>
    </div>
  );
});
