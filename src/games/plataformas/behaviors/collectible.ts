// Collectible: behavior de juego para monedas coleccionables.
// Al solaparse con una entidad del tag objetivo (por defecto 'player'):
// se destruye la moneda y emite 'coin:collected' en el bus local del World.

import {
  Behavior,
  type BehaviorContext,
  type BehaviorSchemaField,
  type BehaviorSpec,
  type Entity,
} from '../../../engine/index.js';

export interface CollectibleOptions {
  targetTag?: string;
}

export class Collectible extends Behavior {
  readonly type = 'collectible';
  targetTag: string;
  collected = false;

  static schema: BehaviorSchemaField[] = [
    { key: 'targetTag', label: 'Tag que la recoge', kind: 'string' },
  ];

  constructor(options: CollectibleOptions = {}) {
    super();
    this.targetTag =
      typeof options.targetTag === 'string' && options.targetTag.length > 0
        ? options.targetTag
        : 'player';
  }

  onOverlap(entity: Entity, other: Entity, ctx: BehaviorContext): void {
    if (this.collected || !entity.active) return;
    if (!other.hasTag(this.targetTag)) return;

    this.collected = true;
    ctx.world.destroy(entity);
    ctx.events.emit('coin:collected', { entity, x: entity.x, y: entity.y });
  }

  toSpec(): BehaviorSpec {
    return { type: this.type, targetTag: this.targetTag };
  }
}
