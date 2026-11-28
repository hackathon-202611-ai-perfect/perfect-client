// 외형(Appearance)별 스프라이트시트 텍스처와 방향별 걷기 애니메이션을 만들어 캐시한다.
import Phaser from 'phaser';
import type { Appearance, Direction } from '@office/shared';
import { DIRECTIONS, FRAMES_PER_DIR, FRAME_H, FRAME_W, appearanceKey, buildAvatarSheet, buildSittingSheet, sittingKey } from '../../avatar/renderAvatar';
import { WALK_FPS } from '../constants';

export const walkAnimKey = (texKey: string, dir: Direction) => `${texKey}__walk_${dir}`;
export const idleFrame = (dir: Direction) => DIRECTIONS.indexOf(dir) * FRAMES_PER_DIR;
export const sittingFrame = (dir: Direction) => DIRECTIONS.indexOf(dir);

/** 텍스처 키 반환. 없으면 캔버스로 시트를 만들고 애니메이션도 등록 */
export function ensureAvatarTexture(scene: Phaser.Scene, a: Appearance): string {
  const key = appearanceKey(a);
  if (!scene.textures.exists(key)) {
    const sheet = buildAvatarSheet(a);
    // addSpriteSheet 는 런타임에 캔버스도 받는다 (타입 선언은 이미지만 명시)
    scene.textures.addSpriteSheet(key, sheet as unknown as HTMLImageElement, {
      frameWidth: FRAME_W,
      frameHeight: FRAME_H,
    });
  }
  DIRECTIONS.forEach((dir, row) => {
    const animKey = walkAnimKey(key, dir);
    if (scene.anims.exists(animKey)) return;
    scene.anims.create({
      key: animKey,
      frames: scene.anims.generateFrameNumbers(key, {
        start: row * FRAMES_PER_DIR,
        end: row * FRAMES_PER_DIR + FRAMES_PER_DIR - 1,
      }),
      frameRate: WALK_FPS,
      repeat: -1,
    });
  });
  return key;
}

/** 앉기 텍스처 키 반환. 없으면 캔버스로 시트를 만듦 (방향당 1프레임) */
export function ensureSittingTexture(scene: Phaser.Scene, a: Appearance): string {
  const key = sittingKey(a);
  if (!scene.textures.exists(key)) {
    const sheet = buildSittingSheet(a);
    scene.textures.addSpriteSheet(key, sheet as unknown as HTMLImageElement, {
      frameWidth: FRAME_W,
      frameHeight: FRAME_H,
    });
  }
  return key;
}
