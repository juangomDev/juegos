// Responsabilidad: gestionar la pila de pantallas (escenas) del juego.
// La última de la pila es la visible "de arriba"; las de abajo se conservan
// intactas, así pausa o victoria no destruyen el estado de la partida.

export class SceneManager {
  constructor() {
    this.stack = [];
  }

  get current() {
    return this.stack[this.stack.length - 1];
  }

  // Apilar una pantalla encima (ej. PauseScene o WinScene sobre GameScene)
  push(scene) {
    this.stack.push(scene);
  }

  // Quitar la de arriba y volver a la anterior (ej. reanudar la partida)
  pop() {
    return this.stack.pop();
  }

  // Cambiar la pila completa por una sola escena (ej. menú -> juego)
  replace(scene) {
    this.stack = [scene];
  }

  update(keyboard, dt) {
    const top = this.current;
    if (!top) return;

    // Si la escena superior es bloqueante (menú, selector, pausa o overlays),
    // solo ella se actualiza: las de abajo quedan congeladas.
    if (top.blocking) {
      top.update(keyboard, dt);
      keyboard.leftPressed = false;
      keyboard.rightPressed = false;
      return;
    }

    // Si no bloquea, se actualizan todas de abajo arriba
    for (const scene of this.stack) {
      scene.update(keyboard, dt);
    }
    keyboard.leftPressed = false;
    keyboard.rightPressed = false;
  }

  draw(ctx) {
    // Se dibujan todas en orden: la última queda encima (capas/overlays)
    for (const scene of this.stack) {
      scene.draw(ctx);
    }
  }
}
