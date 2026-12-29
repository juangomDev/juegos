// Registro de Prefabs: nombre -> PrefabDef (plantilla pura y serializable).

import type { PrefabDef } from './levelTypes.js';

export class PrefabRegistry {
  private readonly defs = new Map<string, PrefabDef>();

  define(name: string, def: PrefabDef): void {
    if (!Array.isArray(def.behaviors)) {
      throw new Error(`El prefab "${name}" debe tener un array behaviors`);
    }
    const seen = new Set<string>();
    for (const spec of def.behaviors) {
      if (seen.has(spec.type)) {
        throw new Error(
          `Type de behavior duplicado "${spec.type}" en el prefab "${name}"`
        );
      }
      seen.add(spec.type);
    }
    // Guardamos copia superficial para que nadie mute la definición desde fuera
    this.defs.set(name, {
      ...def,
      tags: def.tags ? [...def.tags] : undefined,
      behaviors: def.behaviors.map((b) => ({ ...b })),
    });
  }

  has(name: string): boolean {
    return this.defs.has(name);
  }

  get(name: string): PrefabDef {
    const def = this.defs.get(name);
    if (!def) {
      throw new Error(`Prefab no definido: "${name}". Usa engine.prefabs.define("${name}", ...).`);
    }
    return def;
  }
}
