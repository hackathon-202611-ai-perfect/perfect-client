// 아바타 렌더링 상수. (부위별 픽셀 좌표는 도트 그림 데이터라 parts/* 안에 그대로 둔다)
/** 걷기 프레임 1/3 에서 상체가 올라가는 픽셀 수 */
export const WALK_BOB_PX = -1;
/** 렌더링 결과 캐시 최대 개수 (외형×방향×프레임) */
export const FRAME_CACHE_LIMIT = 600;
/** 미리보기 걷기 애니메이션 프레임 간격(ms) */
export const PREVIEW_FRAME_MS = 160;
/** 미리보기 자동 회전 간격(ms) */
export const PREVIEW_ROTATE_MS = 1800;
