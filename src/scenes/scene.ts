// Responsabilidad: clase base de todas las pantallas del juego.
// Cada escena define sus capas de dibujo en orden y su lógica de update.

import { drawLayers, type DrawLayer } from '../render/layers.js';
import type { KeyboardState } from '../input/keyboard.js';

export class Scene {
  blocking: boolean;
  layers: DrawLayer[];

  constructor({ blocking = false }: { blocking?: boolean } = {}) {
    // blocking = true -> congela las escenas de abajo (menú, pausa, victoria)
    this.blocking = blocking;
    this.layers = []; // lista de funciones (ctx) => void, en orden de abajo arriba
  }

  addLayer(drawFn: DrawLayer): void {
    this.layers.push(drawFn);
  }

  update(_keyboard: KeyboardState, _dt: number): void {
    // Las subclases sobrescriben este método
  }

  draw(ctx: CanvasRenderingContext2D): void {
    drawLayers(ctx, this.layers);
  }
}
