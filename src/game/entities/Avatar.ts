// 화면 위 아바타 한 명: 그림자 + 스프라이트 + 닉네임 라벨 + 상태 점 + 활동 말풍선. 발 기준 좌표, y-정렬 depth.
import Phaser from 'phaser';
import type { Appearance, Direction, ZoneKind } from '@office/shared';
import { FRAME_H } from '../../avatar/renderAvatar';
import {
  DEPTH_AVATAR_BASE,
  LABEL_FONT_SIZE,
  LABEL_RESOLUTION,
  STATUS_COLOR_DEFAULT,
  STATUS_COLOR_MEETING,
} from '../constants';
import { ensureAvatarTexture, ensureSittingTexture, idleFrame, sittingFrame, walkAnimKey } from './avatarTexture';

const BUBBLE_FONT_SIZE = 10;
const BUBBLE_PAD_X = 5;
const BUBBLE_PAD_Y = 2;
const BUBBLE_TAIL = 3;

export interface AvatarOptions {
  nickname: string;
  appearance: Appearance;
  dir: Direction;
  zone: ZoneKind;
  /** 내 아바타는 상태 점을 표시하지 않음 */
  isSelf: boolean;
}

export class Avatar extends Phaser.GameObjects.Container {
  private sprite: Phaser.GameObjects.Sprite;
  private label: Phaser.GameObjects.Text;
  private dot?: Phaser.GameObjects.Arc;
  private bubble?: Phaser.GameObjects.Container;
  private bubbleLabel: string | null = null;
  private texKey: string;
  private sitTexKey: string | null = null;
  private appearance: Appearance;
  private isSitting = false;
  dir: Direction;
  moving = false;

  constructor(scene: Phaser.Scene, x: number, y: number, opts: AvatarOptions) {
    super(scene, x, y);
    this.dir = opts.dir;
    this.appearance = opts.appearance;
    this.texKey = ensureAvatarTexture(scene, opts.appearance);

    const shadow = scene.add.ellipse(0, -1, 18, 6, 0x000000, 0.28);
    this.sprite = scene.add.sprite(0, 0, this.texKey, idleFrame(this.dir));
    this.sprite.setOrigin(0.5, 1 - 2 / FRAME_H);

    this.label = scene.add
      .text(0, -FRAME_H - 1, opts.nickname, {
        fontFamily: "'Pretendard', 'Apple SD Gothic Neo', system-ui, sans-serif",
        fontSize: `${LABEL_FONT_SIZE}px`,
        color: opts.isSelf ? '#ffe28a' : '#ffffff',
        backgroundColor: 'rgba(15,18,32,0.72)',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 1)
      .setResolution(LABEL_RESOLUTION);

    this.add([shadow, this.sprite, this.label]);
    if (!opts.isSelf) {
      this.dot = scene.add.circle(0, 0, 2.5, STATUS_COLOR_DEFAULT).setStrokeStyle(1, 0x0f1220);
      this.add(this.dot);
      this.setZone(opts.zone);
    }
    this.layoutDot();
    scene.add.existing(this);
    this.syncDepth();
  }

  /** 방향/이동 여부에 맞게 애니메이션 갱신 */
  setMotion(dir: Direction, moving: boolean): void {
    if (dir === this.dir && moving === this.moving) return;
    this.dir = dir;
    this.moving = moving;
    if (moving) this.sprite.play(walkAnimKey(this.texKey, dir), true);
    else {
      this.sprite.stop();
      this.sprite.setFrame(idleFrame(dir));
    }
  }

  /** 앉기/서기 모션 전환 */
  setSitting(sitting: boolean): void {
    if (sitting === this.isSitting) return;
    this.isSitting = sitting;
    if (sitting) {
      if (!this.sitTexKey) {
        this.sitTexKey = ensureSittingTexture(this.scene, this.appearance);
      }
      this.sprite.stop();
      this.sprite.setTexture(this.sitTexKey, sittingFrame(this.dir));
    } else {
      this.sprite.setTexture(this.texKey, idleFrame(this.dir));
    }
  }

  /** AI 가 분석한 화면 활동을 머리 위 말풍선으로 표시. null 이면 숨김 */
  setActivity(label: string | null): void {
    const text = label?.trim() || null;
    if (text === this.bubbleLabel) return;
    this.bubbleLabel = text;
    this.bubble?.destroy();
    this.bubble = undefined;
    if (!text) return;

    const scene = this.scene;
    const txt = scene.add
      .text(0, 0, text, {
        fontFamily: "'Pretendard', 'Apple SD Gothic Neo', system-ui, sans-serif",
        fontSize: `${BUBBLE_FONT_SIZE}px`,
        color: '#000000',
      })
      .setOrigin(0.5, 1)
      .setResolution(LABEL_RESOLUTION);
    const w = Math.ceil(txt.width) + BUBBLE_PAD_X * 2;
    const h = Math.ceil(txt.height) + BUBBLE_PAD_Y * 2;
    txt.setPosition(0, -BUBBLE_TAIL - BUBBLE_PAD_Y);

    const bg = scene.add.graphics();
    bg.fillStyle(0xffffff, 0.85);
    bg.fillRoundedRect(-w / 2, -BUBBLE_TAIL - h, w, h, Math.min(5, h / 2));
    bg.fillTriangle(-3, -BUBBLE_TAIL, 3, -BUBBLE_TAIL, 0, 0);

    // 닉네임 라벨 위쪽에 꼬리 끝이 닿도록 배치
    const top = this.label.y - this.label.height - 2;
    this.bubble = scene.add.container(0, top, [bg, txt]);
    this.add(this.bubble);
  }

  setZone(zone: ZoneKind): void {
    this.dot?.setFillStyle(zone === 'meeting' ? STATUS_COLOR_MEETING : STATUS_COLOR_DEFAULT);
  }

  setFoot(x: number, y: number): void {
    this.setPosition(x, y);
    this.syncDepth();
  }

  private syncDepth(): void {
    this.setDepth(DEPTH_AVATAR_BASE + this.y);
  }

  /** 상태 점을 라벨 왼쪽에 붙임 */
  private layoutDot(): void {
    if (!this.dot) return;
    this.dot.setPosition(-this.label.width / 2 - 4, this.label.y - this.label.height / 2);
  }
}
