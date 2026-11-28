// 실행 취소/다시 실행 스택. 스냅샷은 불변 배열이라 그대로 보관한다.
import type { Rotation, TileKind } from '@office/shared';
import { HISTORY_LIMIT } from './constants';

/** 에디터 문서의 편집 가능한 부분. rotations 는 tiles 와 같은 길이(회전 불가 타일은 0) */
export interface Snapshot {
  width: number;
  height: number;
  tiles: TileKind[];
  rotations: Rotation[];
}

export class History {
  private past: Snapshot[] = [];
  private future: Snapshot[] = [];

  /** 변경 직전 상태를 기록 */
  push(before: Snapshot) {
    this.past.push(before);
    if (this.past.length > HISTORY_LIMIT) this.past.shift();
    this.future = [];
  }

  undo(current: Snapshot): Snapshot | null {
    const prev = this.past.pop();
    if (!prev) return null;
    this.future.push(current);
    return prev;
  }

  redo(current: Snapshot): Snapshot | null {
    const next = this.future.pop();
    if (!next) return null;
    this.past.push(current);
    return next;
  }

  clear() {
    this.past = [];
    this.future = [];
  }

  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }
}
