// Responsabilidad: fachada del motor. Reúne renderer, input, escenas y eventos,
// y separa el reloj (start/stop con rAF) del paso de simulación (step(dt)).
// Gracias a step(dt) se puede ejecutar el juego completo en tests sin navegador.

import { Renderer } from '../render/renderer.js';
import { Input } from '../input/input.js';
import { EventBus } from './events.js';
import { SceneManager } from './sceneManager.js';
import { Loop } from './loop.js';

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
    this.loop = new Loop((dt) => this.step(dt));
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
