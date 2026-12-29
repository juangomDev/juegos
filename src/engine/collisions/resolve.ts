// Responsabilidad: resolver colisiones sólidas (separar cuerpos en movimiento de rectángulos).
// Funciones PURAS sobre { x, y, w, h, velX, velY }: no conocen entidades, behaviors ni CONFIG.
// Se resuelve por ejes: primero X, luego Y. La entidad YA se movió en ese eje.

import { aabb, type Rect } from './aabb.js';

export interface Mover extends Rect {
  velX: number;
  velY: number;
}

// Compatibilidad con tipos antiguos que llevaban onGround en el cuerpo
export interface MovingBody extends Mover {
  onGround: boolean;
}

export interface VerticalResolveResult {
  onGround: boolean;
  hitCeiling: boolean;
}

export interface BoundsLike {
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
}

export function resolveHorizontal(body: Mover, solids: readonly Rect[]): boolean {
  let hit = false;
  for (const solid of solids) {
    if (!aabb(body, solid)) continue;

    // El lado del que venimos lo dice la velocidad.
    if (body.velX > 0) {
      body.x = solid.x - body.w;
    } else if (body.velX < 0) {
      body.x = solid.x + solid.w;
    } else {
      continue; // sin velocidad horizontal no se corrige en X
    }
    body.velX = 0;
    hit = true;
  }
  return hit;
}

export function resolveVertical(
  body: Mover,
  solids: readonly Rect[]
): VerticalResolveResult {
  let onGround = false;
  let hitCeiling = false;

  for (const solid of solids) {
    if (!aabb(body, solid)) continue;

    if (body.velY > 0) {
      body.y = solid.y - body.h;
      body.velY = 0;
      onGround = true;
    } else if (body.velY < 0) {
      body.y = solid.y + solid.h;
      body.velY = 0;
      hitCeiling = true;
    }
  }

  return { onGround, hitCeiling };
}

export function clampToBounds(body: Mover, bounds: BoundsLike): { onGround: boolean } {
  let onGround = false;

  if (bounds.minX !== undefined && body.x < bounds.minX) {
    body.x = bounds.minX;
    if (body.velX < 0) body.velX = 0;
  }
  if (bounds.maxX !== undefined && body.x + body.w > bounds.maxX) {
    body.x = bounds.maxX - body.w;
    if (body.velX > 0) body.velX = 0;
  }
  if (bounds.minY !== undefined && body.y < bounds.minY) {
    body.y = bounds.minY;
    if (body.velY < 0) body.velY = 0;
  }
  if (bounds.maxY !== undefined && body.y + body.h > bounds.maxY) {
    body.y = bounds.maxY - body.h;
    if (body.velY > 0) {
      body.velY = 0;
      onGround = true;
    }
  }

  return { onGround };
}

export function clampToScreen(body: MovingBody, width: number): void {
  clampToBounds(body, { minX: 0, maxX: width, minY: 0 });
}
