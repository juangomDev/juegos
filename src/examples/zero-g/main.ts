// Ejemplo mínimo pero completo que demuestra que el motor sirve para OTRO género
// distinto de plataformas: exploración cenital (vista desde arriba) en gravedad 0.
//
// IMPORTANTE: este archivo importa SOLO de '../../engine/index.js'.
// No importa nada de games/plataformas ni reutiliza sus reglas.
//
// Define desde fuera del motor:
//  - Behavior 'topDown' (4 direcciones sobre Body2D.velX / velY, sin gravedad).
//  - Behavior 'pickup' (onOverlap + world.destroy + evento con puntos).
//  - Prefabs propios ('wall', 'asteroid', 'ship', 'star') como datos JSON.
//  - Un nivel LevelData de 2400x1600 con gravedad 0, bounds y cameraBounds.
//  - Escena con cámara que sigue a la nave y HUD de puntos en addScreenLayer.

import {
  Engine,
  Scene,
  World,
  Behavior,
  Body2D,
  type BehaviorContext,
  type BehaviorSchemaField,
  type BehaviorSpec,
  type Entity,
  type LevelData,
  type PrefabDef,
} from '../../engine/index.js';

export const VIEWPORT_WIDTH = 1600;
export const VIEWPORT_HEIGHT = 672;
export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1600;
export const BORDER = 32;

export const INPUT_BINDINGS: Record<string, readonly string[]> = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  restart: ['KeyR'],
};

// ---------------------------------------------------------------------------
// Behavior 'topDown': mueve Body2D en 4 direcciones (y diagonales) con teclado.
// No aplica gravedad ni salto: al soltar las teclas velX y velY vuelven a 0.
// ---------------------------------------------------------------------------

export interface TopDownOptions {
  speed?: number;
  upAction?: string;
  downAction?: string;
  leftAction?: string;
  rightAction?: string;
}

export class TopDown extends Behavior {
  readonly type = 'topDown';
  speed: number;
  upAction: string;
  downAction: string;
  leftAction: string;
  rightAction: string;

  static schema: BehaviorSchemaField[] = [
    { key: 'speed', label: 'Velocidad', kind: 'number', min: 0, step: 10 },
    { key: 'upAction', label: 'Acción arriba', kind: 'string' },
    { key: 'downAction', label: 'Acción abajo', kind: 'string' },
    { key: 'leftAction', label: 'Acción izquierda', kind: 'string' },
    { key: 'rightAction', label: 'Acción derecha', kind: 'string' },
  ];

  constructor(options: TopDownOptions = {}) {
    super();
    this.speed = typeof options.speed === 'number' ? options.speed : 320;
    this.upAction = typeof options.upAction === 'string' ? options.upAction : 'up';
    this.downAction = typeof options.downAction === 'string' ? options.downAction : 'down';
    this.leftAction = typeof options.leftAction === 'string' ? options.leftAction : 'left';
    this.rightAction = typeof options.rightAction === 'string' ? options.rightAction : 'right';
  }

  onUpdate(entity: Entity, ctx: BehaviorContext): void {
    const body = entity.getBehavior(Body2D);
    if (!body) return;

    const dx =
      Number(ctx.input.isDown(this.rightAction)) - Number(ctx.input.isDown(this.leftAction));
    const dy =
      Number(ctx.input.isDown(this.downAction)) - Number(ctx.input.isDown(this.upAction));

    // Normalizamos la diagonal para que no sea más rápida en diagonal (sqrt(2))
    const length = Math.hypot(dx, dy) || 1;
    body.velX = (dx / length) * this.speed;
    body.velY = (dy / length) * this.speed;
  }

  toSpec(): BehaviorSpec {
    return {
      type: this.type,
      speed: this.speed,
      upAction: this.upAction,
      downAction: this.downAction,
      leftAction: this.leftAction,
      rightAction: this.rightAction,
    };
  }
}

// ---------------------------------------------------------------------------
// Behavior 'pickup': al solaparse con el jugador se destruye y emite puntos.
// La escena se suscribe al evento en el bus local del World (ctx.events).
// ---------------------------------------------------------------------------

export interface PickupOptions {
  targetTag?: string;
  points?: number;
  eventName?: string;
}

export class Pickup extends Behavior {
  readonly type = 'pickup';
  targetTag: string;
  points: number;
  eventName: string;
  private collected = false;

  static schema: BehaviorSchemaField[] = [
    { key: 'targetTag', label: 'Tag que lo recoge', kind: 'string' },
    { key: 'points', label: 'Puntos que otorga', kind: 'number', min: 1 },
    { key: 'eventName', label: 'Evento emitido', kind: 'string' },
  ];

  constructor(options: PickupOptions = {}) {
    super();
    this.targetTag =
      typeof options.targetTag === 'string' && options.targetTag.length > 0
        ? options.targetTag
        : 'player';
    this.points = typeof options.points === 'number' ? options.points : 1;
    this.eventName =
      typeof options.eventName === 'string' && options.eventName.length > 0
        ? options.eventName
        : 'pickup:collected';
  }

  onOverlap(entity: Entity, other: Entity, ctx: BehaviorContext): void {
    if (this.collected || !entity.active) return;
    if (!other.hasTag(this.targetTag)) return;

    this.collected = true;
    ctx.world.destroy(entity);
    ctx.events.emit(this.eventName, { points: this.points, x: entity.x, y: entity.y });
  }

  toSpec(): BehaviorSpec {
    return {
      type: this.type,
      targetTag: this.targetTag,
      points: this.points,
      eventName: this.eventName,
    };
  }
}

// ---------------------------------------------------------------------------
// Nivel 100% datos (LevelData): gravedad 0, mundo 2400x1600, muros de borde,
// obstáculos interiores (estáticos y en patrulla con el behavior 'patrol' del motor),
// estrellas de energía ('star') y la nave ('ship').
// ---------------------------------------------------------------------------

const INNER_MAX_X = WORLD_WIDTH - BORDER; // 2368
const INNER_MAX_Y = WORLD_HEIGHT - BORDER; // 1568

export const ZERO_G_LEVEL: LevelData = {
  gravity: 0,
  tileSize: 32,
  bounds: {
    minX: BORDER,
    minY: BORDER,
    maxX: INNER_MAX_X,
    maxY: INNER_MAX_Y,
  },
  cameraBounds: {
    minX: 0,
    minY: 0,
    maxX: WORLD_WIDTH,
    maxY: WORLD_HEIGHT,
  },
  instances: [
    // Muros de contención del sector (4 bordes)
    { prefab: 'wall', x: 0, y: 0, w: WORLD_WIDTH, h: BORDER },
    { prefab: 'wall', x: 0, y: INNER_MAX_Y, w: WORLD_WIDTH, h: BORDER },
    { prefab: 'wall', x: 0, y: 0, w: BORDER, h: WORLD_HEIGHT },
    { prefab: 'wall', x: INNER_MAX_X, y: 0, w: BORDER, h: WORLD_HEIGHT },

    // Obstáculos interiores sólidos para rodear (muros/estructuras de asteroides)
    { prefab: 'wall', x: 560, y: 160, w: 64, h: 360 },
    { prefab: 'wall', x: 860, y: 520, w: 320, h: 64 },
    { prefab: 'wall', x: 1280, y: 200, w: 64, h: 320 },
    { prefab: 'wall', x: 1560, y: 760, w: 380, h: 64 },
    { prefab: 'wall', x: 420, y: 900, w: 360, h: 64 },
    { prefab: 'wall', x: 1080, y: 1080, w: 64, h: 320 },
    { prefab: 'wall', x: 1780, y: 340, w: 200, h: 64 },
    { prefab: 'wall', x: 1980, y: 1100, w: 64, h: 280 },

    // Obstáculos móviles: prefab 'asteroid' usa 'patrol' (behavior estándar del motor)
    { prefab: 'asteroid', x: 960, y: 300, w: 56, h: 56, behaviorOverrides: { patrol: { range: 220, speed: 90 } } },
    { prefab: 'asteroid', x: 1500, y: 1220, w: 56, h: 56, behaviorOverrides: { patrol: { range: 260, speed: 110 } } },

    // Estrellas de energía coleccionables (12 repartidas por todo el sector)
    { prefab: 'star', x: 240, y: 420 },
    { prefab: 'star', x: 720, y: 120 },
    { prefab: 'star', x: 760, y: 680 },
    { prefab: 'star', x: 380, y: 1320 },
    { prefab: 'star', x: 1080, y: 760 },
    { prefab: 'star', x: 1460, y: 120 },
    { prefab: 'star', x: 1460, y: 620 },
    { prefab: 'star', x: 1700, y: 960 },
    { prefab: 'star', x: 2100, y: 200 },
    { prefab: 'star', x: 2180, y: 820 },
    { prefab: 'star', x: 1320, y: 1420 },
    { prefab: 'star', x: 2220, y: 1460 },

    // Nave del jugador (aparece después de los muros para dibujarse encima)
    { prefab: 'ship', x: 120, y: 240 },
  ],
};

// ---------------------------------------------------------------------------
// Escena del ejemplo: crea el World, registra el HUD en pantalla y la cámara.
// ---------------------------------------------------------------------------

export interface PickupCollectedPayload {
  points: number;
}

export class ZeroGScene extends Scene {
  declare world: World;
  score = 0;
  totalPickups = 0;

  private subscribed = false;
  private readonly stars: Array<{ x: number; y: number; r: number }> = [];

  constructor() {
    super();

    // Capa de fondo (fija a pantalla, detrás de todo)
    this.addLayer((ctx) => {
      ctx.fillStyle = '#0b1026';
      ctx.fillRect(0, 0, this.engine.viewportWidth, this.engine.viewportHeight);
    });

    // Campo de estrellas decorativo en coordenadas de MUNDO: al mover la cámara
    // se aprecia claramente el parallax/scroll del mundo respecto al HUD fijo.
    let seed = 42;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 220; i++) {
      this.stars.push({
        x: nextRand() * WORLD_WIDTH,
        y: nextRand() * WORLD_HEIGHT,
        r: 1 + nextRand() * 2,
      });
    }
    this.addWorldLayer((ctx) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      for (const s of this.stars) {
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }
    });

    // Entidades del World (con cámara aplicada por Scene.draw)
    this.addWorldLayer((ctx) => {
      if (this.world) this.world.draw(ctx);
    });

    // HUD en coordenadas de pantalla fijas (addScreenLayer)
    this.addScreenLayer((ctx) => {
      if (!this.world) return;
      ctx.save();
      ctx.fillStyle = 'rgba(11, 16, 38, 0.78)';
      ctx.fillRect(16, 16, 520, 56);
      ctx.strokeStyle = '#a8dadc';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 16, 520, 56);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Energía: ${this.score}/${this.totalPickups}`, 32, 45);

      ctx.font = '20px system-ui, sans-serif';
      ctx.fillStyle = '#a8dadc';
      ctx.textAlign = 'right';
      ctx.fillText('R: reiniciar sector', this.engine.viewportWidth - 24, 45);

      if (this.totalPickups > 0 && this.score >= this.totalPickups) {
        const cx = this.engine.viewportWidth / 2;
        const cy = this.engine.viewportHeight / 2;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(11, 16, 38, 0.88)';
        ctx.fillRect(cx - 430, cy - 80, 860, 160);
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.strokeRect(cx - 430, cy - 80, 860, 160);
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 44px system-ui, sans-serif';
        ctx.fillText('¡Sector completado!', cx, cy - 22);
        ctx.fillStyle = '#ffffff';
        ctx.font = '26px system-ui, sans-serif';
        ctx.fillText('Toda la energía recogida · Pulsa R para jugar otra vez', cx, cy + 36);
      }
      ctx.restore();
    });
  }

  get player(): Entity {
    return this.world.findByTag('player')[0];
  }

  onEnter(): void {
    if (!this.world) {
      this.loadWorld();
    }
    if (!this.subscribed) {
      this.world.events.on('pickup:collected', this.handlePickup);
      this.subscribed = true;
    }
  }

  onExit(): void {
    if (this.subscribed && this.world) {
      this.world.events.off('pickup:collected', this.handlePickup);
      this.subscribed = false;
    }
  }

  private loadWorld(): void {
    this.world = new World(this.engine, { gravity: 0, tileSize: 32 });
    this.world.loadLevel(ZERO_G_LEVEL);
    this.score = 0;
    this.totalPickups = this.world.findByTag('pickup').length;
    const p = this.player;
    if (p) this.world.camera.follow(p);
  }

  reset(): void {
    if (this.world) {
      this.world.events.off('pickup:collected', this.handlePickup);
    }
    this.loadWorld();
    this.world.events.on('pickup:collected', this.handlePickup);
    this.subscribed = true;
  }

  private readonly handlePickup = (payload: PickupCollectedPayload): void => {
    this.score += payload?.points ?? 1;
  };

  update(dt: number): void {
    if (this.engine.input.wasPressed('restart')) {
      this.reset();
      return;
    }
    this.world.update(dt);
  }
}

// ---------------------------------------------------------------------------
// Registro de contenido del ejemplo y fábrica del juego (headless-friendly).
// ---------------------------------------------------------------------------

export const ZERO_G_PREFABS: Record<string, PrefabDef> = {
  wall: {
    color: '#3d405b',
    zIndex: 1,
    tags: ['wall'],
    behaviors: [
      { type: 'shape', shape: 'rect', strokeColor: '#5e6478', lineWidth: 2 },
      { type: 'collider', layer: 'wall', collidesWith: [], solid: true },
    ],
  },
  asteroid: {
    color: '#6d597a',
    zIndex: 2,
    tags: ['wall'],
    behaviors: [
      { type: 'shape', shape: 'rect', strokeColor: '#b56576', lineWidth: 2 },
      { type: 'collider', layer: 'wall', collidesWith: [], solid: true },
      { type: 'patrol', speed: 90, range: 200 },
    ],
  },
  ship: {
    w: 40,
    h: 40,
    color: '#4cc9f0',
    zIndex: 10,
    tags: ['player'],
    behaviors: [
      { type: 'shape', shape: 'rect', strokeColor: '#caf0f8', lineWidth: 3 },
      { type: 'body', gravityScale: 0, boundsEnabled: true },
      { type: 'collider', layer: 'ship', collidesWith: ['wall'], solid: true },
      { type: 'topDown', speed: 320 },
    ],
  },
  star: {
    w: 24,
    h: 24,
    color: '#ffd166',
    zIndex: 5,
    tags: ['pickup'],
    behaviors: [
      { type: 'shape', shape: 'circle', strokeColor: '#fff3b0', lineWidth: 3 },
      { type: 'collider', layer: 'pickup', collidesWith: ['ship'], solid: false },
      { type: 'pickup', points: 1 },
    ],
  },
};

export function registerZeroGContent(engine: Engine): void {
  engine.behaviors.register('topDown', (options) => new TopDown(options as TopDownOptions));
  engine.behaviors.register('pickup', (options) => new Pickup(options as PickupOptions));

  for (const [name, def] of Object.entries(ZERO_G_PREFABS)) {
    if (!engine.prefabs.has(name)) {
      engine.prefabs.define(name, structuredClone(def));
    }
  }
}

export interface ZeroGGameOptions {
  canvas?: HTMLCanvasElement;
  canvasId?: string;
}

export function createZeroGGame(options: ZeroGGameOptions = {}) {
  const engine = new Engine({
    canvas: options.canvas,
    canvasId: options.canvas ? undefined : options.canvasId ?? 'game',
    width: VIEWPORT_WIDTH,
    height: VIEWPORT_HEIGHT,
    gravity: 0,
  });
  engine.input.bind(INPUT_BINDINGS);
  registerZeroGContent(engine);

  const scene = new ZeroGScene();
  engine.scenes.push(scene);

  return { engine, scene };
}

// Auto-arranque solo en navegador cuando existe <canvas id="game">.
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.getElementById('game')) {
    const game = createZeroGGame();
    game.engine.start();
  }
}
