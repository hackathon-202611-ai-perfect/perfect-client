// desk 타일마다 의자를 별도 Phaser Graphics 오브젝트로 그린다.
import Phaser from 'phaser';
import { TILE_SIZE, tileAt, rotationAt, type OfficeMap, type Rotation } from '@office/shared';
import { DEPTH_AVATAR_BASE } from '../constants';

const CHAIR_SEAT = 0x3b4160;
const CHAIR_BACK = 0x262b40;
const CHAIR_HIGHLIGHT = 0x4c5878;

interface ChairInfo {
  gx: number;
  gy: number;
  rotation: Rotation;
  graphics: Phaser.GameObjects.Graphics;
}

export class ChairLayer {
  private chairs: ChairInfo[] = [];

  constructor(private scene: Phaser.Scene) {}

  render(map: OfficeMap): void {
    this.destroy();
    for (let gy = 0; gy < map.height; gy++) {
      for (let gx = 0; gx < map.width; gx++) {
        if (tileAt(map, gx, gy) !== 'desk') continue;
        const rot = rotationAt(map, gx, gy);
        this.addChair(gx, gy, rot);
      }
    }
  }

  private addChair(gx: number, gy: number, rotation: Rotation): void {
    const g = this.scene.add.graphics();
    const px = gx * TILE_SIZE;
    const py = gy * TILE_SIZE;
    const p = TILE_SIZE / 32;
    const pos = chairPixelPos(px, py, p, rotation);

    g.fillStyle(CHAIR_BACK);
    g.fillRect(pos.backX, pos.backY, pos.backW, pos.backH);
    g.fillStyle(CHAIR_SEAT);
    g.fillRect(pos.seatX, pos.seatY, pos.seatW, pos.seatH);
    g.fillStyle(CHAIR_HIGHLIGHT, 0.4);
    g.fillRect(pos.seatX + p, pos.seatY + p, pos.seatW - 2 * p, p);

    const chairCenterY = pos.seatY + pos.seatH / 2;
    g.setDepth(DEPTH_AVATAR_BASE + chairCenterY - 1);

    this.chairs.push({ gx, gy, rotation, graphics: g });
  }

  destroy(): void {
    this.chairs.forEach((c) => c.graphics.destroy());
    this.chairs = [];
  }
}

function chairPixelPos(px: number, py: number, p: number, rotation: Rotation) {
  switch (rotation) {
    case 0:
      return {
        seatX: px + 11 * p, seatY: py + 23 * p, seatW: 10 * p, seatH: 5 * p,
        backX: px + 10 * p, backY: py + 28 * p, backW: 12 * p, backH: 3 * p,
      };
    case 1:
      return {
        seatX: px + 23 * p, seatY: py + 11 * p, seatW: 5 * p, seatH: 10 * p,
        backX: px + 28 * p, backY: py + 10 * p, backW: 3 * p, backH: 12 * p,
      };
    case 2:
      return {
        seatX: px + 11 * p, seatY: py + 4 * p, seatW: 10 * p, seatH: 5 * p,
        backX: px + 10 * p, backY: py + 1 * p, backW: 12 * p, backH: 3 * p,
      };
    case 3:
      return {
        seatX: px + 4 * p, seatY: py + 11 * p, seatW: 5 * p, seatH: 10 * p,
        backX: px + 1 * p, backY: py + 10 * p, backW: 3 * p, backH: 12 * p,
      };
  }
}

/** desk 타일의 의자 중심 좌표(px)를 반환한다 */
export function chairCenterAt(map: OfficeMap, deskGx: number, deskGy: number): { x: number; y: number } {
  const rot = rotationAt(map, deskGx, deskGy);
  const px = deskGx * TILE_SIZE;
  const py = deskGy * TILE_SIZE;
  const p = TILE_SIZE / 32;
  const pos = chairPixelPos(px, py, p, rot);
  return { x: pos.seatX + pos.seatW / 2, y: pos.seatY + pos.seatH / 2 };
}

/** 플레이어 발 위치에서 가장 가까운 desk 타일의 의자 좌표를 반환 */
export function nearestChairCenter(map: OfficeMap, footX: number, footY: number): { x: number; y: number } | null {
  const gx = Math.floor(footX / TILE_SIZE);
  const gy = Math.floor(footY / TILE_SIZE);
  const around: Array<[number, number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  for (const [dx, dy] of around) {
    const tx = gx + dx;
    const ty = gy + dy;
    if (tileAt(map, tx, ty) !== 'desk') continue;
    const c = chairCenterAt(map, tx, ty);
    const dist = (c.x - footX) ** 2 + (c.y - footY) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  return best;
}
