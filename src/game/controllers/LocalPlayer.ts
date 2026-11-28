// 내 아바타: 입력 → 충돌 이동 → 구역 계산 → 서버 전송(최대 15Hz, 멈출 때 한 번 moving:false).
// 회의실 입장 게이트: admitted=false 이면 meeting 타일이 막힘. 경계에서 멈추고 bus 'meeting:knock' 발행.
import Phaser from 'phaser';
import { TILE_SIZE, type Direction, type OfficeMap, type PlayerState, type SitInfo, type ZoneKind } from '@office/shared';
import type { Bus } from '../bus';
import { MOVE_SPEED, NET_SEND_INTERVAL_MS, TAP_ARRIVE_DIST } from '../constants';
import { Avatar } from '../entities/Avatar';
import type { OfficeSocket } from '../net/socket';
import { nearestChairInfo } from '../world/chairLayer';
import { isBlocked } from '../world/collision';
import { zoneAt } from '../world/zones';
import { applyMeetingGate, findNearestExit } from '../world/meetingGate';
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
  private pendingChair: { deskGx: number; deskGy: number; x: number; y: number; faceDir: Direction } | null = null;

  /** meeting 타일 입장 허가 여부 */
  private admitted = false;
  /** 연속 프레임에서 knock 한 번만 — 이동 성공 시 초기화 */
  private knocked = false;
  /** 입력 동결 — PreJoin 팝업이 열려 있는 동안 */
  private frozen = false;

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
    // 재접속 시 이미 meeting zone 에 있으면 admitted 초기화 — 재진입 필요
    this.admitted = false;
    this.refreshZone(true);

    bus.on('meeting:admit', () => {
      this.admitted = true;
      this.knocked = false;
      this.frozen = false;
      // meeting 타일로 한 칸 이동
      this.stepIntoMeeting();
    });
    bus.on('input:freeze', (freeze) => {
      this.frozen = freeze;
    });
    bus.on('meeting:leave', () => {
      this.resetAdmission();
      const exit = findNearestExit(this.getMap(), this.x, this.y);
      if (exit) this.teleport(exit.x, exit.y);
      this.refreshZone(true);
    });
    bus.on('screen:granted', () => {
      const chair = this.pendingChair;
      this.pendingChair = null;
      if (!chair) return;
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
        this.refreshZone(true);
      });
    });
    bus.on('screen:denied', () => {
      this.pendingChair = null;
    });
  }

  get x() { return this.avatar.x; }
  get y() { return this.avatar.y; }

  /** 탭/클릭한 지점으로 직선 이동 시작 */
  walkTo(x: number, y: number): void {
    if (this.frozen) return;
    this.tapTarget = { x, y };
  }

  /** meeting zone 이탈 또는 재접속 시 호출 — 허가 초기화 */
  resetAdmission(): void {
    this.admitted = false;
    this.knocked = false;
  }

  update(deltaMs: number, now: number): void {
    if (this.frozen) {
      this.sendIfNeeded(now, false);
      return;
    }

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
      } else if (zoneAt(this.getMap(), this.x, this.y) === 'desk' && !this.pendingChair) {
        const chair = nearestChairInfo(this.getMap(), this.x, this.y);
        if (chair) {
          this.pendingChair = chair;
          this.bus.emit('screen:request', { deskGx: chair.deskGx, deskGy: chair.deskGy, seatX: chair.x, seatY: chair.y, faceDir: chair.faceDir });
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
      const len = Math.hypot(vx, vy);
      let step = MOVE_SPEED * dt;
      if (this.tapTarget) step = Math.min(step, len);
      dir = directionFrom(vx, vy, dir);
      const next = this.moveGated(vx / len, vy / len, step);
      moved = next.x !== this.x || next.y !== this.y;
      if (moved) {
        this.avatar.setFoot(next.x, next.y);
        this.knocked = false; // 이동하면 다음 접촉 시 다시 knock 가능
      } else {
        this.tapTarget = null;
      }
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

  /** 재접속 후 서버가 알고 있는 구역이 초기화됐으므로 다시 보냄.
   *  meeting 안에 있으면 가장 가까운 비-meeting 타일로 탈출한다. */
  resyncZone(): void {
    this.resetAdmission();
    if (zoneAt(this.getMap(), this.x, this.y) === 'meeting') {
      const exit = findNearestExit(this.getMap(), this.x, this.y);
      if (exit) this.teleport(exit.x, exit.y);
    }
    this.refreshZone(true);
  }

  /** meeting 게이트 이동 — applyMeetingGate 에 위임 */
  private moveGated(nx: number, ny: number, step: number): { x: number; y: number } {
    const result = applyMeetingGate(
      this.getMap(),
      this.x, this.y,
      nx * step, ny * step,
      this.admitted,
      this.knocked,
    );
    if (result.shouldKnock) {
      this.knocked = true;
      this.bus.emit('meeting:knock', undefined);
    }
    return { x: result.x, y: result.y };
  }

  /** 입장 허가 후 가장 가까운 meeting 타일 중앙으로 한 칸 이동 */
  private stepIntoMeeting(): void {
    const map = this.getMap();
    let best: { x: number; y: number } | null = null;
    let bestDist = Infinity;
    for (let gy = 0; gy < map.height; gy++) {
      for (let gx = 0; gx < map.width; gx++) {
        if (map.tiles[gy * map.width + gx] === 'meeting') {
          const cx = gx * TILE_SIZE + TILE_SIZE / 2;
          const cy = gy * TILE_SIZE + TILE_SIZE - 4;
          const d = Math.hypot(cx - this.x, cy - this.y);
          if (d < bestDist) { bestDist = d; best = { x: cx, y: cy }; }
        }
      }
    }
    if (best) this.teleport(best.x, best.y);
  }

  private refreshZone(force: boolean): void {
    const z = zoneAt(this.getMap(), this.x, this.y);
    if (!force && z === this.zone) return;
    // meeting zone 이탈 시 허가 초기화
    if (this.zone === 'meeting' && z !== 'meeting') this.resetAdmission();
    this.zone = z;
    // 서버에는 desk+미착석을 null로 보내 다른 플레이어에게 '자리비움' 표시
    const serverZone = (z === 'desk' && !this.sitting) ? null : z;
    this.socket.emit('player:zone', serverZone);
    // HUD(SitHint 등)에는 raw zone 그대로
    this.bus.emit('self:zone', z);
  }

  private sendIfNeeded(now: number, moving: boolean): void {
    const s = this.sent;
    if (now - s.at < NET_SEND_INTERVAL_MS) return;
    if (moving) {
      const changed = !s.moving || s.dir !== this.avatar.dir || s.x !== this.x || s.y !== this.y;
      if (changed) this.send(now, true);
    } else if (s.moving || s.dir !== this.avatar.dir) {
      this.send(now, false);
    }
  }

  private send(now: number, moving: boolean): void {
    const payload = { x: Math.round(this.x * 10) / 10, y: Math.round(this.y * 10) / 10, dir: this.avatar.dir, moving };
    this.socket.emit('player:move', payload);
    this.sent = { x: this.x, y: this.y, dir: payload.dir, moving, at: now };
  }
}
