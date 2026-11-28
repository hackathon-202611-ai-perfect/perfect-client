// 다른 접속자들: 받은 위치로 부드럽게 보간(lerp)하고 moving 플래그로 걷기 애니메이션.
import Phaser from 'phaser';
import type { MovedPayload, PlayerState, SitInfo, ZoneKind } from '@office/shared';
import { REMOTE_LERP_RATE, REMOTE_SNAP_DIST } from '../constants';
import type { Bus } from '../bus';
import { Avatar } from '../entities/Avatar';

interface Remote {
  avatar: Avatar;
  tx: number;
  ty: number;
}

export class RemotePlayers {
  private players = new Map<string, Remote>();

  constructor(private scene: Phaser.Scene, private bus?: Bus) {}

  add(p: PlayerState): void {
    this.remove(p.id);
    const avatar = new Avatar(this.scene, p.x, p.y, {
      nickname: p.nickname,
      appearance: p.appearance,
      dir: p.dir,
      zone: p.zone,
      isSelf: false,
      onThumbClick: () => this.bus?.emit('screen:view', p.id),
    });
    avatar.setMotion(p.dir, p.moving);
    if (p.sit) this.applySit(avatar, p.sit);
    avatar.setScreenFrame(p.screenFrame ?? null);
    this.players.set(p.id, { avatar, tx: p.x, ty: p.y });
  }

  move(p: MovedPayload): void {
    const r = this.players.get(p.id);
    if (!r) return;
    r.tx = p.x;
    r.ty = p.y;
    r.avatar.setMotion(p.dir, p.moving);
  }

  setZone(id: string, zone: ZoneKind): void {
    this.players.get(id)?.avatar.setZone(zone);
  }

  setScreenFrame(id: string, frame: string | null): void {
    this.players.get(id)?.avatar.setScreenFrame(frame);
  }

  setSit(id: string, sit: SitInfo | null): void {
    const r = this.players.get(id);
    if (!r) return;
    if (sit) {
      this.applySit(r.avatar, sit);
    } else {
      r.avatar.setSitting(false);
    }
  }

  private applySit(avatar: Avatar, sit: SitInfo): void {
    avatar.setMotion(sit.dir, false);
    avatar.setSitting(true);
    avatar.setFoot(sit.seatX, sit.seatY);
  }

  remove(id: string): void {
    this.players.get(id)?.avatar.destroy();
    this.players.delete(id);
  }

  clear(): void {
    this.players.forEach((r) => r.avatar.destroy());
    this.players.clear();
  }

  update(deltaMs: number): void {
    const k = 1 - Math.exp(-REMOTE_LERP_RATE * (deltaMs / 1000));
    this.players.forEach((r) => {
      const { x, y } = r.avatar;
      const dx = r.tx - x;
      const dy = r.ty - y;
      if (dx === 0 && dy === 0) return;
      if (Math.hypot(dx, dy) > REMOTE_SNAP_DIST || Math.hypot(dx, dy) < 0.05) r.avatar.setFoot(r.tx, r.ty);
      else r.avatar.setFoot(x + dx * k, y + dy * k);
    });
  }
}
