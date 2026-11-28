// desk 타일마다 의자를 별도 Phaser Graphics 오브젝트로 그린다.
// 좌석은 아바타 아래, 등받이는 아바타 위에 배치하여 "의자에 앉은" 연출.
import Phaser from 'phaser';
import { TILE_SIZE, tileAt, rotationAt, type Direction, type OfficeMap, type Rotation } from '@office/shared';
import { DEPTH_AVATAR_BASE } from '../constants';

const CHAIR_SEAT = 0x3b4160;
const CHAIR_BACK = 0x262b40;
const CHAIR_HIGHLIGHT = 0x4c5878;

interface ChairInfo {
  gx: number;
  gy: number;
  rotation: Rotation;
  seat: Phaser.GameObjects.Graphics;
  back: Phaser.GameObjects.Graphics;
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
    const px = gx * TILE_SIZE;
    const py = gy * TILE_SIZE;
    const p = TILE_SIZE / 32;
    const pos = chairPixelPos(px, py, p, rotation);

    // 좌석: 아바타보다 뒤 (depth 낮게)
    const seat = this.scene.add.graphics();
    seat.fillStyle(CHAIR_SEAT);
    seat.fillRect(pos.seatX, pos.seatY, pos.seatW, pos.seatH);
    seat.fillStyle(CHAIR_HIGHLIGHT, 0.4);
    seat.fillRect(pos.seatX + p, pos.seatY + p, pos.seatW - 2 * p, p);
    const chairCenterY = pos.seatY + pos.seatH / 2;
    seat.setDepth(DEPTH_AVATAR_BASE + chairCenterY - 2);

    // 등받이: 아바타보다 앞 (depth 높게)
    const back = this.scene.add.graphics();
    back.fillStyle(CHAIR_BACK);
    back.fillRect(pos.backX, pos.backY, pos.backW, pos.backH);
    back.setDepth(DEPTH_AVATAR_BASE + chairCenterY + 2);

    this.chairs.push({ gx, gy, rotation, seat, back });
  }

  destroy(): void {
    this.chairs.forEach((c) => {
      c.seat.destroy();
      c.back.destroy();
    });
    this.chairs = [];
  }
}

function chairPixelPos(px: number, py: number, p: number, rotation: Rotation) {
  switch (rotation) {
    case 0:
      return {
        seatX: px + 8 * p, seatY: py + 21 * p, seatW: 16 * p, seatH: 7 * p,
        backX: px + 7 * p, backY: py + 28 * p, backW: 18 * p, backH: 4 * p,
      };
    case 1:
      return {
        seatX: px + 4 * p, seatY: py + 8 * p, seatW: 7 * p, seatH: 16 * p,
        backX: px + 0 * p, backY: py + 7 * p, backW: 4 * p, backH: 18 * p,
      };
    case 2:
      return {
        seatX: px + 8 * p, seatY: py + 4 * p, seatW: 16 * p, seatH: 7 * p,
        backX: px + 7 * p, backY: py + 0 * p, backW: 18 * p, backH: 4 * p,
      };
    case 3:
      return {
        seatX: px + 21 * p, seatY: py + 8 * p, seatW: 7 * p, seatH: 16 * p,
        backX: px + 28 * p, backY: py + 7 * p, backW: 4 * p, backH: 18 * p,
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

/** desk rotation → 모니터를 바라보는 방향 */
const ROTATION_TO_FACE_DIR: Record<Rotation, Direction> = {
  0: 'up',
  1: 'right',
  2: 'down',
  3: 'left',
};

/** 플레이어 발 위치에서 가장 가까운 desk 의자 좌표 + 바라볼 방향 + desk 그리드 좌표를 반환 */
export function nearestChairInfo(
  map: OfficeMap,
  footX: number,
  footY: number,
): { x: number; y: number; faceDir: Direction; deskGx: number; deskGy: number } | null {
  const gx = Math.floor(footX / TILE_SIZE);
  const gy = Math.floor(footY / TILE_SIZE);
  const around: Array<[number, number]> = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  let best: { x: number; y: number; faceDir: Direction; deskGx: number; deskGy: number } | null = null;
  let bestDist = Infinity;
  for (const [dx, dy] of around) {
    const tx = gx + dx;
    const ty = gy + dy;
    if (tileAt(map, tx, ty) !== 'desk') continue;
    const c = chairCenterAt(map, tx, ty);
    const rot = rotationAt(map, tx, ty);
    const dist = (c.x - footX) ** 2 + (c.y - footY) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = { ...c, faceDir: ROTATION_TO_FACE_DIR[rot], deskGx: tx, deskGy: ty };
    }
  }
  return best;
}
