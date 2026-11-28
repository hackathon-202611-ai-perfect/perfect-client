// 게임(오피스 접속) 전역 상수 모음 — 매직 넘버는 여기에.
import { TILE_SIZE } from '@office/shared';

/** 내 아바타 이동 속도 (px/s) */
export const MOVE_SPEED = 140;
/** 발 충돌 박스 (발 중앙 기준, 위쪽으로 FOOT_BOX_H 만큼) */
export const FOOT_BOX_W = 16;
export const FOOT_BOX_H = 8;

/** 네트워크 전송 최대 빈도 */
export const NET_SEND_HZ = 15;
export const NET_SEND_INTERVAL_MS = 1000 / NET_SEND_HZ;

/** 원격 플레이어 보간 속도 (클수록 빨리 따라감) */
export const REMOTE_LERP_RATE = 12;
/** 이 거리(px) 이상 벌어지면 보간 없이 순간이동 */
export const REMOTE_SNAP_DIST = TILE_SIZE * 4;

/** 카메라 줌 */
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 3;
export const ZOOM_DEFAULT = 2;
export const ZOOM_STEP = 0.5;
export const CAMERA_LERP = 0.2;

/** 걷기 애니메이션 프레임레이트 */
export const WALK_FPS = 8;

/** 터치/클릭 이동: 목표에 이 거리(px) 이내면 도착 */
export const TAP_ARRIVE_DIST = 3;

/** depth 계층 */
export const DEPTH_MAP = 0;
export const DEPTH_AVATAR_BASE = 100;

/** 상태 점 색 */
export const STATUS_COLOR_MEETING = 0x4f8bff;
export const STATUS_COLOR_DEFAULT = 0x3ccf91;
export const STATUS_COLOR_IDLE = 0x555566;

/** 닉네임 라벨 */
export const LABEL_FONT_SIZE = 10;
export const LABEL_RESOLUTION = 3;

/** 빈 화면 배경색 */
export const GAME_BG_COLOR = '#0b0d17';

/** 소켓 join 응답 대기 시간 */
export const JOIN_TIMEOUT_MS = 8000;
