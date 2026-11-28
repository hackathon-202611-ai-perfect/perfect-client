// 업무 배달 NPC: 화면 가장자리에서 등장 → 텍스트 팝업 → 사라지는 연출.
// Phaser Container: 아이콘 스프라이트(placeholder) + 닉네임 라벨 + 말풍선
import Phaser from 'phaser';
import { DEPTH_AVATAR_BASE } from '../constants';

const WALK_DURATION_MS = 1200;
const PAUSE_MS = 2200;
const FADE_MS = 400;

export class DeliveryNPC {
  private container: Phaser.GameObjects.Container;
  private label: Phaser.GameObjects.Text;
  private bubble: Phaser.GameObjects.Text;
  private body: Phaser.GameObjects.Arc;
  private icon: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, toX: number, toY: number, senderName: string, taskCount: number) {
    const startX = toX < scene.scale.width / 2 ? -32 : scene.scale.width + 32;
    const startY = toY;

    this.body = scene.add.circle(0, -16, 14, 0x6c8cff, 0.9).setStrokeStyle(2, 0xffffff, 0.6);
    this.icon = scene.add
      .text(0, -16, '📦', { fontSize: '14px' })
      .setOrigin(0.5, 0.5);

    this.label = scene.add
      .text(0, 4, senderName, {
        fontFamily: "'Pretendard','Apple SD Gothic Neo',system-ui,sans-serif",
        fontSize: '10px',
        color: '#ffe28a',
        backgroundColor: 'rgba(15,18,32,0.75)',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 0)
      .setResolution(3);

    const msgLines = [`${senderName}`, `+${taskCount}개 업무 도착!`];
    this.bubble = scene.add
      .text(0, -44, msgLines.join('\n'), {
        fontFamily: "'Pretendard','Apple SD Gothic Neo',system-ui,sans-serif",
        fontSize: '11px',
        color: '#e2e8f0',
        backgroundColor: 'rgba(13,16,40,0.92)',
        padding: { x: 8, y: 5 },
        align: 'center',
        lineSpacing: 3,
      })
      .setOrigin(0.5, 1)
      .setResolution(3);

    this.container = scene.add.container(startX, startY, [this.body, this.icon, this.label, this.bubble]);
    this.container.setDepth(DEPTH_AVATAR_BASE + 9999);

    this.play(scene, startX, toX);
  }

  private play(scene: Phaser.Scene, startX: number, toX: number): void {
    // 걸어 들어오기
    scene.tweens.add({
      targets: this.container,
      x: toX,
      duration: WALK_DURATION_MS,
      ease: 'Sine.easeOut',
      onComplete: () => {
        // 도착 bounce
        scene.tweens.add({
          targets: this.container,
          y: this.container.y - 10,
          duration: 160,
          yoyo: true,
          ease: 'Sine.easeInOut',
        });
        // 잠시 대기 후 페이드아웃
        scene.time.delayedCall(PAUSE_MS, () => {
          scene.tweens.add({
            targets: this.container,
            alpha: 0,
            x: startX,
            duration: FADE_MS,
            ease: 'Sine.easeIn',
            onComplete: () => this.destroy(),
          });
        });
      },
    });
  }

  destroy(): void {
    this.container.destroy();
  }
}
