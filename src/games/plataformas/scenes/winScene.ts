// Responsabilidad: overlay de victoria sobre GameScene.
// Recibe onRestart para reiniciar la partida antes de quitarse de la pila.

import { FONT } from '../config.js';
import { Scene } from '../../../engine/index.js';

export class WinScene extends Scene {
  onRestart: () => void;
  onContinue: () => void;
  onSelectLevel: () => void;

  constructor({
    levelName,
    coins,
    totalCoins,
    onRestart,
    onContinue,
    onSelectLevel,
    hasNextLevel,
  }: {
    levelName: string;
    coins: number;
    totalCoins: number;
    onRestart: () => void;
    onContinue: () => void;
    onSelectLevel: () => void;
    hasNextLevel: boolean;
  }) {
    super({ blocking: true });
    this.onRestart = onRestart;
    this.onContinue = onContinue;
    this.onSelectLevel = onSelectLevel;

    this.addLayer((ctx) => {
      const w = this.engine.viewportWidth;
      const h = this.engine.viewportHeight;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.winTitle;
      ctx.fillText(`${levelName} completado`, w / 2, h / 2 - 52);

      ctx.font = FONT.winBody;
      if (!hasNextLevel) {
        ctx.fillStyle = '#ffd166';
        ctx.fillText('¡Juego completado!', w / 2, h / 2 + 10);
        ctx.fillStyle = '#ffffff';
      }

      ctx.fillText(
        `Monedas: ${coins}/${totalCoins}`,
        w / 2,
        !hasNextLevel ? h / 2 + 50 : h / 2 + 10
      );
      ctx.fillText(
        hasNextLevel
          ? 'Enter: siguiente · R/Espacio: repetir · Esc: niveles'
          : 'Enter: niveles · R/Espacio: repetir',
        w / 2,
        !hasNextLevel ? h / 2 + 92 : h / 2 + 56
      );
    });
  }

  update(_dt: number): void {
    const input = this.engine.input;
    const scenes = this.engine.scenes;

    if (input.wasPressed('start')) {
      this.onContinue();
      return;
    }

    if (input.wasPressed('pause')) {
      this.onSelectLevel();
      return;
    }

    if (input.wasPressed('restart') || input.wasPressed('jump')) {
      this.onRestart();
      scenes.pop();
    }
  }
}
