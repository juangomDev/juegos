// Collider: identidad de colisión por capas (layer / collidesWith) y modo sólido o trigger.
// Sólido sin Body2D = obstáculo estático (suelo, plataforma).
// solid = false = trigger: no separa posiciones, genera onOverlap.

import { Behavior, type BehaviorSchemaField } from '../scene/behavior.js';
import type { BehaviorSpec } from '../scene/levelTypes.js';

export interface ColliderOptions {
  layer: string;
  collidesWith?: string[];
  solid?: boolean;
}

export class Collider extends Behavior {
  readonly type = 'collider';
  layer: string;
  collidesWith: string[];
  solid: boolean;

  static schema: BehaviorSchemaField[] = [
    { key: 'layer', label: 'Capa', kind: 'string' },
    { key: 'solid', label: 'Sólido (bloquea)', kind: 'boolean' },
  ];

  constructor(options: ColliderOptions) {
    super();
    if (!options.layer) {
      throw new Error('Collider necesita un nombre de layer (string)');
    }
    this.layer = options.layer;
    this.collidesWith = [...(options.collidesWith ?? [])];
    this.solid = options.solid ?? true;
  }

  toSpec(): BehaviorSpec {
    return {
      type: this.type,
      layer: this.layer,
      collidesWith: [...this.collidesWith],
      solid: this.solid,
    };
  }
}
