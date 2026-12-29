// Responsabilidad: fachada del motor. Reúne renderer, input, escenas, eventos,
// registro de behaviors y registro de prefabs.
// Separa el reloj (start/stop con rAF) del paso de simulación (step(dt)).

import { Renderer } from '../render/renderer.js';
import { Input } from '../input/input.js';
import { EventBus } from './events.js';
import { SceneManager } from './sceneManager.js';
import { Loop } from './loop.js';
import { BehaviorRegistry } from '../scene/behaviorRegistry.js';
import { PrefabRegistry } from '../scene/prefabRegistry.js';
import { ShapeRenderer, type ShapeRendererOptions } from '../behaviors/shapeRenderer.js';
import { Body2D, type Body2DOptions } from '../behaviors/body2D.js';
import { Collider, type ColliderOptions } from '../behaviors/collider.js';
import { PlatformerController, type PlatformerOptions } from '../behaviors/platformerController.js';
import { Patrol, type PatrolOptions } from '../behaviors/patrol.js';

export interface EngineOptions {
  canvasId?: string;
  canvas?: HTMLCanvasElement;
  width: number;
  height: number;
  gravity?: number;
}

export class Engine {
  readonly renderer: Renderer;
  readonly input: Input;
  readonly scenes: SceneManager;
  readonly events: EventBus;
  readonly behaviors: BehaviorRegistry;
  readonly prefabs: PrefabRegistry;
  readonly gravity: number;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  private readonly loop: Loop;
  private running = false;

  constructor(options: EngineOptions) {
    this.viewportWidth = options.width;
    this.viewportHeight = options.height;
    this.gravity = options.gravity ?? 0;

    this.renderer = new Renderer({
      canvas: options.canvas,
      canvasId: options.canvasId,
      width: options.width,
      height: options.height,
    });
    this.input = new Input();
    this.events = new EventBus();
    this.scenes = new SceneManager(this);
    this.behaviors = new BehaviorRegistry();
    this.prefabs = new PrefabRegistry();
    this.loop = new Loop((dt) => this.step(dt));

    this.registerStandardBehaviors();
  }

  private registerStandardBehaviors(): void {
    this.behaviors.register('shape', (o) => new ShapeRenderer(o as unknown as ShapeRendererOptions));
    this.behaviors.register('body', (o) => new Body2D(o as unknown as Body2DOptions));
    this.behaviors.register('collider', (o) => new Collider(o as unknown as ColliderOptions));
    this.behaviors.register(
      'platformer',
      (o) => new PlatformerController(o as unknown as PlatformerOptions)
    );
    this.behaviors.register('patrol', (o) => new Patrol(o as unknown as PatrolOptions));
  }

  // Un frame completo: actualizar lógica -> cerrar flancos de input -> dibujar.
  step(dt: number): void {
    this.scenes.update(dt);
    this.input.endFrame();
    this.renderer.beginFrame();
    this.scenes.draw(this.renderer.ctx);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.input.attach();
    this.renderer.resize();
    this.loop.start();
  }

  stop(): void {
    if (!this.running) return;
    this.running = false;
    this.loop.stop();
    this.input.detach();
  }
}
