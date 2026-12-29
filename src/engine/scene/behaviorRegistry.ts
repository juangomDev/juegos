// Registro type -> factoría de Behavior.
// Permite crear behaviors desde datos JSON puros { type, ...opciones }.

import type { Behavior } from './behavior.js';
import type { BehaviorSpec } from './levelTypes.js';

export type BehaviorFactory = (options: Record<string, unknown>) => Behavior;

export class BehaviorRegistry {
  private readonly factories = new Map<string, BehaviorFactory>();

  register(type: string, factory: BehaviorFactory): void {
    if (!type) throw new Error('El type del behavior no puede estar vacío');
    this.factories.set(type, factory);
  }

  has(type: string): boolean {
    return this.factories.has(type);
  }

  create(spec: BehaviorSpec): Behavior {
    const factory = this.factories.get(spec.type);
    if (!factory) {
      throw new Error(`Behavior no registrado: "${spec.type}". Regístralo con behaviors.register().`);
    }
    return factory({ ...spec });
  }
}
