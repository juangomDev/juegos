// Responsabilidad: gestionar la pila de pantallas (escenas) del juego.
// La última de la pila es la visible "de arriba"; las de abajo se conservan
// intactas, así pausa o victoria no destruyen el estado de la partida.
// Es genérico: no toca flags de entrada (cada escena consume los suyos).

import type { KeyboardState } from '../input/keyboard.js';
import type { Scene } from '../scenes/scene.js';

export class SceneManager {
  stack: Scene[];

  constructor() {
    this.stack = [];
  }

  get current(): Scene | undefined {
    return this.stack[this.stack.length - 1];
  }

  // Apilar una pantalla encima (ej. PauseScene o WinScene sobre GameScene)
  push(scene: Scene): void {
    this.stack.push(scene);
  }

  // Quitar la de arriba y volver a la anterior (ej. reanudar la partida)
  pop(): Scene | undefined {
    return this.stack.pop();
  }

  // Cambiar la pila completa por una sola escena (ej. menú -> juego)
  replace(scene: Scene): void {
    this.stack = [scene];
  }

  update(keyboard: KeyboardState, dt: number): void {
    const top = this.current;
    if (!top) return;

    // Si la escena superior es bloqueante (menú, selector, pausa o overlays),
    // solo ella se actualiza: las de abajo quedan congeladas.
    if (top.blocking) {
      top.update(keyboard, dt);
      return;
    }

    // Recorremos una copia de la pila ANTES de actualizar:
    // si una escena hace push/pop/replace durante su update, la escena nueva
    // NO recibe otro update en este mismo frame (evita consumir inputs ajenos).
    const scenesToUpdate = this.stack.slice();
    for (let i = 0; i < scenesToUpdate.length; i++) {
      const scene = scenesToUpdate[i];
      // Si la pila cambió (push/pop/replace), dejamos de actualizar las demás
      if (this.stack[i] !== scene) break;
      scene.update(keyboard, dt);
      if (this.stack[i] !== scene) break;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    // Se dibujan todas en orden: la última queda encima (capas/overlays)
    for (const scene of this.stack) {
      scene.draw(ctx);
    }
  }
}
