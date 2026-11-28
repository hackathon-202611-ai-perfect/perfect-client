// 화면 위 아바타 한 명: 그림자 + 스프라이트 + 닉네임 라벨 + 상태 점 + 화면 썸네일. 발 기준 좌표, y-정렬 depth.
import Phaser from 'phaser';
import type { Appearance, Direction, ZoneKind } from '@office/shared';
import { FRAME_H } from '../../avatar/renderAvatar';
import {
  DEPTH_AVATAR_BASE,
  LABEL_FONT_SIZE,
  LABEL_RESOLUTION,
  STATUS_COLOR_DEFAULT,
  STATUS_COLOR_IDLE,
  STATUS_COLOR_MEETING,
} from '../constants';
import { ensureAvatarTexture, ensureSittingTexture, idleFrame, sittingFrame, walkAnimKey } from './avatarTexture';

const THUMB_W = 80;
const THUMB_H = 45;
const THUMB_BORDER = 2;
const THUMB_RADIUS = 4;

export interface AvatarOptions {
  nickname: string;
  appearance: Appearance;
  dir: Direction;
  zone: ZoneKind;
  isSelf: boolean;
  onThumbClick?: () => void;
}

export class Avatar extends Phaser.GameObjects.Container {
  private sprite: Phaser.GameObjects.Sprite;
  private label: Phaser.GameObjects.Text;
  private dot?: Phaser.GameObjects.Arc;
  private thumbContainer?: Phaser.GameObjects.Container;
  private thumbImage?: Phaser.GameObjects.Image;
  private currentThumbKey: string | null = null;
  private thumbSeq = 0;
  private onThumbClick?: () => void;
  private texKey: string;
  private sitTexKey: string | null = null;
  private appearance: Appearance;
  private isSitting = false;
  private currentZone: ZoneKind = null;
  dir: Direction;
  moving = false;

  constructor(scene: Phaser.Scene, x: number, y: number, opts: AvatarOptions) {
    super(scene, x, y);
    this.dir = opts.dir;
    this.appearance = opts.appearance;
    this.onThumbClick = opts.onThumbClick;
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

  setSitting(sitting: boolean): void {
    if (sitting === this.isSitting) return;
    this.isSitting = sitting;
    this.updateDot(this.currentZone, sitting);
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

  /** 화면 공유 썸네일을 머리 위에 표시. null 이면 숨김 */
  setScreenFrame(base64Jpeg: string | null): void {
    if (!base64Jpeg) {
      this.thumbContainer?.destroy();
      this.thumbContainer = undefined;
      this.thumbImage = undefined;
      if (this.currentThumbKey) {
        this.scene.textures.remove(this.currentThumbKey);
        this.currentThumbKey = null;
      }
      return;
    }

    const seq = ++this.thumbSeq;
    const texKey = `screen_${this.texKey}_${seq}`;

    const img = new Image();
    img.onload = () => {
      if (this.thumbSeq !== seq || !this.scene) return;

      if (this.currentThumbKey) {
        this.scene.textures.remove(this.currentThumbKey);
      }
      this.currentThumbKey = texKey;
      this.scene.textures.addImage(texKey, img);

      if (!this.thumbContainer) {
        const bg = this.scene.add.graphics();
        bg.fillStyle(0x1a1a2e, 0.9);
        bg.fillRoundedRect(
          -(THUMB_W + THUMB_BORDER * 2) / 2,
          -(THUMB_H + THUMB_BORDER * 2),
          THUMB_W + THUMB_BORDER * 2,
          THUMB_H + THUMB_BORDER * 2,
          THUMB_RADIUS,
        );
        // 꼬리 삼각형
        bg.fillTriangle(-4, 0, 4, 0, 0, 4);

        this.thumbImage = this.scene.add.image(0, -(THUMB_H / 2 + THUMB_BORDER), texKey);
        this.thumbImage.setDisplaySize(THUMB_W, THUMB_H);

        const top = this.label.y - this.label.height - 6;
        this.thumbContainer = this.scene.add.container(0, top, [bg, this.thumbImage]);
        this.add(this.thumbContainer);

        if (this.onThumbClick) {
          const hitZone = this.scene.add.zone(0, -(THUMB_H / 2 + THUMB_BORDER), THUMB_W + THUMB_BORDER * 2, THUMB_H + THUMB_BORDER * 2)
            .setOrigin(0.5, 0.5)
            .setInteractive({ useHandCursor: true });
          hitZone.on('pointerdown', (p: Phaser.Input.Pointer) => {
            p.event.stopPropagation();
            this.onThumbClick?.();
          });
          this.thumbContainer.add(hitZone);
        }
      } else if (this.thumbImage) {
        this.thumbImage.setTexture(texKey);
        this.thumbImage.setDisplaySize(THUMB_W, THUMB_H);
      }
    };
    img.src = `data:image/jpeg;base64,${base64Jpeg}`;
  }

  setZone(zone: ZoneKind): void {
    this.currentZone = zone;
    this.updateDot(zone, this.isSitting);
  }

  private updateDot(zone: ZoneKind, sitting: boolean): void {
    const color = zone === 'meeting' ? STATUS_COLOR_MEETING
      : (zone === 'desk' && sitting) ? STATUS_COLOR_DEFAULT
      : zone === 'restroom' ? STATUS_COLOR_DEFAULT
      : STATUS_COLOR_IDLE;
    this.dot?.setFillStyle(color);
  }

  setFoot(x: number, y: number): void {
    this.setPosition(x, y);
    this.syncDepth();
  }

  private syncDepth(): void {
    this.setDepth(DEPTH_AVATAR_BASE + this.y);
  }

  private layoutDot(): void {
    if (!this.dot) return;
    this.dot.setPosition(-this.label.width / 2 - 4, this.label.y - this.label.height / 2);
  }
}
