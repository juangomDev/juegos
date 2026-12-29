// API pública del motor 2D. Los juegos y ejemplos deberían importar desde aquí.

export { Engine, type EngineOptions } from './core/engine.js';
export { Loop } from './core/loop.js';
export { SceneManager } from './core/sceneManager.js';
export { EventBus, type EventHandler } from './core/events.js';

export { Input, type InputBindings } from './input/input.js';

export { Renderer, type RendererOptions, type WorldSize } from './render/renderer.js';
export { Camera2D, type Camera2DOptions, type CameraBounds, type FollowTarget } from './render/camera.js';
export { drawLayers, type DrawLayer } from './render/layers.js';

export { Scene, type SceneOptions } from './scene/scene.js';
export { Entity, type EntityOptions } from './scene/entity.js';
export {
  Behavior,
  type BehaviorContext,
  type BehaviorSchemaField,
} from './scene/behavior.js';
export { BehaviorRegistry, type BehaviorFactory } from './scene/behaviorRegistry.js';
export { PrefabRegistry } from './scene/prefabRegistry.js';
export { World, type WorldOptions } from './scene/world.js';
export type {
  BehaviorSpec,
  PrefabDef,
  InstanceSpec,
  LevelData,
  WorldBounds,
} from './scene/levelTypes.js';

export { ShapeRenderer, type ShapeRendererOptions } from './behaviors/shapeRenderer.js';
export { Body2D, type Body2DOptions } from './behaviors/body2D.js';
export { Collider, type ColliderOptions } from './behaviors/collider.js';
export { PlatformerController, type PlatformerOptions } from './behaviors/platformerController.js';
export { Patrol, type PatrolOptions } from './behaviors/patrol.js';

export { applyGravity, jump, type VerticalBody } from './physics/gravity.js';
export { aabb, type Rect } from './collisions/aabb.js';
export {
  normalizeColliderShape,
  toWorldShape,
  intersectsShapes,
  type Point,
  type ColliderShape,
  type WorldShape,
} from './collisions/shapes.js';
export {
  resolveHorizontal,
  resolveVertical,
  clampToBounds,
  clampToScreen,
  type Mover,
  type MovingBody,
  type VerticalResolveResult,
  type BoundsLike,
} from './collisions/resolve.js';
