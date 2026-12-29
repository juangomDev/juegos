// Entity: contenedor genérico con posición, tamaño, tags y behaviors.
// No sabe qué es un jugador, una moneda ni una meta: todo eso vive en behaviors.

import type { Behavior } from './behavior.js';
import type { World } from './world.js';

let nextEntityId = 1;

export interface EntityOptions {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  color?: string;
  zIndex?: number;
  tags?: Iterable<string>;
}

export class Entity {
  readonly id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  zIndex: number;
  active = true;
  tags: Set<string>;
  behaviors: Behavior[] = [];
  spawnX: number;
  spawnY: number;
  world?: World;

  constructor(options: EntityOptions = {}) {
    this.id = nextEntityId++;
    this.x = options.x ?? 0;
    this.y = options.y ?? 0;
    this.w = options.w ?? 0;
    this.h = options.h ?? 0;
    this.color = options.color;
    this.zIndex = options.zIndex ?? 0;
    this.tags = new Set(options.tags ?? []);
    this.spawnX = this.x;
    this.spawnY = this.y;
  }

  // Si la entidad ya pertenece a un World, el behavior recibe onAttach enseguida.
  // Durante spawn() de World se añaden todos primero y luego se adjuntan juntos.
  addBehavior<T extends Behavior>(behavior: T): T {
    this.behaviors.push(behavior);
    // Array.prototype.sort es estable (ES2019+): empates conservan orden de inserción
    this.behaviors.sort((a, b) => a.priority - b.priority);
    if (this.world) {
      behavior.onAttach?.(this, this.world);
    }
    return behavior;
  }

  getBehavior<T extends Behavior>(cls: abstract new (...args: any[]) => T): T | undefined {
    return this.behaviors.find((b): b is T => b instanceof cls);
  }

  getBehaviorByType<T extends Behavior = Behavior>(type: string): T | undefined {
    return this.behaviors.find((b) => b.type === type) as T | undefined;
  }

  hasTag(tag: string): boolean {
    return this.tags.has(tag);
  }

  addTag(tag: string): void {
    this.tags.add(tag);
  }

  hasBehavior(type: string): boolean {
    return this.behaviors.some((b) => b.type === type);
  }
}
