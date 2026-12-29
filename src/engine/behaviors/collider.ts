// Collider: identidad de colisión por capas (layer / collidesWith) y modo sólido o trigger.
// Sólido sin Body2D = obstáculo estático (suelo, plataforma).
// solid = false = trigger: no separa posiciones, genera onOverlap.

import { Behavior, type BehaviorSchemaField } from '../scene/behavior.js';
import type { BehaviorSpec } from '../scene/levelTypes.js';
import {
  normalizeColliderShape,
  type ColliderShape,
} from '../collisions/shapes.js';

export interface ColliderOptions {
  layer: string;
  collidesWith?: string[];
  solid?: boolean;
  shape?: ColliderShape;
}

export class Collider extends Behavior {
  readonly type = 'collider';
  layer: string;
  collidesWith: string[];
  solid: boolean;
  shape: ColliderShape;

  static schema: BehaviorSchemaField[] = [
    { key: 'layer', label: 'Capa', kind: 'string' },
    { key: 'solid', label: 'Sólido (bloquea)', kind: 'boolean' },
    { key: 'shape', label: 'Forma (rect/circle/capsule/polygon)', kind: 'string' },
  ];

  constructor(options: ColliderOptions) {
    super();
    if (!options.layer) {
      throw new Error('Collider necesita un nombre de layer (string)');
    }
    this.layer = options.layer;
    this.collidesWith = [...(options.collidesWith ?? [])];
    this.solid = options.solid ?? true;
    this.shape = normalizeColliderShape(options.shape);
    if (this.solid && this.shape.type !== 'rect') {
      throw new Error('Las formas sólidas distintas de rect todavía no tienen resolución física');
    }
  }

  toSpec(): BehaviorSpec {
    return {
      type: this.type,
      layer: this.layer,
      collidesWith: [...this.collidesWith],
      solid: this.solid,
      shape:
        this.shape.type === 'polygon'
          ? {
              ...this.shape,
              points: this.shape.points.map(({ x, y }) => ({ x, y })),
            }
          : { ...this.shape },
    };
  }
}
