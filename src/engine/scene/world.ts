// World: contenedor de entidades de un nivel y dueño de su simulación 2D.
// - Gravedad configurable por nivel (incluido 0 para juegos sin gravedad).
// - Colisiones sólidas y triggers por capas (Collider: layer / collidesWith / solid).
// - spawn/destroy diferidos durante update (colas seguras, nunca salta entidades).
// - Carga niveles desde LevelData (100% JSON puro).
// - No sabe nada de monedas, vidas, puertas ni menús: eso vive en behaviors del juego.

import { Entity } from './entity.js';
import type { BehaviorContext } from './behavior.js';
import type { InstanceSpec, LevelData, PrefabDef } from './levelTypes.js';
import { EventBus } from '../core/events.js';
import type { Engine } from '../core/engine.js';
import { Camera2D } from '../render/camera.js';
import { applyGravity } from '../physics/gravity.js';
import { aabb, type Rect } from '../collisions/aabb.js';
import { intersectsShapes, toWorldShape, type WorldShape } from '../collisions/shapes.js';
import { resolveHorizontal, resolveVertical, clampToBounds } from '../collisions/resolve.js';
import { Body2D } from '../behaviors/body2D.js';
import { Collider } from '../behaviors/collider.js';

export interface WorldOptions {
  gravity?: number;
  tileSize?: number;
  bounds?: LevelData['bounds'];
}

type SpawnOverrides = Partial<Omit<InstanceSpec, 'prefab'>>;

export class World {
  readonly engine: Engine;
  readonly events = new EventBus();
  readonly camera: Camera2D;
  entities: Entity[] = [];
  gravity: number;
  tileSize: number;
  bounds?: LevelData['bounds'];
  paused = false;

  private readonly defaultGravity: number;
  private readonly defaultTileSize: number;
  private readonly defaultBounds?: LevelData['bounds'];
  private readonly defaultCameraBounds?: LevelData['cameraBounds'];
  private readonly pendingAdd: Entity[] = [];
  private readonly pendingRemove = new Set<Entity>();
  private isUpdating = false;

  constructor(engine: Engine, options: WorldOptions = {}) {
    this.engine = engine;
    this.defaultGravity = options.gravity ?? engine.gravity;
    this.defaultTileSize = options.tileSize ?? 32;
    this.defaultBounds = options.bounds;
    this.defaultCameraBounds = undefined;

    this.gravity = this.defaultGravity;
    this.tileSize = this.defaultTileSize;
    this.bounds = this.defaultBounds;
    this.camera = new Camera2D({
      viewportWidth: engine.viewportWidth,
      viewportHeight: engine.viewportHeight,
    });
  }

  findByTag(tag: string): Entity[] {
    return this.entities.filter((e) => e.active && e.tags.has(tag));
  }

  // Crea una entidad a partir de un PrefabDef + overrides de instancia.
  spawn(prefabName: string, overrides: SpawnOverrides = {}): Entity {
    const def: PrefabDef = this.engine.prefabs.get(prefabName);
    const tile = this.tileSize;

    const w =
      overrides.w ??
      (overrides.wTiles !== undefined ? overrides.wTiles * tile : undefined) ??
      def.w ??
      (def.wTiles !== undefined ? def.wTiles * tile : undefined) ??
      32;
    const h =
      overrides.h ??
      (overrides.hTiles !== undefined ? overrides.hTiles * tile : undefined) ??
      def.h ??
      (def.hTiles !== undefined ? def.hTiles * tile : undefined) ??
      32;
    const x = overrides.x ?? (overrides.col !== undefined ? overrides.col * tile : 0);
    const y = overrides.y ?? (overrides.row !== undefined ? overrides.row * tile : 0);

    const entity = new Entity({
      x,
      y,
      w,
      h,
      color: overrides.color ?? def.color,
      zIndex: overrides.zIndex ?? def.zIndex ?? 0,
      tags: [...(def.tags ?? []), ...(overrides.tags ?? [])],
    });
    entity.spawnX = x;
    entity.spawnY = y;

    for (const spec of def.behaviors) {
      const override = overrides.behaviorOverrides?.[spec.type];
      const merged = override ? { ...spec, ...override, type: spec.type } : spec;
      const behavior = this.engine.behaviors.create(merged);
      // entity.world aún es undefined: addBehavior NO llama onAttach todavía
      entity.addBehavior(behavior);
    }

    return this.addEntity(entity);
  }

  // Añade una Entity ya construida al mundo y adjunta sus behaviors.
  addEntity(entity: Entity): Entity {
    entity.world = this;
    for (const behavior of entity.behaviors) {
      behavior.onAttach?.(entity, this);
    }
    if (this.isUpdating) {
      this.pendingAdd.push(entity);
    } else {
      this.entities.push(entity);
    }
    return entity;
  }

  // Marca la entidad como inactiva ENSEGUIDA (deja de dibujarse y de colisionar ya)
  // y la saca del array al final de la fase (o enseguida si no estamos en update).
  destroy(entity: Entity): void {
    if (!entity.active) return;
    entity.active = false;
    if (this.isUpdating) {
      this.pendingRemove.add(entity);
    } else {
      this.entities = this.entities.filter((e) => e !== entity);
      entity.world = undefined;
    }
  }

  clear(): void {
    for (const entity of this.entities) {
      entity.active = false;
      entity.world = undefined;
    }
    for (const entity of this.pendingAdd) {
      entity.active = false;
      entity.world = undefined;
    }
    this.entities = [];
    this.pendingAdd.length = 0;
    this.pendingRemove.clear();
    this.isUpdating = false;
    this.paused = false;
    this.camera.stopFollow();
    this.camera.x = 0;
    this.camera.y = 0;
  }

  loadLevel(levelData: LevelData): void {
    this.clear();
    this.gravity = levelData.gravity ?? this.defaultGravity;
    this.tileSize = levelData.tileSize ?? this.defaultTileSize;
    this.bounds = levelData.bounds ?? this.defaultBounds;
    this.camera.bounds = levelData.cameraBounds ?? this.defaultCameraBounds;
    this.camera.update();

    for (const instance of levelData.instances) {
      this.spawn(instance.prefab, instance);
    }
  }

  update(dt: number): void {
    if (this.paused) return;

    // Incorporamos posibles altas diferidas previas (por seguridad)
    this.flushQueues();

    const ctx: BehaviorContext = {
      dt,
      world: this,
      input: this.engine.input,
      events: this.events,
    };

    this.isUpdating = true;

    // Posiciones al inicio del tick de los sólidos para detectar movimiento cinemático (p. ej. Patrol)
    const solidStartPositions = new Map<Entity, { x: number; y: number }>();
    for (const e of this.entities) {
      const col = e.getBehavior(Collider);
      if (col && col.solid) solidStartPositions.set(e, { x: e.x, y: e.y });
    }

    // 1) FASE DE COMPORTAMIENTOS (behaviors en orden de priority)
    for (const entity of this.entities.slice()) {
      if (!entity.active) continue;
      for (const behavior of entity.behaviors.slice()) {
        if (this.paused || !entity.active) break;
        behavior.onUpdate?.(entity, ctx);
      }
      if (this.paused) break;
    }

    // 2) FASE DE FÍSICA SÓLIDA (gravedad -> integrar X/resolver -> integrar Y/resolver -> bounds)
    if (!this.paused) {
      this.stepPhysics(dt);
      this.stepDepenetration(solidStartPositions);
    }

    // 3) FASE DE SOLAPAMIENTOS / TRIGGERS (pares únicos i < j, capas compatibles)
    if (!this.paused) {
      this.stepOverlaps(ctx);
    }

    // 4) FASE DE LIMPIEZA (colas diferidas + cámara)
    this.flushQueues();
    this.isUpdating = false;
    if (!this.paused) {
      this.camera.update();
    }
  }

  private stepPhysics(dt: number): void {
    // Precalcular rectángulos sólidos una vez por tick
    const solidEntries: Array<{ entity: Entity; collider: Collider }> = [];
    for (const e of this.entities) {
      if (!e.active) continue;
      const col = e.getBehavior(Collider);
      if (col && col.solid) solidEntries.push({ entity: e, collider: col });
    }

    for (const entity of this.entities) {
      if (!entity.active) continue;
      const body = entity.getBehavior(Body2D);
      if (!body) continue;
      const col = entity.getBehavior(Collider);

      // Filtramos sólidos contra los que esta entidad colisiona (capas)
      const solidRects: Rect[] = [];
      if (col) {
        for (const s of solidEntries) {
          if (s.entity === entity) continue;
          if (col.collidesWith.includes(s.collider.layer)) {
            solidRects.push(s.entity);
          }
        }
      }

      const mover = {
        x: entity.x,
        y: entity.y,
        w: entity.w,
        h: entity.h,
        velX: body.velX,
        velY: body.velY,
      };

      // Gravedad (salvo si saltó este frame: el impulso ya fijó velY exacta)
      if (!body.consumeJumpFlag()) {
        applyGravity(mover, this.gravity * body.gravityScale, dt);
      }
      if (body.maxFallSpeed !== undefined && mover.velY > body.maxFallSpeed) {
        mover.velY = body.maxFallSpeed;
      }

      mover.x += mover.velX * dt;
      if (col) resolveHorizontal(mover, solidRects);

      mover.y += mover.velY * dt;
      let landedOnGround = false;
      if (col) {
        const res = resolveVertical(mover, solidRects);
        landedOnGround = res.onGround;
      }

      if (body.boundsEnabled && this.bounds) {
        const b = clampToBounds(mover, this.bounds);
        if (b.onGround) landedOnGround = true;
      }

      entity.x = mover.x;
      entity.y = mover.y;
      body.velX = mover.velX;
      body.velY = mover.velY;
      body.onGround = landedOnGround;
    }
  }

  // Separación residual de sólidos que la integración por velocidad no cubre:
  // - Sólidos cinemáticos sin Body2D (p. ej. behaviors que mueven entity.x como Patrol).
  // - Cuerpos en reposo con velX = velY = 0 alcanzados por un sólido móvil.
  // Garantiza que dos colliders sólidos compatibles nunca queden solapados al final de física.
  private stepDepenetration(startPositions: Map<Entity, { x: number; y: number }>): void {
    interface SolidEntry {
      entity: Entity;
      collider: Collider;
      body: Body2D | undefined;
    }

    const solids: SolidEntry[] = [];
    for (const e of this.entities) {
      if (!e.active) continue;
      const col = e.getBehavior(Collider);
      if (col && col.solid) {
        solids.push({ entity: e, collider: col, body: e.getBehavior(Body2D) });
      }
    }

    const overlapOf = (a: Entity, b: Entity): { ox: number; oy: number } | null => {
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox <= 0 || oy <= 0) return null;
      return { ox, oy };
    };

    // Empuja (entity) fuera del rectángulo (target) por el eje/dirección indicados.
    const pushOut = (
      entity: Entity,
      target: Entity,
      axis: 'x' | 'y',
      dir: -1 | 1
    ): void => {
      if (axis === 'x') {
        entity.x = dir < 0 ? target.x - entity.w : target.x + target.w;
      } else {
        entity.y = dir < 0 ? target.y - entity.h : target.y + target.h;
      }
    };

    // Mantiene a un Body2D fuera de los demás sólidos y dentro de world.bounds.
    const confineBody = (mover: SolidEntry): void => {
      const { entity, collider, body } = mover;
      if (!body) return;
      for (let pass = 0; pass < 2; pass++) {
        for (const other of solids) {
          if (!other.entity.active || other.entity === entity) continue;
          if (!collider.collidesWith.includes(other.collider.layer)) continue;
          const ov = overlapOf(entity, other.entity);
          if (!ov) continue;
          if (ov.ox <= ov.oy) {
            const dir: -1 | 1 =
              entity.x + entity.w / 2 < other.entity.x + other.entity.w / 2 ? -1 : 1;
            pushOut(entity, other.entity, 'x', dir);
            if ((dir < 0 && body.velX > 0) || (dir > 0 && body.velX < 0)) body.velX = 0;
          } else {
            const dir: -1 | 1 =
              entity.y + entity.h / 2 < other.entity.y + other.entity.h / 2 ? -1 : 1;
            pushOut(entity, other.entity, 'y', dir);
            if ((dir < 0 && body.velY > 0) || (dir > 0 && body.velY < 0)) body.velY = 0;
            if (dir < 0) body.onGround = true;
          }
        }

        if (body.boundsEnabled && this.bounds) {
          const rect = {
            x: entity.x,
            y: entity.y,
            w: entity.w,
            h: entity.h,
            velX: body.velX,
            velY: body.velY,
          };
          const res = clampToBounds(rect, this.bounds);
          entity.x = rect.x;
          entity.y = rect.y;
          body.velX = rect.velX;
          body.velY = rect.velY;
          if (res.onGround) body.onGround = true;
        }
      }
    };

    // A) Separar los cuerpos con Body2D respecto a los sólidos compatibles.
    for (let iter = 0; iter < 2; iter++) {
      for (const mover of solids) {
        if (!mover.entity.active || !mover.body) continue;
        for (const other of solids) {
          if (!other.entity.active || other.entity === mover.entity) continue;
          if (!mover.collider.collidesWith.includes(other.collider.layer)) continue;
          const ov = overlapOf(mover.entity, other.entity);
          if (!ov) continue;

          const prev = startPositions.get(other.entity);
          const dx = prev ? other.entity.x - prev.x : 0;
          const dy = prev ? other.entity.y - prev.y : 0;

          if (!other.body && (dx !== 0 || dy !== 0)) {
            // El sólido cinemático avanzó este tick: apartamos al cuerpo en la dirección de avance.
            if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
              const dir: -1 | 1 = dx > 0 ? 1 : -1;
              pushOut(mover.entity, other.entity, 'x', dir);
              if ((dir < 0 && mover.body.velX > 0) || (dir > 0 && mover.body.velX < 0)) {
                mover.body.velX = 0;
              }
            } else if (dy !== 0) {
              const dir: -1 | 1 = dy > 0 ? 1 : -1;
              pushOut(mover.entity, other.entity, 'y', dir);
              if ((dir < 0 && mover.body.velY > 0) || (dir > 0 && mover.body.velY < 0)) {
                mover.body.velY = 0;
              }
              if (dir < 0) mover.body.onGround = true;
            }
          } else if (ov.ox <= ov.oy) {
            const dir: -1 | 1 =
              mover.entity.x + mover.entity.w / 2 < other.entity.x + other.entity.w / 2 ? -1 : 1;
            pushOut(mover.entity, other.entity, 'x', dir);
            if ((dir < 0 && mover.body.velX > 0) || (dir > 0 && mover.body.velX < 0)) {
              mover.body.velX = 0;
            }
          } else {
            const dir: -1 | 1 =
              mover.entity.y + mover.entity.h / 2 < other.entity.y + other.entity.h / 2 ? -1 : 1;
            pushOut(mover.entity, other.entity, 'y', dir);
            if ((dir < 0 && mover.body.velY > 0) || (dir > 0 && mover.body.velY < 0)) {
              mover.body.velY = 0;
            }
            if (dir < 0) mover.body.onGround = true;
          }

          confineBody(mover);
        }
      }
    }

    // B) Respaldo: si un sólido cinemático sigue solapando a un cuerpo con Body2D (p. ej.
    // porque el cuerpo está comprimido contra un muro o límite del mundo), el sólido
    // cinemático retrocede hasta dejar de solaparlo. Así nunca lo atraviesa.
    for (const kin of solids) {
      if (!kin.entity.active || kin.body) continue;
      for (let pass = 0; pass < 3; pass++) {
        let resolvedAny = false;
        for (const mover of solids) {
          if (!mover.entity.active || !mover.body || mover.entity === kin.entity) continue;
          if (!mover.collider.collidesWith.includes(kin.collider.layer)) continue;
          const ov = overlapOf(kin.entity, mover.entity);
          if (!ov) continue;

          const prev = startPositions.get(kin.entity);
          const dx = prev ? kin.entity.x - prev.x : 0;
          if (dx !== 0) {
            kin.entity.x = dx > 0 ? mover.entity.x - kin.entity.w : mover.entity.x + mover.entity.w;
          } else if (ov.ox <= ov.oy) {
            const dir: -1 | 1 =
              kin.entity.x + kin.entity.w / 2 < mover.entity.x + mover.entity.w / 2 ? -1 : 1;
            pushOut(kin.entity, mover.entity, 'x', dir);
          } else {
            const dir: -1 | 1 =
              kin.entity.y + kin.entity.h / 2 < mover.entity.y + mover.entity.h / 2 ? -1 : 1;
            pushOut(kin.entity, mover.entity, 'y', dir);
          }
          resolvedAny = true;
        }
        if (!resolvedAny) break;
      }
    }
  }

  private stepOverlaps(ctx: BehaviorContext): void {
    const entries: Array<{ entity: Entity; collider: Collider; shape: WorldShape }> = [];
    for (const e of this.entities) {
      if (!e.active) continue;
      const col = e.getBehavior(Collider);
      if (col) {
        entries.push({
          entity: e,
          collider: col,
          shape: toWorldShape(e, col.shape),
        });
      }
    }

    for (let i = 0; i < entries.length; i++) {
      const a = entries[i];
      if (!a.entity.active) continue;
      for (let j = i + 1; j < entries.length; j++) {
        const b = entries[j];
        if (!a.entity.active) break;
        if (!b.entity.active) continue;

        const layersMatch =
          a.collider.collidesWith.includes(b.collider.layer) ||
          b.collider.collidesWith.includes(a.collider.layer);
        if (!layersMatch) continue;
        if (!intersectsShapes(a.shape, b.shape)) continue;

        for (const behavior of a.entity.behaviors.slice()) {
          if (!a.entity.active || this.paused) break;
          behavior.onOverlap?.(a.entity, b.entity, ctx);
        }
        if (b.entity.active && !this.paused) {
          for (const behavior of b.entity.behaviors.slice()) {
            if (!b.entity.active || this.paused) break;
            behavior.onOverlap?.(b.entity, a.entity, ctx);
          }
        }
      }
    }
  }

  private flushQueues(): void {
    if (this.pendingRemove.size > 0) {
      this.entities = this.entities.filter(
        (e) => e.active && !this.pendingRemove.has(e)
      );
      for (const e of this.pendingRemove) e.world = undefined;
      this.pendingRemove.clear();
    } else {
      this.entities = this.entities.filter((e) => e.active);
    }

    if (this.pendingAdd.length > 0) {
      for (const e of this.pendingAdd) {
        if (e.active && !this.entities.includes(e)) this.entities.push(e);
      }
      this.pendingAdd.length = 0;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const drawable = this.entities
      .filter((e) => e.active)
      .slice()
      .sort((a, b) => a.zIndex - b.zIndex || a.id - b.id);

    for (const entity of drawable) {
      if (!entity.active) continue;
      for (const behavior of entity.behaviors) {
        behavior.onDraw?.(entity, ctx);
      }
    }
  }
}
