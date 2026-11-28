// 회의실 안에 있을 때 화면 상단에 뜨는 안내 배너: 카메라·마이크·LiveKit 연결 상태를 문구에 반영한다.
import type { MediaStatus } from '../media/useMeetingMedia';
import type { RoomConnectionStatus } from '../media/useMeetingRoom';

interface MeetingBannerProps {
  cameraStatus: MediaStatus;
  micStatus: MediaStatus;
  roomStatus?: RoomConnectionStatus;
  roomError?: string | null;
}

function resolveRoomMessage(roomStatus: RoomConnectionStatus, roomError: string | null): string | null {
  if (roomStatus === 'failed') return roomError ?? '회의 서버에 연결할 수 없습니다';
  if (roomStatus === 'reconnecting') return '회의 서버 재연결 중...';
  if (roomStatus === 'disconnected') return '회의 연결이 끊겼습니다';
  return null;
}

function resolveBannerMessage(cam: MediaStatus, mic: MediaStatus): string {
  // 음소거 우선
  if (mic === 'muted') return '마이크가 음소거 중입니다';
  // 둘 다 꺼짐(off)
  if (cam === 'off' && mic === 'off') return '카메라·마이크가 꺼져 있습니다';
  if (cam === 'off') return '카메라가 꺼져 있습니다';
  // 둘 다 켜짐
  if (cam === 'on' && mic === 'on') return '카메라·마이크가 켜졌습니다';
  // 하나만 켜짐
  if (cam === 'on') return '카메라가 켜졌습니다';
  if (mic === 'on') return '마이크가 켜졌습니다';
  // 요청 중
  if (cam === 'requesting' || mic === 'requesting') return '미디어를 켜는 중입니다';
  // 에러
  if (cam === 'denied' || mic === 'denied') return '미디어 권한이 거부되었습니다';
  if (cam === 'no-device' || mic === 'no-device') return '미디어 장치를 찾을 수 없습니다';
  if (cam === 'in-use' || mic === 'in-use') return '미디어 장치를 다른 앱이 사용 중입니다';
  if (cam === 'unsupported' || mic === 'unsupported') return '미디어를 사용할 수 없습니다';
  return '';
}

export function MeetingBanner({ cameraStatus, micStatus, roomStatus = 'idle', roomError = null }: MeetingBannerProps) {
  const roomMessage = resolveRoomMessage(roomStatus, roomError);
  const mediaMessage = resolveBannerMessage(cameraStatus, micStatus);
  const message = roomMessage ?? mediaMessage;
  return (
    <div className="office-banner" role="status">
      <strong>회의실</strong>
      {message ? ` — ${message}` : ''}
    </div>
  );
}
