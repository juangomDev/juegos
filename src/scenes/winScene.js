// Responsabilidad: overlay de victoria sobre GameScene.
// Recibe onRestart para reiniciar la partida antes de quitarse de la pila.

import { WIDTH, HEIGHT, FONT } from '../config.js';
import { Scene } from './scene.js';

export class WinScene extends Scene {
  constructor({ manager, onRestart }) {
    super({ blocking: true });
    this.manager = manager;
    this.onRestart = onRestart;

    this.addLayer((ctx) => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.title;
      ctx.fillText('¡Ganaste!', WIDTH / 2, HEIGHT / 2 - 6);

      ctx.font = FONT.body;
      ctx.fillText('Pulsa R o Espacio para reiniciar', WIDTH / 2, HEIGHT / 2 + 22);
    });
  }

  update(keyboard) {
    if (keyboard.restartPressed || keyboard.jumpPressed) {
      keyboard.restartPressed = false;
      keyboard.jumpPressed = false;
      this.onRestart();
      this.manager.pop();
    }
  }
}
