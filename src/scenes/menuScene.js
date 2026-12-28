// Responsabilidad: pantalla de inicio.
// No conoce GameScene: recibe un callback onStart que main.js conecta.

import { WIDTH, HEIGHT, FONT } from '../config.js';
import { Scene } from './scene.js';

export class MenuScene extends Scene {
  constructor({ onStart }) {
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
      ctx.fillText('JUEGO DE PLATAFORMAS', WIDTH / 2, HEIGHT / 2 - 22);

      ctx.font = FONT.body;
      ctx.fillText('Pulsa ENTER para empezar', WIDTH / 2, HEIGHT / 2 + 8);
      ctx.fillText(
        '← → mover · Espacio saltar · Esc pausa',
        WIDTH / 2,
        HEIGHT / 2 + 32
      );
    });
  }

  update(keyboard) {
    if (keyboard.startPressed) {
      keyboard.startPressed = false;
      this.onStart();
    }
  }
}
