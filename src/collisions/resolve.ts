// Responsabilidad: resolver colisiones (separar al jugador de los sólidos).
// Se resuelve por ejes: primero X, luego Y.
// El jugador YA se movió en ese eje; aquí solo corregimos si quedó solapado.

import { aabb, type Rect } from './aabb.js';

export interface MovingBody extends Rect {
  velX: number;
  velY: number;
  onGround: boolean;
}

export function resolveHorizontal(player: MovingBody, platforms: Rect[]): void {
  for (const platform of platforms) {
    if (!aabb(player, platform)) continue;

    // El lado del que venimos lo dice la velocidad:
    // si íbamos hacia la derecha, el choque es contra el borde izquierdo de la plataforma.
    if (player.velX > 0) {
      player.x = platform.x - player.w;
    } else if (player.velX < 0) {
      player.x = platform.x + platform.w;
    }
    player.velX = 0; // nos detenemos contra la pared
  }
}

export function resolveVertical(player: MovingBody, platforms: Rect[]): void {
  for (const platform of platforms) {
    if (!aabb(player, platform)) continue;

    if (player.velY > 0) {
      // Cayendo: apoyar encima de la plataforma
      player.y = platform.y - player.h;
      player.velY = 0;
      player.onGround = true;
    } else if (player.velY < 0) {
      // Subiendo: golpear el techo de la plataforma
      player.y = platform.y + platform.h;
      player.velY = 0;
    }
  }
}

export function clampToScreen(body: MovingBody, width: number): void {
  // Recibe los límites como números: no necesita conocer la forma de CONFIG.
  // "clamp" = acotar un valor entre un mínimo y un máximo.
  if (body.x < 0) {
    body.x = 0;
    body.velX = 0;
  }
  if (body.x + body.w > width) {
    body.x = width - body.w;
    body.velX = 0;
  }

  // Límite superior opcional (por arriba no queremos salir de la pantalla)
  if (body.y < 0) {
    body.y = 0;
    if (body.velY < 0) body.velY = 0;
  }
  // Nota: NO acotamos por abajo. Caerse de la pantalla será la condición
  // de reinicio.
}
