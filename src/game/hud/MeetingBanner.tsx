// 회의실 안에 있을 때 화면 상단에 뜨는 안내 배너.
export function MeetingBanner() {
  return (
    <div className="office-banner" role="status">
      <strong>회의실</strong> — (마이크/카메라는 이후 단계에서 연결됩니다)
    </div>
  );
}
