import Phaser from 'phaser';
import { CampusScene } from './CampusScene';

export function startGame(parent: HTMLElement) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#0a0810',
    pixelArt: true,
    scale: { mode: Phaser.Scale.RESIZE, width: parent.clientWidth, height: parent.clientHeight },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
    input: { keyboard: { target: window } },
    scene: [CampusScene],
    banner: false,
  });
}
