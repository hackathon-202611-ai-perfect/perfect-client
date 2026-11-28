// 오피스 씬: 맵 렌더 + 내 아바타/다른 접속자 + 카메라/줌 + 소켓 이벤트 처리.
import Phaser from 'phaser';
import { TILE_SIZE, type OfficeMap, type ServerToClientEvents } from '@office/shared';
import type { Bus, JoinOk } from '../bus';
import { CAMERA_LERP, ZOOM_DEFAULT, ZOOM_MAX, ZOOM_MIN, ZOOM_STEP } from '../constants';
import { LocalPlayer } from '../controllers/LocalPlayer';
import { RemotePlayers } from '../controllers/RemotePlayers';
import type { OfficeSocket } from '../net/socket';
import { findSpawnPoint } from '../world/collision';
import { DeliveryNPC } from '../entities/DeliveryNPC';
import { ChairLayer } from '../world/chairLayer';
import { MapLayer } from '../world/mapLayer';

export interface OfficeSceneDeps {
  socket: OfficeSocket;
  bus: Bus;
  session: JoinOk;
}

export class OfficeScene extends Phaser.Scene {
  private map!: OfficeMap;
  private mapLayer!: MapLayer;
  private chairLayer!: ChairLayer;
  private local!: LocalPlayer;
  private remotes!: RemotePlayers;
  private zoom = ZOOM_DEFAULT;
  private cleanups: Array<() => void> = [];

  constructor(private deps: OfficeSceneDeps) {
    super('office');
  }

  create(): void {
    const { session, socket, bus } = this.deps;
    this.map = session.map;
    this.mapLayer = new MapLayer(this);
    this.chairLayer = new ChairLayer(this);
    this.remotes = new RemotePlayers(this);
    this.local = new LocalPlayer(this, session.self, socket, bus, () => this.map);
    this.applyMap(session.map);
    session.players.forEach((p) => p.id !== session.self.id && this.remotes.add(p));
    this.local.avatar.setActivity(session.self.activity?.label ?? null);

    const cam = this.cameras.main;
    cam.setRoundPixels(true);
    cam.startFollow(this.local.avatar, true, CAMERA_LERP, CAMERA_LERP);
    this.setZoom(ZOOM_DEFAULT);

    this.bindSocket();
    this.bindBus();
    this.bindPointer();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.teardown());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.teardown());
  }

  update(_time: number, delta: number): void {
    this.local.update(delta, performance.now());
    this.remotes.update(delta);
  }

  /** 맵 그리기 + 카메라/월드 범위 갱신 */
  private applyMap(map: OfficeMap): void {
    this.map = map;
    this.mapLayer.render(map);
    this.chairLayer.render(map);
    this.cameras.main.setBounds(0, 0, map.width * TILE_SIZE, map.height * TILE_SIZE);
  }

  private setZoom(z: number): void {
    this.zoom = Phaser.Math.Clamp(Math.round(z / ZOOM_STEP) * ZOOM_STEP, ZOOM_MIN, ZOOM_MAX);
    this.cameras.main.setZoom(this.zoom);
    this.deps.bus.emit('zoom:changed', this.zoom);
  }

  private bindSocket(): void {
    const { socket } = this.deps;
    const isMe = (id: string) => id === socket.id;
    const on = <E extends keyof ServerToClientEvents>(ev: E, fn: ServerToClientEvents[E]) => {
      // socket.io 의 제네릭 리스너 타입이 너무 복잡해 여기서만 단언
      const s = socket as unknown as { on: (e: string, f: unknown) => void; off: (e: string, f: unknown) => void };
      s.on(ev, fn);
      this.cleanups.push(() => s.off(ev, fn));
    };
    on('player:joined', (p) => !isMe(p.id) && this.remotes.add(p));
    on('player:moved', (p) => !isMe(p.id) && this.remotes.move(p));
    on('player:zone', ({ id, zone }) => !isMe(id) && this.remotes.setZone(id, zone));
    on('player:sit', ({ id, sit }) => !isMe(id) && this.remotes.setSit(id, sit));
    on('player:left', ({ id }) => this.remotes.remove(id));
    on('player:activity', ({ id, activity }) => {
      const label = activity?.label ?? null;
      if (isMe(id)) this.local.avatar.setActivity(label);
      else this.remotes.setActivity(id, label);
    });
    on('map:updated', (map) => {
      this.applyMap(map);
      if (this.local.isStuck()) {
        const p = findSpawnPoint(map);
        this.local.teleport(p.x, p.y);
      }
      // 서버는 map:updated 직전에 모든 zone 을 null 로 초기화하므로, 순간이동 여부와 상관없이 항상 다시 보낸다
      // map 이 바뀌면 meeting 배치가 달라질 수 있으므로 허가도 초기화
      this.local.resyncZone();
      this.deps.bus.emit('input:freeze', false);
    });
  }

  private bindBus(): void {
    const { bus } = this.deps;
    this.cleanups.push(
      bus.on('zoom:step', (d) => this.setZoom(this.zoom + d * ZOOM_STEP)),
      bus.on('go:restroom', () => {
        const idx = this.map.tiles.indexOf('restroom');
        if (idx === -1) return;
        const gx = idx % this.map.width;
        const gy = Math.floor(idx / this.map.width);
        this.local.walkTo(gx * TILE_SIZE + TILE_SIZE / 2, gy * TILE_SIZE + TILE_SIZE / 2);
      }),
      bus.on('go:meeting', () => {
        const idx = this.map.tiles.indexOf('meeting');
        if (idx === -1) return;
        const gx = idx % this.map.width;
        const gy = Math.floor(idx / this.map.width);
        this.local.walkTo(gx * TILE_SIZE + TILE_SIZE / 2, gy * TILE_SIZE + TILE_SIZE / 2);
      }),
      bus.on('task:delivery', ({ senderName, taskCount }) => {
        const cam = this.cameras.main;
        // 카메라 화면 중앙(화면 좌표 → 월드 좌표)에서 살짝 아래
        const wx = cam.scrollX + cam.width / 2;
        const wy = cam.scrollY + cam.height * 0.55;
        new DeliveryNPC(this, wx, wy, senderName, taskCount);
      }),
      bus.on('session:reset', (s) => {
        this.applyMap(s.map);
        this.remotes.clear();
        s.players.forEach((p) => p.id !== s.self.id && this.remotes.add(p));
        this.local.teleport(s.self.x, s.self.y);
        this.local.avatar.setActivity(s.self.activity?.label ?? null);
        this.local.resyncZone();
        bus.emit('input:freeze', false);
      }),
    );
  }

  /** 휠 줌 + 탭/클릭한 지점으로 걷기 */
  private bindPointer(): void {
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => {
      if (dy !== 0) this.setZoom(this.zoom + (dy > 0 ? -ZOOM_STEP : ZOOM_STEP));
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.button !== 0) return;
      this.local.walkTo(p.worldX, p.worldY);
    });
  }

  private teardown(): void {
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
  }
}
