// Phaser.Game 생성 헬퍼. React(useOfficeSession)에서 호출하고 언마운트 시 destroy(true).
import Phaser from 'phaser';
import { GAME_BG_COLOR } from './constants';
import { OfficeScene, type OfficeSceneDeps } from './scenes/OfficeScene';

export function createGame(parent: HTMLElement, deps: OfficeSceneDeps): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: GAME_BG_COLOR,
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: parent.clientWidth || window.innerWidth,
      height: parent.clientHeight || window.innerHeight,
    },
    input: { mouse: { preventDefaultWheel: true } },
    audio: { noAudio: true },
    banner: false,
    scene: [new OfficeScene(deps)],
  });
}
