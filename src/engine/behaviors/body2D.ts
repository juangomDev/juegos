// Body2D: velocidad, gravedad relativa y estado de apoyo de una entidad dinámica.
// World integra posiciones y resuelve colisiones en su fase física (una sola vez por tick).

import { Behavior, type BehaviorSchemaField } from '../scene/behavior.js';
import type { BehaviorSpec } from '../scene/levelTypes.js';

export interface Body2DOptions {
  gravityScale?: number;
  maxFallSpeed?: number;
  boundsEnabled?: boolean;
}

export class Body2D extends Behavior {
  readonly type = 'body';
  velX = 0;
  velY = 0;
  onGround = false;
  gravityScale: number;
  maxFallSpeed?: number;
  boundsEnabled: boolean;
  private jumpedThisFrame = false;

  static schema: BehaviorSchemaField[] = [
    { key: 'gravityScale', label: 'Escala de gravedad', kind: 'number', min: 0, step: 0.1 },
    { key: 'maxFallSpeed', label: 'Velocidad máx. caída', kind: 'number', min: 0 },
    { key: 'boundsEnabled', label: 'Limitar a bordes del nivel', kind: 'boolean' },
  ];

  constructor(options: Body2DOptions = {}) {
    super();
    this.gravityScale = options.gravityScale ?? 1;
    this.maxFallSpeed = options.maxFallSpeed;
    this.boundsEnabled = options.boundsEnabled ?? true;
  }

  setVelocity(x: number, y: number): void {
    this.velX = x;
    this.velY = y;
  }

  jump(velocity: number): void {
    this.velY = velocity;
    this.onGround = false;
    // Evita que la gravedad de este mismo tick reste impulso al salto
    // (reproduce exactamente jump DESPUÉS de applyGravity del juego original).
    this.jumpedThisFrame = true;
  }

  // Uso interno de World durante la fase física
  consumeJumpFlag(): boolean {
    const jumped = this.jumpedThisFrame;
    this.jumpedThisFrame = false;
    return jumped;
  }

  toSpec(): BehaviorSpec {
    const spec: BehaviorSpec = {
      type: this.type,
      gravityScale: this.gravityScale,
      boundsEnabled: this.boundsEnabled,
    };
    if (this.maxFallSpeed !== undefined) spec.maxFallSpeed = this.maxFallSpeed;
    return spec;
  }
}
