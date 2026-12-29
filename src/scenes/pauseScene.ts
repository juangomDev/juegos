// Responsabilidad: overlay semitransparente de pausa sobre GameScene.
// Al pulsar Esc/P se quita de la pila y la partida continúa exactamente igual.

import { WIDTH, HEIGHT, FONT } from '../config.js';
import { Scene } from './scene.js';
import type { KeyboardState } from '../input/keyboard.js';
import type { SceneManager } from '../core/sceneManager.js';

export class PauseScene extends Scene {
  manager: SceneManager;
  onRestart: () => void;
  onSelectLevel: () => void;

  constructor({
    manager,
    onRestart,
    onSelectLevel,
  }: {
    manager: SceneManager;
    onRestart: () => void;
    onSelectLevel: () => void;
  }) {
    super({ blocking: true });
    this.manager = manager;
    this.onRestart = onRestart;
    this.onSelectLevel = onSelectLevel;

    // Capa única encima del juego: fondo oscuro + texto
    this.addLayer((ctx) => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.title;
      ctx.fillText('PAUSA', WIDTH / 2, HEIGHT / 2 - 6);

      ctx.font = FONT.body;
      ctx.fillText(
        'Esc/P: continuar · R: reiniciar · Enter: niveles',
        WIDTH / 2,
        HEIGHT / 2 + 22
      );
    });
  }

  update(keyboard: KeyboardState): void {
    if (keyboard.pausePressed) {
      keyboard.pausePressed = false;
      this.manager.pop();
      return;
    }

    if (keyboard.restartPressed) {
      keyboard.restartPressed = false;
      this.onRestart();
      this.manager.pop();
      return;
    }

    if (keyboard.startPressed) {
      keyboard.startPressed = false;
      this.onSelectLevel();
    }
  }
}
