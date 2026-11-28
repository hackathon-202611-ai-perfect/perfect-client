// 키보드(방향키 + WASD) 입력을 이동 벡터로 바꾼다. HTML 입력창에 포커스가 있으면 무시.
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

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (!kb) return;
    const K = Phaser.Input.Keyboard.KeyCodes;
    // enableCapture=false: 브라우저 기본 동작(입력창 커서 이동 등)을 막지 않음
    this.keys = kb.addKeys(
      { up: K.UP, down: K.DOWN, left: K.LEFT, right: K.RIGHT, w: K.W, a: K.A, s: K.S, d: K.D, space: K.SPACE },
      false,
    ) as KeyMap;
  }

  /** -1..1 정수 벡터 (정규화 전) */
  vector(): { x: number; y: number } {
    const k = this.keys;
    if (!k || isTypingInDom()) return { x: 0, y: 0 };
    const x = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
    const y = (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0);
    return { x, y };
  }

  /** 이번 프레임에 스페이스바를 막 눌렀는지 (isTypingInDom 이면 무시) */
  spaceJustPressed(): boolean {
    if (!this.keys || isTypingInDom()) return false;
    return Phaser.Input.Keyboard.JustDown(this.keys.space);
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
