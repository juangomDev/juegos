// Responsabilidad: overlay semitransparente de pausa sobre GameScene.
// Al pulsar Esc/P se quita de la pila y la partida continúa exactamente igual.

import { FONT } from '../config.js';
import { Scene } from '../../../engine/index.js';

export class PauseScene extends Scene {
  onRestart: () => void;
  onSelectLevel: () => void;

  constructor({
    onRestart,
    onSelectLevel,
  }: {
    onRestart: () => void;
    onSelectLevel: () => void;
  }) {
    super({ blocking: true });
    this.onRestart = onRestart;
    this.onSelectLevel = onSelectLevel;

    this.addLayer((ctx) => {
      const w = this.engine.viewportWidth;
      const h = this.engine.viewportHeight;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.title;
      ctx.fillText('PAUSA', w / 2, h / 2 - 6);

      ctx.font = FONT.body;
      ctx.fillText(
        'Esc/P: continuar · R: reiniciar · Enter: niveles',
        w / 2,
        h / 2 + 22
      );
    });
  }

  update(_dt: number): void {
    const input = this.engine.input;
    const scenes = this.engine.scenes;

    if (input.wasPressed('pause')) {
      scenes.pop();
      return;
    }

    if (input.wasPressed('restart')) {
      this.onRestart();
      scenes.pop();
      return;
    }

    if (input.wasPressed('start')) {
      this.onSelectLevel();
    }
  }
}
