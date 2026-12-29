// Responsabilidad: pantalla de fin cuando el jugador se queda sin vidas.

import { WIDTH, HEIGHT, FONT } from '../config.js';
import { Scene } from './scene.js';
import type { KeyboardState } from '../input/keyboard.js';
import type { SceneManager } from '../core/sceneManager.js';

export class GameOverScene extends Scene {
  manager: SceneManager;
  onRestart: () => void;
  onSelectLevel: () => void;

  constructor({
    manager,
    coins,
    totalCoins,
    onRestart,
    onSelectLevel,
  }: {
    manager: SceneManager;
    coins: number;
    totalCoins: number;
    onRestart: () => void;
    onSelectLevel: () => void;
  }) {
    super({ blocking: true });
    this.manager = manager;
    this.onRestart = onRestart;
    this.onSelectLevel = onSelectLevel;

    this.addLayer((ctx) => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.winTitle;
      ctx.fillText('Fin del juego', WIDTH / 2, HEIGHT / 2 - 44);

      ctx.font = FONT.winBody;
      ctx.fillText(
        `Monedas: ${coins}/${totalCoins}`,
        WIDTH / 2,
        HEIGHT / 2 + 12
      );
      ctx.fillText(
        'R/Espacio: volver a intentar · Enter: niveles',
        WIDTH / 2,
        HEIGHT / 2 + 56
      );
    });
  }

  update(keyboard: KeyboardState): void {
    if (keyboard.startPressed) {
      keyboard.startPressed = false;
      this.onSelectLevel();
      return;
    }

    if (keyboard.restartPressed || keyboard.jumpPressed) {
      keyboard.restartPressed = false;
      keyboard.jumpPressed = false;
      this.onRestart();
      this.manager.pop();
    }
  }
}
