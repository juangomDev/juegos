// API pública del motor 2D. Los juegos deberían importar desde aquí.

export { Engine, type EngineOptions } from './core/engine.js';
export { Loop } from './core/loop.js';
export { SceneManager } from './core/sceneManager.js';
export { EventBus, type EventHandler } from './core/events.js';

export { Input, type InputBindings } from './input/input.js';

export { Renderer, type RendererOptions, type WorldSize } from './render/renderer.js';
export { drawLayers, type DrawLayer } from './render/layers.js';

export { Scene, type SceneOptions } from './scene/scene.js';

export { applyGravity, jump, type VerticalBody } from './physics/gravity.js';
export { aabb, type Rect } from './collisions/aabb.js';
export {
  resolveHorizontal,
  resolveVertical,
  clampToScreen,
  type MovingBody,
} from './collisions/resolve.js';
