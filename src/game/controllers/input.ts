// 키보드(방향키 + WASD) 입력을 이동 벡터로 바꾼다. HTML 입력창에 포커스가 있으면 무시.
// Phaser keyboard를 주로 쓰되, Safari 등에서 Phaser가 키보드 이벤트를 못 받는 경우
// DOM 리스너로 완전히 대체한다.
import Phaser from 'phaser';
import type { Direction } from '@office/shared';

type KeyMap = Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'space', Phaser.Input.Keyboard.Key>;

/** 지금 사용자가 HTML 입력 요소에 타이핑 중인지 */
export function isTypingInDom(): boolean {
  const el = document.activeElement as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export class KeyboardInput {
  private keys?: KeyMap;

  // DOM fallback state
  private domKeys = new Set<string>();
  private domSpaceDown = false;
  private domSpaceConsumed = false;
  private cleanupDom?: () => void;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (kb) {
      const K = Phaser.Input.Keyboard.KeyCodes;
      this.keys = kb.addKeys(
        { up: K.UP, down: K.DOWN, left: K.LEFT, right: K.RIGHT, w: K.W, a: K.A, s: K.S, d: K.D, space: K.SPACE },
        false,
      ) as KeyMap;
    }

    // DOM fallback — 항상 등록 (Phaser keyboard 유무와 무관)
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingInDom()) return;
      const code = e.code || e.key;
      this.domKeys.add(code);
      if (code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (!this.domSpaceDown) {
          this.domSpaceDown = true;
          this.domSpaceConsumed = false;
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code || e.key;
      this.domKeys.delete(code);
      if (code === 'Space' || e.key === ' ') {
        this.domSpaceDown = false;
        this.domSpaceConsumed = false;
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);

    const removeDom = () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
    this.cleanupDom = removeDom;
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, removeDom);
    scene.events.once(Phaser.Scenes.Events.DESTROY, removeDom);
  }

  private domKeyDown(code: string): boolean {
    return this.domKeys.has(code);
  }

  /** -1..1 정수 벡터 (정규화 전) */
  vector(): { x: number; y: number } {
    if (isTypingInDom()) return { x: 0, y: 0 };
    const k = this.keys;
    // Phaser keyboard 사용 가능하면 그것 우선
    if (k) {
      const x = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
      const y = (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0);
      if (x !== 0 || y !== 0) return { x, y };
    }
    // DOM fallback
    const x = (this.domKeyDown('ArrowRight') || this.domKeyDown('KeyD') ? 1 : 0)
            - (this.domKeyDown('ArrowLeft') || this.domKeyDown('KeyA') ? 1 : 0);
    const y = (this.domKeyDown('ArrowDown') || this.domKeyDown('KeyS') ? 1 : 0)
            - (this.domKeyDown('ArrowUp') || this.domKeyDown('KeyW') ? 1 : 0);
    return { x, y };
  }

  /** 이번 프레임에 스페이스바를 막 눌렀는지 (isTypingInDom 이면 무시) */
  spaceJustPressed(): boolean {
    if (isTypingInDom()) return false;
    // Phaser 내장 감지
    if (this.keys && Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      this.domSpaceConsumed = true;
      return true;
    }
    // DOM 폴백 (Safari)
    if (this.domSpaceDown && !this.domSpaceConsumed) {
      this.domSpaceConsumed = true;
      return true;
    }
    return false;
  }
}

/** 이동 벡터 → 바라보는 방향. 대각선이면 현재 방향을 최대한 유지 */
export function directionFrom(vx: number, vy: number, current: Direction): Direction {
  const h: Direction | null = vx > 0 ? 'right' : vx < 0 ? 'left' : null;
  const v: Direction | null = vy > 0 ? 'down' : vy < 0 ? 'up' : null;
  if (h && v) {
    if (current === h || current === v) return current;
    return Math.abs(vx) >= Math.abs(vy) ? h : v;
  }
  return h ?? v ?? current;
}
