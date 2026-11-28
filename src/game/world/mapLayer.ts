// 맵 전체를 하나의 캔버스 텍스처로 그려 Phaser Image 로 올린다. map:updated 시(회전만 바뀌어도) 전체를 다시 그림.
import Phaser from 'phaser';
import { TILE_SIZE, rotationAt, tileAt, type OfficeMap } from '@office/shared';
import { DEPTH_MAP } from '../constants';
import { drawTile } from './tileTextures';

let mapVersion = 0;

export class MapLayer {
  private image?: Phaser.GameObjects.Image;
  private textureKey?: string;

  constructor(private scene: Phaser.Scene) {}

  render(map: OfficeMap): void {
    this.destroy();
    const w = map.width * TILE_SIZE;
    const h = map.height * TILE_SIZE;
    const key = `office_map_${++mapVersion}`;
    const tex = this.scene.textures.createCanvas(key, w, h);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    for (let gy = 0; gy < map.height; gy++) {
      for (let gx = 0; gx < map.width; gx++) {
        const kind = tileAt(map, gx, gy);
        drawTile(ctx, kind, gx * TILE_SIZE, gy * TILE_SIZE, TILE_SIZE, gx, gy, {
          belowIsWall: tileAt(map, gx, gy + 1) === 'wall',
          rotation: rotationAt(map, gx, gy),
        });
      }
    }
    tex.refresh();
    this.textureKey = key;
    this.image = this.scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(DEPTH_MAP);
  }

  destroy(): void {
    this.image?.destroy();
    this.image = undefined;
    if (this.textureKey && this.scene.textures.exists(this.textureKey)) this.scene.textures.remove(this.textureKey);
    this.textureKey = undefined;
  }
}
