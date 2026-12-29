// Contrato base de los Behaviors: unidades reutilizables de comportamiento
// que se enchufan a una Entity. Cada Behavior se declara en datos como
// { type: '...', ...opciones } y se serializa con toSpec().

import type { Entity } from './entity.js';
import type { World } from './world.js';
import type { Input } from '../input/input.js';
import type { EventBus } from '../core/events.js';
import type { BehaviorSpec } from './levelTypes.js';

export interface BehaviorContext {
  dt: number;
  world: World;
  input: Input;
  events: EventBus;
}

export interface BehaviorSchemaField {
  key: string;
  label: string;
  kind: 'number' | 'boolean' | 'string' | 'color';
  min?: number;
  max?: number;
  step?: number;
}

export abstract class Behavior {
  abstract readonly type: string;
  // Menor número = se ejecuta antes en onUpdate. Estable en caso de empate.
  priority = 0;

  // Metadatos estáticos para el futuro inspector visual del IDE.
  static schema?: BehaviorSchemaField[];

  onAttach(_entity: Entity, _world: World): void {}
  onUpdate(_entity: Entity, _ctx: BehaviorContext): void {}
  onDraw(_entity: Entity, _ctx: CanvasRenderingContext2D): void {}
  onOverlap(_entity: Entity, _other: Entity, _ctx: BehaviorContext): void {}

  toSpec(): BehaviorSpec {
    return { type: this.type };
  }
}
