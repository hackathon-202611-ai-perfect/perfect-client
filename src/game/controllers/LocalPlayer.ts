// 내 아바타: 입력 → 충돌 이동 → 구역 계산 → 서버 전송(최대 15Hz, 멈출 때 한 번 moving:false).
import Phaser from 'phaser';
import { TILE_SIZE, type Direction, type OfficeMap, type PlayerState, type SitInfo, type ZoneKind } from '@office/shared';
import type { Bus } from '../bus';
import { MOVE_SPEED, NET_SEND_INTERVAL_MS, TAP_ARRIVE_DIST } from '../constants';
import { Avatar } from '../entities/Avatar';
import type { OfficeSocket } from '../net/socket';
import { nearestChairInfo } from '../world/chairLayer';
import { isBlocked, moveWithCollision } from '../world/collision';
import { zoneAt } from '../world/zones';
import { KeyboardInput, directionFrom } from './input';

interface SentState {
  x: number;
  y: number;
  dir: Direction;
  moving: boolean;
  at: number;
}

export class LocalPlayer {
  readonly avatar: Avatar;
  private input: KeyboardInput;
  private tapTarget: { x: number; y: number } | null = null;
  private sent: SentState;
  private zone: ZoneKind;
  private sitting = false;
  private preSitPos: { x: number; y: number } | null = null;

  constructor(
    scene: Phaser.Scene,
    self: PlayerState,
    private socket: OfficeSocket,
    private bus: Bus,
    private getMap: () => OfficeMap,
  ) {
    this.avatar = new Avatar(scene, self.x, self.y, {
      nickname: self.nickname,
      appearance: self.appearance,
      dir: self.dir,
      zone: self.zone,
      isSelf: true,
    });
    this.input = new KeyboardInput(scene);
    this.sent = { x: self.x, y: self.y, dir: self.dir, moving: false, at: 0 };
    this.zone = self.zone;
    this.refreshZone(true);
  }

  get x() { return this.avatar.x; }
  get y() { return this.avatar.y; }

  /** 탭/클릭한 지점으로 직선 이동 시작 */
  walkTo(x: number, y: number): void {
    this.tapTarget = { x, y };
  }

  update(deltaMs: number, now: number): void {
    if (this.input.spaceJustPressed()) {
      if (this.sitting) {
        this.socket.emit('player:sit', null, () => {});
        this.sitting = false;
        this.bus.emit('self:sit', false);
        window.dispatchEvent(new CustomEvent('office:sit', { detail: false }));
        this.avatar.setSitting(false);
        if (this.preSitPos) {
          this.avatar.setFoot(this.preSitPos.x, this.preSitPos.y);
          this.preSitPos = null;
        }
      } else if (this.zone === 'desk') {
        const chair = nearestChairInfo(this.getMap(), this.x, this.y);
        if (chair) {
          const info: SitInfo = { deskGx: chair.deskGx, deskGy: chair.deskGy, seatX: chair.x, seatY: chair.y, dir: chair.faceDir };
          this.socket.emit('player:sit', info, (ok: boolean) => {
            if (!ok) return;
            this.sitting = true;
            this.tapTarget = null;
            this.preSitPos = { x: this.x, y: this.y };
            this.bus.emit('self:sit', true);
            window.dispatchEvent(new CustomEvent('office:sit', { detail: true }));
            this.avatar.setMotion(chair.faceDir, false);
            this.avatar.setSitting(true);
            this.avatar.setFoot(chair.x, chair.y);
          });
        }
      }
    }

    // 앉아 있으면 이동 불가
    if (this.sitting) {
      this.sendIfNeeded(now, false);
      return;
    }

    const dt = Math.min(deltaMs, 100) / 1000;
    let { x: vx, y: vy } = this.input.vector();
    if (vx !== 0 || vy !== 0) this.tapTarget = null;
    else if (this.tapTarget) {
      const dx = this.tapTarget.x - this.x;
      const dy = this.tapTarget.y - this.y;
      if (Math.hypot(dx, dy) <= TAP_ARRIVE_DIST) this.tapTarget = null;
      else { vx = dx; vy = dy; }
    }

    let moved = false;
    let dir = this.avatar.dir;
    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy); // 대각선 정규화
      let step = MOVE_SPEED * dt;
      if (this.tapTarget) step = Math.min(step, len);
      dir = directionFrom(vx, vy, dir);
      const next = moveWithCollision(this.getMap(), this.x, this.y, (vx / len) * step, (vy / len) * step);
      moved = next.x !== this.x || next.y !== this.y;
      if (moved) this.avatar.setFoot(next.x, next.y);
      else this.tapTarget = null; // 막히면 탭 이동 취소
    }
    this.avatar.setMotion(dir, moved);
    this.refreshZone(false);
    this.sendIfNeeded(now, moved);
  }

  /** 서버 지정 위치나 spawn 으로 순간이동 (즉시 전송) */
  teleport(x: number, y: number): void {
    this.tapTarget = null;
    this.avatar.setFoot(x, y);
    this.avatar.setMotion(this.avatar.dir, false);
    this.send(performance.now(), false);
    this.refreshZone(false);
  }

  /** 맵이 바뀌어 지금 자리가 막혔는지 */
  isStuck(): boolean {
    return isBlocked(this.getMap(), this.x, this.y);
  }

  /** 재접속 후 서버가 알고 있는 구역이 초기화됐으므로 다시 보냄 */
  resyncZone(): void {
    this.refreshZone(true);
  }

  private refreshZone(force: boolean): void {
    const z = zoneAt(this.getMap(), this.x, this.y);
    if (!force && z === this.zone) return;
    this.zone = z;
    this.socket.emit('player:zone', z);
    this.bus.emit('self:zone', z);
  }

  private sendIfNeeded(now: number, moving: boolean): void {
    const s = this.sent;
    // 멈춤 패킷도 간격을 지킨다 — 서버가 과도한 빈도(>30Hz)를 버리면 상대 화면에서 계속 걷게 됨
    if (now - s.at < NET_SEND_INTERVAL_MS) return;
    if (moving) {
      const changed = !s.moving || s.dir !== this.avatar.dir || s.x !== this.x || s.y !== this.y;
      if (changed) this.send(now, true);
    } else if (s.moving || s.dir !== this.avatar.dir) {
      this.send(now, false); // 멈춤(또는 제자리 방향 전환)은 한 번만
    }
  }

  private send(now: number, moving: boolean): void {
    const payload = { x: Math.round(this.x * 10) / 10, y: Math.round(this.y * 10) / 10, dir: this.avatar.dir, moving };
    this.socket.emit('player:move', payload);
    this.sent = { x: this.x, y: this.y, dir: payload.dir, moving, at: now };
  }
}
