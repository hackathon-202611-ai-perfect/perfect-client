// 저장 성공 후 보여주는 초대 링크 패널: 링크 복사 + 입장하기
import CopyButton from '../../components/CopyButton';

interface Props {
  mapId: string;
  onEnter: () => void;
  onClose: () => void;
}

export const inviteUrl = (mapId: string) => `${window.location.origin}/join/${mapId}`;

export default function InvitePanel({ mapId, onEnter, onClose }: Props) {
  const url = inviteUrl(mapId);
  return (
    <div className="invite-panel" role="status">
      <div className="invite-head">
        <strong>✓ 저장했어요! 링크로 팀원을 초대하세요</strong>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="닫기">×</button>
      </div>
      <div className="invite-row">
        <input className="input invite-url" readOnly value={url} onFocus={(e) => e.target.select()} />
        <CopyButton text={url} label="초대 링크 복사" />
        <button type="button" className="btn btn-primary" onClick={onEnter}>입장하기</button>
      </div>
    </div>
  );
}
