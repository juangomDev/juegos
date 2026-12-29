// PlatformerController: mueve una entidad con Body2D usando acciones de Input.
// No decide reglas de juego (ni qué pasa al llegar a una meta): solo camina y salta.

import { Behavior, type BehaviorContext, type BehaviorSchemaField } from '../scene/behavior.js';
import type { Entity } from '../scene/entity.js';
import type { BehaviorSpec } from '../scene/levelTypes.js';
import { Body2D } from './body2D.js';

export interface PlatformerOptions {
  speed?: number;
  jumpVelocity?: number;
  leftAction?: string;
  rightAction?: string;
  jumpAction?: string;
}

export class PlatformerController extends Behavior {
  readonly type = 'platformer';
  speed: number;
  jumpVelocity: number;
  leftAction: string;
  rightAction: string;
  jumpAction: string;

  static schema: BehaviorSchemaField[] = [
    { key: 'speed', label: 'Velocidad horizontal', kind: 'number', min: 0, step: 10 },
    { key: 'jumpVelocity', label: 'Impulso de salto', kind: 'number', step: 10 },
    { key: 'leftAction', label: 'Acción izquierda', kind: 'string' },
    { key: 'rightAction', label: 'Acción derecha', kind: 'string' },
    { key: 'jumpAction', label: 'Acción saltar', kind: 'string' },
  ];

  constructor(options: PlatformerOptions = {}) {
    super();
    this.speed = options.speed ?? 240;
    this.jumpVelocity = options.jumpVelocity ?? -720;
    this.leftAction = options.leftAction ?? 'left';
    this.rightAction = options.rightAction ?? 'right';
    this.jumpAction = options.jumpAction ?? 'jump';
  }

  onUpdate(entity: Entity, ctx: BehaviorContext): void {
    const body = entity.getBehavior(Body2D);
    if (!body) return;

    const dir = Number(ctx.input.isDown(this.rightAction)) - Number(ctx.input.isDown(this.leftAction));
    body.velX = dir * this.speed;

    if (ctx.input.wasPressed(this.jumpAction) && body.onGround) {
      body.jump(this.jumpVelocity);
    }
  }

  toSpec(): BehaviorSpec {
    return {
      type: this.type,
      speed: this.speed,
      jumpVelocity: this.jumpVelocity,
      leftAction: this.leftAction,
      rightAction: this.rightAction,
      jumpAction: this.jumpAction,
    };
  }
}
