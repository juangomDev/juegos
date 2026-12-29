// Responsabilidad: overlay de victoria sobre GameScene.
// Recibe onRestart para reiniciar la partida antes de quitarse de la pila.

import { WIDTH, HEIGHT, FONT } from '../config.js';
import { Scene } from './scene.js';
import type { KeyboardState } from '../input/keyboard.js';
import type { SceneManager } from '../core/sceneManager.js';

export class WinScene extends Scene {
  manager: SceneManager;
  onRestart: () => void;
  onContinue: () => void;
  onSelectLevel: () => void;

  constructor({
    manager,
    levelName,
    coins,
    totalCoins,
    onRestart,
    onContinue,
    onSelectLevel,
    hasNextLevel,
  }: {
    manager: SceneManager;
    levelName: string;
    coins: number;
    totalCoins: number;
    onRestart: () => void;
    onContinue: () => void;
    onSelectLevel: () => void;
    hasNextLevel: boolean;
  }) {
    super({ blocking: true });
    this.manager = manager;
    this.onRestart = onRestart;
    this.onContinue = onContinue;
    this.onSelectLevel = onSelectLevel;

    this.addLayer((ctx) => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.winTitle;
      ctx.fillText(`${levelName} completado`, WIDTH / 2, HEIGHT / 2 - 52);

      ctx.font = FONT.winBody;
      ctx.fillText(
        `Monedas: ${coins}/${totalCoins}`,
        WIDTH / 2,
        HEIGHT / 2 + 10
      );
      ctx.fillText(
        hasNextLevel
          ? 'Enter: siguiente · R/Espacio: repetir · Esc: niveles'
          : 'Enter: niveles · R/Espacio: repetir',
        WIDTH / 2,
        HEIGHT / 2 + 56
      );
    });
  }

  update(keyboard: KeyboardState): void {
    if (keyboard.startPressed) {
      keyboard.startPressed = false;
      this.onContinue();
      return;
    }

    if (keyboard.pausePressed) {
      keyboard.pausePressed = false;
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
