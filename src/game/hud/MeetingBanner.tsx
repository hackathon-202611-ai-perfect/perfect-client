// 회의실 안에 있을 때 화면 상단에 뜨는 안내 배너.
interface MeetingBannerProps {
  onJoinClick: () => void;
}

export function MeetingBanner({ onJoinClick }: MeetingBannerProps) {
  return (
    <div className="office-banner" role="status">
      <strong>회의실</strong>
      <button className="office-banner__join" onClick={onJoinClick} type="button">
        화상회의 입장
      </button>
    </div>
  );
}
