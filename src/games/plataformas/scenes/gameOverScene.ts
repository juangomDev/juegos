// Responsabilidad: pantalla de fin cuando el jugador se queda sin vidas.

import { FONT } from '../config.js';
import { Scene } from '../../../engine/index.js';

export class GameOverScene extends Scene {
  onRestart: () => void;
  onSelectLevel: () => void;

  constructor({
    coins,
    totalCoins,
    onRestart,
    onSelectLevel,
  }: {
    coins: number;
    totalCoins: number;
    onRestart: () => void;
    onSelectLevel: () => void;
  }) {
    super({ blocking: true });
    this.onRestart = onRestart;
    this.onSelectLevel = onSelectLevel;

    this.addLayer((ctx) => {
      const w = this.engine.viewportWidth;
      const h = this.engine.viewportHeight;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.winTitle;
      ctx.fillText('Fin del juego', w / 2, h / 2 - 44);

      ctx.font = FONT.winBody;
      ctx.fillText(
        `Monedas: ${coins}/${totalCoins}`,
        w / 2,
        h / 2 + 12
      );
      ctx.fillText(
        'R/Espacio: volver a intentar · Enter: niveles',
        w / 2,
        h / 2 + 56
      );
    });
  }

  update(_dt: number): void {
    const input = this.engine.input;
    const scenes = this.engine.scenes;

    if (input.wasPressed('start')) {
      this.onSelectLevel();
      return;
    }

    if (input.wasPressed('restart') || input.wasPressed('jump')) {
      this.onRestart();
      scenes.pop();
    }
  }
}
