import {
  Engine,
  Scene,
  World,
  Behavior,
  type BehaviorContext,
  type BehaviorSpec,
  type ColliderShape,
  type Entity,
  type LevelData,
  type PrefabDef,
  intersectsShapes,
  toWorldShape,
} from '../../engine/index.js';

export const VIEWPORT_WIDTH = 1600;
export const VIEWPORT_HEIGHT = 900;
export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 900;

export const INPUT_BINDINGS: Record<string, readonly string[]> = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  restart: ['KeyR'],
  cycle: ['Space', 'Enter'],
};

interface DraggableOptions {
  speed?: number;
  label?: string;
}

class Draggable extends Behavior {
  readonly type = 'draggable';
  speed: number;
  label: string;

  constructor(options: DraggableOptions = {}) {
    super();
    this.speed = typeof options.speed === 'number' ? options.speed : 340;
    this.label = typeof options.label === 'string' ? options.label : 'Figura';
  }

  onUpdate(entity: Entity, ctx: BehaviorContext): void {
    const dx = Number(ctx.input.isDown('right')) - Number(ctx.input.isDown('left'));
    const dy = Number(ctx.input.isDown('down')) - Number(ctx.input.isDown('up'));
    const len = Math.hypot(dx, dy) || 1;
    entity.x += (dx / len) * this.speed * ctx.dt;
    entity.y += (dy / len) * this.speed * ctx.dt;

    const minX = 20;
    const minY = 136;
    const maxX = WORLD_WIDTH - entity.w - 20;
    const maxY = WORLD_HEIGHT - entity.h - 20;
    entity.x = Math.max(minX, Math.min(maxX, entity.x));
    entity.y = Math.max(minY, Math.min(maxY, entity.y));
  }

  toSpec(): BehaviorSpec {
    return { type: this.type, speed: this.speed, label: this.label };
  }
}

interface ShapeInfo {
  name: string;
  shape: ColliderShape;
}

const SHAPES: ShapeInfo[] = [
  { name: 'Rectángulo', shape: { type: 'rect' } },
  { name: 'Círculo', shape: { type: 'circle' } },
  { name: 'Cápsula', shape: { type: 'capsule', radius: 28, halfLength: 54, angle: 0 } },
  {
    name: 'Triángulo',
    shape: {
      type: 'polygon',
      points: [
        { x: 0, y: -68 },
        { x: 72, y: 58 },
        { x: -72, y: 58 },
      ],
    },
  },
  {
    name: 'Rombo',
    shape: {
      type: 'polygon',
      points: [
        { x: 0, y: -70 },
        { x: 54, y: 0 },
        { x: 0, y: 70 },
        { x: -54, y: 0 },
      ],
    },
  },
];

export const FORMAS_LEVEL: LevelData = {
  gravity: 0,
  tileSize: 32,
  bounds: { minX: 0, minY: 0, maxX: WORLD_WIDTH, maxY: WORLD_HEIGHT },
  cameraBounds: { minX: 0, minY: 0, maxX: WORLD_WIDTH, maxY: WORLD_HEIGHT },
  instances: [
    { prefab: 'playerShape', x: 180, y: 340 },
    { prefab: 'rectObstacle', x: 560, y: 220 },
    { prefab: 'circleObstacle', x: 980, y: 260 },
    { prefab: 'capsuleObstacle', x: 620, y: 560 },
    { prefab: 'triangleObstacle', x: 1120, y: 560 },
    { prefab: 'diamondObstacle', x: 1320, y: 220 },
  ],
};

export class FormasScene extends Scene {
  declare world: World;
  activeIndex = 0;
  collisions = 0;
  lastContacts: string[] = [];

  constructor() {
    super();
    this.addLayer((ctx) => {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, this.engine.viewportWidth, this.engine.viewportHeight);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= WORLD_WIDTH; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, WORLD_HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y <= WORLD_HEIGHT; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WORLD_WIDTH, y);
        ctx.stroke();
      }
    });

    this.addWorldLayer((ctx) => {
      if (this.world) this.world.draw(ctx);
    });

    this.addScreenLayer((ctx) => {
      const p = this.player;
      const shapeName = p ? this.currentShapeName(p) : '—';
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.fillRect(20, 16, this.engine.viewportWidth - 40, 104);
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 16, this.engine.viewportWidth - 40, 104);
      ctx.fillStyle = '#f9fafb';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(`Demo de colisiones geométricas — Figura activa: ${shapeName}`, 36, 34);
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillStyle = '#bfdbfe';
      ctx.fillText(
        `Flechas/WASD mover · Espacio/Enter cambiar figura · R reiniciar · Colisiones detectadas: ${this.collisions}`,
        36,
        74
      );
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '22px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(
        this.lastContacts.length ? `Chocando con: ${this.lastContacts.join(', ')}` : 'Sin colisión',
        this.engine.viewportWidth - 36,
        34
      );
      ctx.restore();
    });
  }

  get player(): Entity {
    return this.world.findByTag('player')[0];
  }

  private currentShapeName(player: Entity): string {
    const draggable = player.getBehaviorByType('draggable') as Draggable | undefined;
    return draggable?.label ?? 'Figura';
  }

  onEnter(): void {
    if (!this.world) this.loadWorld();
  }

  private loadWorld(): void {
    this.world = new World(this.engine, { gravity: 0, tileSize: 32 });
    this.world.loadLevel(FORMAS_LEVEL);
    this.activeIndex = 0;
    this.collisions = 0;
    this.lastContacts = [];
    this.applyShapeToPlayer();
  }

  private applyShapeToPlayer(): void {
    const player = this.player;
    if (!player) return;
    const info = SHAPES[this.activeIndex % SHAPES.length];
    const shape = player.getBehaviorByType('shape') as unknown as {
      shape?: string;
      shapeSpec?: ColliderShape;
    };
    const collider = player.getBehaviorByType('collider') as unknown as { shape?: ColliderShape };
    const draggable = player.getBehaviorByType('draggable') as Draggable | undefined;
    if (shape) {
      shape.shape = info.shape.type;
      shape.shapeSpec = info.shape;
    }
    if (collider) collider.shape = info.shape;
    if (draggable) draggable.label = info.name;
  }

  update(dt: number): void {
    if (this.engine.input.wasPressed('restart')) {
      this.loadWorld();
      return;
    }
    if (this.engine.input.wasPressed('cycle')) {
      this.activeIndex = (this.activeIndex + 1) % SHAPES.length;
      this.applyShapeToPlayer();
    }
    this.world.update(dt);
    this.refreshCollisions();
  }

  private refreshCollisions(): void {
    const player = this.player;
    if (!player) return;
    const pCol = player.getBehaviorByType('collider') as unknown as { shape: ColliderShape } | undefined;
    if (!pCol) return;
    const pShape = toWorldShape(player, pCol.shape);
    const contacts: string[] = [];
    for (const other of this.world.entities) {
      if (other === player || !other.active || !other.hasTag('obstacle')) continue;
      const c = other.getBehaviorByType('collider') as unknown as { shape: ColliderShape } | undefined;
      if (!c) continue;
      if (intersectsShapes(pShape, toWorldShape(other, c.shape))) {
        const label = (other.getBehaviorByType('label') as Label | undefined)?.text ?? 'figura';
        contacts.push(label);
      }
    }
    this.lastContacts = contacts;
    this.collisions = contacts.length;

    for (const e of this.world.entities) {
      const shape = e.getBehaviorByType('shape') as unknown as { strokeColor?: string; lineWidth?: number };
      if (!shape) continue;
      if (e === player) {
        shape.strokeColor = contacts.length ? '#f87171' : '#93c5fd';
        shape.lineWidth = contacts.length ? 5 : 3;
      } else if (e.hasTag('obstacle')) {
        const label = (e.getBehaviorByType('label') as Label | undefined)?.text ?? '';
        const hit = contacts.includes(label);
        shape.strokeColor = hit ? '#f87171' : '#d1d5db';
        shape.lineWidth = hit ? 5 : 2;
      }
    }
  }
}

class Label extends Behavior {
  readonly type = 'label';
  text: string;
  constructor(text: string) {
    super();
    this.text = text;
  }
  toSpec(): BehaviorSpec {
    return { type: this.type, text: this.text };
  }
}

export const FORMAS_PREFABS: Record<string, PrefabDef> = {
  playerShape: {
    w: 160,
    h: 160,
    color: '#60a5fa',
    zIndex: 10,
    tags: ['player'],
    behaviors: [
      { type: 'shape', shape: { type: 'rect' }, strokeColor: '#93c5fd', lineWidth: 3 },
      { type: 'collider', layer: 'player', collidesWith: ['obstacle'], solid: false, shape: { type: 'rect' } },
      { type: 'draggable', speed: 360, label: 'Rectángulo' },
    ],
  },
  rectObstacle: {
    w: 160,
    h: 120,
    color: '#34d399',
    zIndex: 2,
    tags: ['obstacle'],
    behaviors: [
      { type: 'shape', shape: { type: 'rect' }, strokeColor: '#d1d5db', lineWidth: 2 },
      { type: 'collider', layer: 'obstacle', collidesWith: ['player'], solid: false, shape: { type: 'rect' } },
      { type: 'label', text: 'Rectángulo' },
    ],
  },
  circleObstacle: {
    w: 150,
    h: 150,
    color: '#f59e0b',
    zIndex: 2,
    tags: ['obstacle'],
    behaviors: [
      { type: 'shape', shape: { type: 'circle' }, strokeColor: '#d1d5db', lineWidth: 2 },
      { type: 'collider', layer: 'obstacle', collidesWith: ['player'], solid: false, shape: { type: 'circle' } },
      { type: 'label', text: 'Círculo' },
    ],
  },
  capsuleObstacle: {
    w: 180,
    h: 90,
    color: '#a78bfa',
    zIndex: 2,
    tags: ['obstacle'],
    behaviors: [
      {
        type: 'shape',
        shape: { type: 'capsule', radius: 28, halfLength: 54, angle: 0 },
        strokeColor: '#d1d5db',
        lineWidth: 2,
      },
      {
        type: 'collider',
        layer: 'obstacle',
        collidesWith: ['player'],
        solid: false,
        shape: { type: 'capsule', radius: 28, halfLength: 54, angle: 0 },
      },
      { type: 'label', text: 'Cápsula' },
    ],
  },
  triangleObstacle: {
    w: 160,
    h: 160,
    color: '#f472b6',
    zIndex: 2,
    tags: ['obstacle'],
    behaviors: [
      {
        type: 'shape',
        shape: {
          type: 'polygon',
          points: [
            { x: 0, y: -68 },
            { x: 72, y: 58 },
            { x: -72, y: 58 },
          ],
        },
        strokeColor: '#d1d5db',
        lineWidth: 2,
      },
      {
        type: 'collider',
        layer: 'obstacle',
        collidesWith: ['player'],
        solid: false,
        shape: {
          type: 'polygon',
          points: [
            { x: 0, y: -68 },
            { x: 72, y: 58 },
            { x: -72, y: 58 },
          ],
        },
      },
      { type: 'label', text: 'Triángulo' },
    ],
  },
  diamondObstacle: {
    w: 140,
    h: 160,
    color: '#2dd4bf',
    zIndex: 2,
    tags: ['obstacle'],
    behaviors: [
      {
        type: 'shape',
        shape: {
          type: 'polygon',
          points: [
            { x: 0, y: -70 },
            { x: 54, y: 0 },
            { x: 0, y: 70 },
            { x: -54, y: 0 },
          ],
        },
        strokeColor: '#d1d5db',
        lineWidth: 2,
      },
      {
        type: 'collider',
        layer: 'obstacle',
        collidesWith: ['player'],
        solid: false,
        shape: {
          type: 'polygon',
          points: [
            { x: 0, y: -70 },
            { x: 54, y: 0 },
            { x: 0, y: 70 },
            { x: -54, y: 0 },
          ],
        },
      },
      { type: 'label', text: 'Rombo' },
    ],
  },
};

export function registerFormasContent(engine: Engine): void {
  if (!engine.behaviors.has('draggable')) {
    engine.behaviors.register('draggable', (options) => new Draggable(options as DraggableOptions));
  }
  if (!engine.behaviors.has('label')) {
    engine.behaviors.register('label', (options) => new Label(String((options as { text?: string }).text ?? '')));
  }
  for (const [name, def] of Object.entries(FORMAS_PREFABS)) {
    if (!engine.prefabs.has(name)) engine.prefabs.define(name, def);
  }
}

export interface FormasGameOptions {
  canvas?: HTMLCanvasElement;
  canvasId?: string;
  width?: number;
  height?: number;
}

export function createFormasGame(options: FormasGameOptions = {}) {
  const engine = new Engine({
    canvas: options.canvas,
    canvasId: options.canvas ? undefined : (options.canvasId ?? 'game'),
    width: options.width ?? VIEWPORT_WIDTH,
    height: options.height ?? VIEWPORT_HEIGHT,
    gravity: 0,
  });
  registerFormasContent(engine);
  engine.input.bind(INPUT_BINDINGS);
  const scene = new FormasScene();
  engine.scenes.push(scene);
  return { engine, scene };
}

export function isBrowserRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    typeof document.getElementById === 'function'
  );
}

export function autoBoot(): ReturnType<typeof createFormasGame> | undefined {
  if (!isBrowserRuntime()) return undefined;
  if (!document.getElementById('game')) return undefined;
  const game = createFormasGame();
  game.engine.start();
  return game;
}

autoBoot();