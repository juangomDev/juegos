// Responsabilidad: clase base de todas las pantallas (escenas).
// `engine` lo inyecta SceneManager antes de llamar a onEnter().
// blocking = true congela el update de las escenas de abajo (pero se siguen dibujando).
// Capas explícitas:
//   addScreenLayer(fn) -> coordenadas fijas de pantalla (HUD, menús, overlays)
//   addWorldLayer(fn)  -> dibujadas con la transformación de cámara (mundo con scroll)

import { drawLayers, type DrawLayer } from '../render/layers.js';
import type { Camera2D } from '../render/camera.js';
import type { Engine } from '../core/engine.js';
import type { World } from './world.js';

export interface SceneOptions {
  blocking?: boolean;
}

export class Scene {
  blocking: boolean;
  engine!: Engine;
  layers: DrawLayer[];
  screenLayers: DrawLayer[];
  worldLayers: DrawLayer[];
  camera?: Camera2D;
  world?: World;

  constructor({ blocking = false }: SceneOptions = {}) {
    this.blocking = blocking;
    this.layers = [];
    this.screenLayers = [];
    this.worldLayers = [];
  }

  addLayer(drawFn: DrawLayer): void {
    this.layers.push(drawFn);
  }

  addScreenLayer(drawFn: DrawLayer): void {
    this.screenLayers.push(drawFn);
  }

  addWorldLayer(drawFn: DrawLayer): void {
    this.worldLayers.push(drawFn);
  }

  getCamera(): Camera2D | undefined {
    return this.camera ?? this.world?.camera;
  }

  onEnter(): void {}
  onExit(): void {}
  onPause(): void {}
  onResume(): void {}

  update(_dt: number): void {}

  draw(ctx: CanvasRenderingContext2D): void {
    drawLayers(ctx, this.layers);
    drawLayers(ctx, this.screenLayers);

    if (this.worldLayers.length > 0) {
      ctx.save();
      const cam = this.getCamera();
      if (cam) ctx.translate(-cam.x, -cam.y);
      drawLayers(ctx, this.worldLayers);
      ctx.restore();
    }
  }
}
