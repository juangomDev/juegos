// Responsabilidad: clase base de todas las pantallas del juego.
// Cada escena define sus capas de dibujo en orden y su lógica de update.

import { drawLayers } from '../render/layers.js';

export class Scene {
  constructor({ blocking = false } = {}) {
    // blocking = true -> congela las escenas de abajo (menú, pausa, victoria)
    this.blocking = blocking;
    this.layers = []; // lista de funciones (ctx) => void, en orden de abajo arriba
  }

  addLayer(drawFn) {
    this.layers.push(drawFn);
  }

  update() {
    // Las subclases sobrescriben este método
  }

  draw(ctx) {
    drawLayers(ctx, this.layers);
  }
}
