// Responsabilidad: clase base de todas las pantallas (escenas).
// `engine` lo inyecta SceneManager antes de llamar a onEnter().
// blocking = true congela el update de las escenas de abajo (pero se siguen dibujando).

import { drawLayers, type DrawLayer } from '../render/layers.js';
import type { Engine } from '../core/engine.js';

export interface SceneOptions {
  blocking?: boolean;
}

export class Scene {
  blocking: boolean;
  engine!: Engine;
  layers: DrawLayer[];

  constructor({ blocking = false }: SceneOptions = {}) {
    this.blocking = blocking;
    this.layers = [];
  }

  addLayer(drawFn: DrawLayer): void {
    this.layers.push(drawFn);
  }

  onEnter(): void {}
  onExit(): void {}
  onPause(): void {}
  onResume(): void {}

  update(_dt: number): void {}

  draw(ctx: CanvasRenderingContext2D): void {
    drawLayers(ctx, this.layers);
  }
}
