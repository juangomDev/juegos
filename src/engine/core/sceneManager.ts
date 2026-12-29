// Responsabilidad: gestionar la pila de escenas y su ciclo de vida.
// No toca el estado del input: input.endFrame() lo llama Engine una vez por frame.

import type { Engine } from './engine.js';
import type { Scene } from '../scene/scene.js';

export class SceneManager {
  readonly engine: Engine;
  stack: Scene[];

  constructor(engine: Engine) {
    this.engine = engine;
    this.stack = [];
  }

  get current(): Scene | undefined {
    return this.stack[this.stack.length - 1];
  }

  push(scene: Scene): void {
    const prev = this.current;
    scene.engine = this.engine;
    this.stack.push(scene);
    if (prev && scene.blocking && !prev.blocking) {
      prev.onPause();
    }
    scene.onEnter();
  }

  pop(): Scene | undefined {
    if (this.stack.length === 0) return undefined;
    const removed = this.stack.pop();
    removed?.onExit();
    this.current?.onResume();
    return removed;
  }

  replace(scene: Scene): void {
    for (let i = this.stack.length - 1; i >= 0; i--) {
      this.stack[i].onExit();
    }
    scene.engine = this.engine;
    this.stack = [scene];
    scene.onEnter();
  }

  update(dt: number): void {
    const top = this.current;
    if (!top) return;

    if (top.blocking) {
      top.update(dt);
      return;
    }

    // Recorremos una copia de la pila: si una escena hace push/pop/replace durante
    // su update, la escena nueva NO recibe update en este mismo frame y dejamos
    // de actualizar el resto de la pila antigua.
    const scenesToUpdate = this.stack.slice();
    for (let i = 0; i < scenesToUpdate.length; i++) {
      const scene = scenesToUpdate[i];
      if (this.stack[i] !== scene) break;
      scene.update(dt);
      if (this.stack[i] !== scene) break;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const scene of this.stack) {
      scene.draw(ctx);
    }
  }
}
