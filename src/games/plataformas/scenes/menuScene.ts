// Responsabilidad: pantalla de inicio.
// No conoce GameScene: recibe un callback onStart que main.ts conecta.

import { FONT } from '../config.js';
import { Scene } from '../../../engine/index.js';

export class MenuScene extends Scene {
  onStart: () => void;

  constructor({ onStart }: { onStart: () => void }) {
    super({ blocking: true });
    this.onStart = onStart;

    this.addLayer((ctx) => {
      const w = this.engine.viewportWidth;
      const h = this.engine.viewportHeight;
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(0, 0, w, h);
    });

    this.addLayer((ctx) => {
      const w = this.engine.viewportWidth;
      const h = this.engine.viewportHeight;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.title;
      ctx.fillText('JUEGO DE PLATAFORMAS', w / 2, h / 2 - 88);

      ctx.font = FONT.body;
      ctx.fillText('Pulsa ENTER para elegir nivel', w / 2, h / 2 + 8);
      ctx.fillText(
        '← → mover · Espacio saltar · Esc pausa',
        w / 2,
        h / 2 + 58
      );
    });
  }

  update(_dt: number): void {
    if (this.engine.input.wasPressed('start')) {
      this.onStart();
    }
  }
}
