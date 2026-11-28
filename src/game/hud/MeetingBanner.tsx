// 회의실 안에 있을 때 화면 상단에 뜨는 안내 배너: 카메라 상태를 문구에 반영한다.
import type { CameraStatus } from '../media/useMeetingCamera';

interface MeetingBannerProps {
  cameraStatus: CameraStatus;
}

const CAMERA_MESSAGES: Record<CameraStatus, string> = {
  idle: '',
  requesting: '카메라를 켜는 중입니다',
  on: '카메라가 켜졌습니다',
  denied: '카메라 권한이 거부되었습니다',
  'no-device': '카메라를 찾을 수 없습니다',
  'in-use': '카메라를 다른 앱이 사용 중입니다',
  unsupported: '카메라를 사용할 수 없습니다',
};

export function MeetingBanner({ cameraStatus }: MeetingBannerProps) {
  const message = CAMERA_MESSAGES[cameraStatus];
  return (
    <div className="office-banner" role="status">
      <strong>회의실</strong>
      {message ? ` — ${message}` : ''}
    </div>
  );
}
