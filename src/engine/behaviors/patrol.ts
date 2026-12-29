// Patrol: movimiento horizontal de vaivén cinemático entre spawnX y spawnX + range.
// Útil para enemigos simples o plataformas móviles sin física de cuerpos apilados.

import { Behavior, type BehaviorContext, type BehaviorSchemaField } from '../scene/behavior.js';
import type { Entity } from '../scene/entity.js';
import type { BehaviorSpec } from '../scene/levelTypes.js';

export interface PatrolOptions {
  speed?: number;
  range?: number;
}

export class Patrol extends Behavior {
  readonly type = 'patrol';
  speed: number;
  range: number;
  private dir = 1;

  static schema: BehaviorSchemaField[] = [
    { key: 'speed', label: 'Velocidad', kind: 'number', min: 0 },
    { key: 'range', label: 'Distancia de patrulla', kind: 'number' },
  ];

  constructor(options: PatrolOptions = {}) {
    super();
    this.speed = options.speed ?? 100;
    this.range = options.range ?? 128;
    this.dir = this.range >= 0 ? 1 : -1;
  }

  onUpdate(entity: Entity, ctx: BehaviorContext): void {
    if (this.range === 0 || this.speed === 0) return;

    const minX = Math.min(entity.spawnX, entity.spawnX + this.range);
    const maxX = Math.max(entity.spawnX, entity.spawnX + this.range);

    entity.x += this.dir * this.speed * ctx.dt;
    if (entity.x >= maxX) {
      entity.x = maxX;
      this.dir = -1;
    } else if (entity.x <= minX) {
      entity.x = minX;
      this.dir = 1;
    }
  }

  toSpec(): BehaviorSpec {
    return { type: this.type, speed: this.speed, range: this.range };
  }
}
