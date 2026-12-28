// Responsabilidad: bucle del juego (genérico).
// No sabe de jugador, física, escenas concretas ni del tamaño del mundo:
// solo orquesta tiempo, actualización y dibujo.
// Calcula dt (delta time en segundos) para que el movimiento sea independiente de FPS.

import { beginFrame } from '../render/canvas.js';

export function startLoop({ renderer, sceneManager, keyboard }) {
  let lastTime = 0;

  function frame(timestamp) {
    // dt en segundos. En el primer frame usamos 0 para evitar un salto grande.
    const dt = lastTime === 0 ? 0 : Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    sceneManager.update(keyboard, dt);
    beginFrame(renderer);
    sceneManager.draw(renderer.ctx);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
