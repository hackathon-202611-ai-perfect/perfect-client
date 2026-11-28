// 방향 + 걷기 프레임 → 부위별 그리기에 쓰는 자세 정보.
import type { Direction } from '@office/shared';
import { WALK_BOB_PX } from '../constants';

export interface Pose {
  dir: Direction;
  /** 0=서기, 1/3=다리 교차, 2=중간 */
  frame: number;
  /** 상체(머리·몸통·팔) 세로 오프셋 */
  bob: number;
}

export function makePose(dir: Direction, frame: number): Pose {
  const f = ((frame % 4) + 4) % 4;
  return { dir, frame: f, bob: f === 1 || f === 3 ? WALK_BOB_PX : 0 };
}
