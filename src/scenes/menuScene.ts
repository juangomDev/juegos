// Responsabilidad: pantalla de inicio.
// No conoce GameScene: recibe un callback onStart que main.ts conecta.

import { WIDTH, HEIGHT, FONT } from '../config.js';
import { Scene } from './scene.js';
import type { KeyboardState } from '../input/keyboard.js';

export class MenuScene extends Scene {
  onStart: () => void;

  constructor({ onStart }: { onStart: () => void }) {
    super({ blocking: true });
    this.onStart = onStart;

    // Capas: fondo -> textos
    this.addLayer((ctx) => {
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    });

    this.addLayer((ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = FONT.title;
      ctx.fillText('JUEGO DE PLATAFORMAS', WIDTH / 2, HEIGHT / 2 - 88);

      ctx.font = FONT.body;
      ctx.fillText('Pulsa ENTER para elegir nivel', WIDTH / 2, HEIGHT / 2 + 8);
      ctx.fillText(
        '← → mover · Espacio saltar · Esc pausa',
        WIDTH / 2,
        HEIGHT / 2 + 58
      );
    });
  }

  update(keyboard: KeyboardState): void {
    if (keyboard.startPressed) {
      keyboard.startPressed = false;
      this.onStart();
    }
  }
}
