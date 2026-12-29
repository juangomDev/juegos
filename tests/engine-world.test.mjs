import test from 'node:test';
import assert from 'node:assert/strict';
import { createFakeCanvas } from './helpers/fakes.mjs';

const engineUrl = new URL('../dist/engine/index.js', import.meta.url).href;

async function setupEngine(extra = {}) {
  const { Engine } = await import(engineUrl);
  const fake = createFakeCanvas();
  const engine = new Engine({ canvas: fake.canvas, width: 800, height: 450, ...extra });
  return { engine, fake };
}

function defineStandardTestPrefabs(engine) {
  engine.prefabs.define('ground', {
    wTiles: 10,
    hTiles: 1,
    color: '#3a5a40',
    tags: ['ground'],
    behaviors: [
      { type: 'shape', shape: 'rect' },
      { type: 'collider', layer: 'ground', collidesWith: [], solid: true },
    ],
  });
  engine.prefabs.define('player', {
    wTiles: 1,
    hTiles: 2,
    color: '#e63946',
    tags: ['player'],
    behaviors: [
      { type: 'shape', shape: 'rect' },
      { type: 'body', gravityScale: 1 },
      { type: 'collider', layer: 'player', collidesWith: ['ground'], solid: true },
      { type: 'platformer', speed: 240, jumpVelocity: -720 },
    ],
  });
  engine.prefabs.define('coin', {
    w: 20,
    h: 20,
    color: '#ffca3a',
    tags: ['coin'],
    behaviors: [
      { type: 'shape', shape: 'circle', strokeColor: '#fff3b0', lineWidth: 3 },
      { type: 'collider', layer: 'coin', collidesWith: ['player'], solid: false },
    ],
  });
}

test('Entity y Behavior: tags, getBehavior, prioridades estables y registro por tipo', async () => {
  const { World, Entity, Behavior, BehaviorRegistry } = await import(engineUrl);
  const { engine } = await setupEngine();

  const order = [];
  class TagBehavior extends Behavior {
    constructor(tag, priority = 0) {
      super();
      this.type = 'tag';
      this.tag = tag;
      this.priority = priority;
    }
    onUpdate() {
      order.push(this.tag);
    }
    toSpec() {
      return { type: this.type, tag: this.tag, priority: this.priority };
    }
  }

  engine.behaviors.register('tag', (opts) => new TagBehavior(opts.tag, opts.priority ?? 0));
  assert.ok(engine.behaviors.has('tag'));
  assert.throws(() => engine.behaviors.create({ type: 'no-existe' }), /no-existe/);

  const registry = new BehaviorRegistry();
  assert.equal(typeof registry.create, 'function');

  const entity = new Entity({ x: 10, y: 20, w: 30, h: 40, tags: ['enemy'] });
  assert.equal(entity.spawnX, 10);
  assert.equal(entity.spawnY, 20);
  assert.ok(entity.hasTag('enemy'));
  assert.ok(!entity.hasTag('player'));

  entity.addBehavior(new TagBehavior('second', 0));
  entity.addBehavior(new TagBehavior('first', -10));
  entity.addBehavior(new TagBehavior('third', 0));
  assert.equal(entity.getBehaviorByType('tag').tag, 'first');

  const world = new World(engine, { gravity: 0 });
  world.addEntity(entity);
  world.update(1 / 60);
  assert.deepEqual(order, ['first', 'second', 'third']);
});

test('PrefabRegistry: serialización pura, validación de types únicos y overrides por instancia', async () => {
  const { World } = await import(engineUrl);
  const { engine } = await setupEngine();
  defineStandardTestPrefabs(engine);

  assert.throws(
    () =>
      engine.prefabs.define('invalido', {
        behaviors: [
          { type: 'body' },
          { type: 'body' },
        ],
      }),
    /duplicado/i
  );

  const world = new World(engine, { tileSize: 32, gravity: 500 });
  const p = world.spawn('player', {
    col: 3,
    row: 5,
    behaviorOverrides: { platformer: { speed: 999 } },
  });

  assert.equal(p.x, 96);
  assert.equal(p.y, 160);
  assert.equal(p.w, 32);
  assert.equal(p.h, 64);
  assert.equal(p.w, p.h / 2);
  assert.ok(p.hasTag('player'));
  const platformer = p.behaviors.find((b) => b.type === 'platformer');
  assert.equal(platformer.speed, 999);
  assert.equal(platformer.jumpVelocity, -720, 'merge superficial conserva el resto de opciones');

  const serializable = p.behaviors.map((b) => b.toSpec());
  const json = JSON.stringify(serializable);
  assert.ok(json.includes('"speed":999'));
  assert.throws(() => world.spawn('fantasma'), /fantasma/);
});

test('World.loadLevel: round-trip JSON puro reproduce entidades, gravedad y bounds', async () => {
  const { World } = await import(engineUrl);
  const { engine } = await setupEngine({ gravity: 999 });
  defineStandardTestPrefabs(engine);

  const levelData = {
    gravity: 0,
    tileSize: 40,
    bounds: { minX: 0, maxX: 2000, minY: 0 },
    cameraBounds: { minX: 0, minY: 0, maxX: 2000, maxY: 1000 },
    instances: [
      { prefab: 'ground', col: 0, row: 10, wTiles: 50, hTiles: 1 },
      { prefab: 'player', col: 2, row: 8 },
      { prefab: 'coin', x: 123, y: 456, behaviorOverrides: {} },
    ],
  };

  const cloned = JSON.parse(JSON.stringify(levelData));
  const world = new World(engine, { gravity: 999 });
  world.loadLevel(cloned);
  world.paused = true; // debe resetearse al cargar otro nivel
  world.loadLevel(JSON.parse(JSON.stringify(levelData)));

  assert.equal(world.gravity, 0, 'gravity: 0 del nivel sobrescribe la gravedad global');
  assert.equal(world.tileSize, 40);
  assert.equal(world.entities.length, 3);
  const ground = world.entities[0];
  assert.equal(ground.w, 50 * 40);
  assert.equal(ground.y, 10 * 40);
  assert.deepEqual(world.bounds, { minX: 0, maxX: 2000, minY: 0 });

  // Nivel sin gravity explícita vuelve a la gravedad por defecto del World
  world.loadLevel({ instances: [] });
  assert.equal(world.gravity, 999);
  assert.equal(world.entities.length, 0);
});

test('Salto: altura máxima en World es idéntica a la física pura original (tolerancia 1px)', async () => {
  const { World, applyGravity, jump, resolveVertical } = await import(engineUrl);
  const { engine } = await setupEngine({ gravity: 2160 });
  defineStandardTestPrefabs(engine);

  const gravity = 2160;
  const jumpVelocity = -720;
  const dt = 1 / 60;

  // Referencia pura (igual que el juego original)
  const pure = { x: 64, y: 640 - 64, w: 32, h: 64, velX: 0, velY: 0, onGround: true };
  const floor = [{ x: 0, y: 640, w: 1600, h: 32 }];
  let pureMinY = pure.y;
  for (let f = 0; f < 120; f++) {
    applyGravity(pure, gravity, dt);
    if (f === 5 && pure.onGround) jump(pure, jumpVelocity);
    pure.onGround = false;
    pure.x += pure.velX * dt;
    pure.y += pure.velY * dt;
    pure.onGround = resolveVertical(pure, floor).onGround;
    pureMinY = Math.min(pureMinY, pure.y);
  }

  // Mismo salto dentro de World + prefabs
  const world = new World(engine, { gravity: 2160, tileSize: 32 });
  world.loadLevel({
    tileSize: 32,
    gravity: 2160,
    instances: [
      { prefab: 'ground', x: 0, y: 640, w: 1600, h: 32 },
      { prefab: 'player', x: 64, y: 640 - 64 },
    ],
  });
  const player = world.findByTag('player')[0];
  engine.input.bind({ jump: ['Space'], left: ['ArrowLeft'], right: ['ArrowRight'] });

  let worldMinY = player.y;
  for (let f = 0; f < 120; f++) {
    if (f === 5) engine.input.keyDown('Space');
    world.update(dt);
    engine.input.endFrame();
    if (f === 5) engine.input.keyUp('Space');
    worldMinY = Math.min(worldMinY, player.y);
  }

  assert.ok(Math.abs(pureMinY - worldMinY) < 1, `altura pura ${pureMinY} vs world ${worldMinY}`);
});

test('Triggers y colas diferidas: recoger 2 monedas en el mismo frame no salta ninguna', async () => {
  const { World, Behavior } = await import(engineUrl);
  const { engine } = await setupEngine();
  defineStandardTestPrefabs(engine);

  class Pickup extends Behavior {
    constructor() {
      super();
      this.type = 'pickup';
      this.collected = 0;
    }
    onOverlap(entity, other, ctx) {
      if (!other.hasTag('player') || !entity.active) return;
      ctx.world.destroy(entity);
      ctx.events.emit('coin:collected', { x: entity.x });
    }
    toSpec() {
      return { type: 'pickup' };
    }
  }

  engine.behaviors.register('pickup', () => new Pickup());
  engine.prefabs.define('pickupCoin', {
    w: 20,
    h: 20,
    tags: ['coin'],
    behaviors: [
      { type: 'collider', layer: 'coin', collidesWith: ['player'], solid: false },
      { type: 'pickup' },
    ],
  });

  const world = new World(engine, { gravity: 0 });
  let collectedEvents = 0;
  world.events.on('coin:collected', () => {
    collectedEvents += 1;
  });

  world.spawn('player', { x: 100, y: 100 });
  world.spawn('pickupCoin', { x: 100, y: 100 });
  world.spawn('pickupCoin', { x: 105, y: 100 });

  world.update(1 / 60);
  assert.equal(collectedEvents, 2, 'ambas monedas emitieron su evento');
  assert.equal(world.findByTag('coin').length, 0, 'ninguna moneda quedó sin recoger');
  assert.equal(world.entities.length, 1, 'solo queda el jugador en el world');

  // Además: spawn durante update no rompe el recorrido del frame
  const { Behavior: B } = await import(engineUrl);
  class Spawner extends B {
    constructor() {
      super();
      this.type = 'spawner';
      this.done = false;
    }
    onUpdate(_e, ctx) {
      if (this.done) return;
      this.done = true;
      ctx.world.spawn('coin', { x: 500, y: 500 });
    }
    toSpec() {
      return { type: 'spawner' };
    }
  }
  engine.behaviors.register('spawner', () => new Spawner());
  world.spawn('coin', { x: 10, y: 10, behaviorOverrides: {} }).addBehavior(new Spawner());
  world.update(1 / 60);
  assert.ok(world.entities.some((e) => e.x === 500 && e.y === 500));
});

test('Capas de colisión (layer / collidesWith) filtran overlaps y sólidos', async () => {
  const { World, Behavior } = await import(engineUrl);
  const { engine } = await setupEngine();

  let overlaps = 0;
  class Counter extends Behavior {
    constructor() {
      super();
      this.type = 'counter';
    }
    onOverlap() {
      overlaps += 1;
    }
    toSpec() {
      return { type: 'counter' };
    }
  }
  engine.behaviors.register('counter', () => new Counter());

  const make = (name, layer, collidesWith, solid) =>
    engine.prefabs.define(name, {
      w: 20,
      h: 20,
      behaviors: [
        { type: 'collider', layer, collidesWith, solid },
        { type: 'counter' },
      ],
    });

  make('a', 'enemy', ['player'], false);
  make('b', 'obstacle', [], false);

  const world = new World(engine, { gravity: 0 });
  world.spawn('a', { x: 0, y: 0 });
  world.spawn('b', { x: 0, y: 0 }); // capas incompatibles
  world.update(1 / 60);
  assert.equal(overlaps, 0, 'sin capa coincidente no hay onOverlap');

  // Si una de las dos partes declara colisión con la capa de la otra, sí se avisa
  const world2 = new World(engine, { gravity: 0 });
  make('c', 'player', ['enemy'], false);
  world2.spawn('a', { x: 0, y: 0 });
  world2.spawn('c', { x: 0, y: 0 });
  world2.update(1 / 60);
  assert.equal(overlaps, 2, 'se avisa a ambas entidades de la pareja');
});

test('world.bounds limita lados y techo pero deja caer por abajo si no hay maxY; gravedad 0 flota', async () => {
  const { World } = await import(engineUrl);
  const { engine } = await setupEngine();
  defineStandardTestPrefabs(engine);

  engine.prefabs.define('moverBox', {
    w: 32,
    h: 32,
    tags: ['player'],
    behaviors: [
      { type: 'body', gravityScale: 1 },
      { type: 'collider', layer: 'player', collidesWith: [], solid: true },
    ],
  });

  const world = new World(engine, { gravity: 500 });
  world.loadLevel({
    gravity: 0,
    bounds: { minX: 0, maxX: 400, minY: 0 }, // sin maxY
    instances: [{ prefab: 'moverBox', x: 10, y: 10 }],
  });
  const player = world.findByTag('player')[0];
  const body = player.behaviors.find((b) => b.type === 'body');

  // Gravedad 0: sin velocidad propia flota en el sitio
  world.update(1);
  assert.equal(player.y, 10, 'gravedad 0 mantiene la altura');
  assert.equal(body.velY, 0);

  body.velX = -100;
  body.velY = -100;
  world.update(1);
  assert.equal(player.x, 0, 'minX acota por la izquierda');
  assert.equal(player.y, 0, 'minY acota por arriba');

  body.velX = 1000;
  world.update(1);
  assert.equal(player.x + player.w, 400, 'maxX acota por la derecha (x + w)');

  body.velX = 0;
  body.velY = 100;
  player.y = 1000;
  world.update(1);
  assert.ok(player.y > 1000, 'sin maxY el jugador puede caer por debajo del nivel');
});

test('Prioridad de behaviors y world.paused: una regla puede terminar el nivel antes del salto físico', async () => {
  const { World, Behavior } = await import(engineUrl);
  const { engine } = await setupEngine();
  defineStandardTestPrefabs(engine);

  class GoalRule extends Behavior {
    constructor() {
      super();
      this.type = 'goalRule';
      this.priority = -10;
    }
    onUpdate(entity, ctx) {
      if (ctx.input.wasPressed('jump')) {
        ctx.world.paused = true; // aborta el resto de fases y behaviors de este tick
      }
    }
    toSpec() {
      return { type: 'goalRule' };
    }
  }
  engine.behaviors.register('goalRule', () => new GoalRule());
  engine.prefabs.define('playerWithGoal', {
    w: 32,
    h: 64,
    tags: ['player'],
    behaviors: [
      { type: 'body' },
      { type: 'collider', layer: 'player', collidesWith: ['ground'], solid: true },
      { type: 'platformer', jumpVelocity: -720 },
      { type: 'goalRule' }, // priority -10 corre antes que platformer (0) aunque esté al final
    ],
  });

  const world = new World(engine, { gravity: 2160 });
  world.spawn('ground', { x: 0, y: 200, w: 500, h: 32 });
  const p = world.spawn('playerWithGoal', { x: 50, y: 136 }); // apoyado en suelo y=200
  world.update(1 / 60);
  const body = p.behaviors.find((b) => b.type === 'body');
  assert.equal(body.onGround, true);

  engine.input.bind({ jump: ['Space'] });
  engine.input.keyDown('Space');
  world.update(1 / 60);
  assert.equal(world.paused, true);
  assert.equal(body.velY, 0, 'no llegó a aplicarse el salto físico');
});

test('Camera2D: follow centra en el objetivo y respeta cameraBounds incluso con mundo pequeño', async () => {
  const { Camera2D, World } = await import(engineUrl);
  const { engine } = await setupEngine();

  const cam = new Camera2D({ viewportWidth: 800, viewportHeight: 450 });
  cam.bounds = { minX: 0, minY: 0, maxX: 2400, maxY: 1600 };
  const target = { x: 1500, y: 800, w: 32, h: 64 };
  cam.follow(target);
  assert.equal(cam.x, 1500 + 16 - 400);
  assert.equal(cam.y, 800 + 32 - 225);

  target.x = 0;
  target.y = 0;
  cam.update();
  assert.equal(cam.x, 0);
  assert.equal(cam.y, 0);

  target.x = 5000;
  target.y = 5000;
  cam.update();
  assert.equal(cam.x, 2400 - 800);
  assert.equal(cam.y, 1600 - 450);

  // World integra camera.bounds desde LevelData.cameraBounds
  const world = new World(engine);
  world.loadLevel({
    cameraBounds: { minX: 0, minY: 0, maxX: 1200, maxY: 900 },
    instances: [],
  });
  assert.equal(world.camera.bounds.maxX, 1200);
});

test('Scene: addScreenLayer dibuja sin cámara y addWorldLayer dibuja con translate(-cam.x, -cam.y)', async () => {
  const { Scene, Camera2D } = await import(engineUrl);
  const fake = createFakeCanvas();
  const scene = new Scene();
  scene.engine = {
    viewportWidth: 800,
    viewportHeight: 450,
    input: { isDown: () => false, wasPressed: () => false },
  };
  scene.camera = new Camera2D({ viewportWidth: 800, viewportHeight: 450 });
  scene.camera.x = 300;
  scene.camera.y = 120;

  const events = [];
  scene.addScreenLayer(() => events.push('screen'));
  scene.addWorldLayer((ctx) => events.push(`world`));
  // Espía del orden real sobre un ctx que registra llamadas translate/restore
  const calls = [];
  const ctx = new Proxy(fake.ctx, {
    get(target, prop) {
      if (prop === 'translate') return (x, y) => calls.push(['translate', x, y]);
      if (prop === 'save') return () => calls.push(['save']);
      if (prop === 'restore') return () => calls.push(['restore']);
      if (typeof target[prop] === 'function') return target[prop].bind(target);
      return target[prop];
    },
  });
  scene.addScreenLayer(() => calls.push(['screenDraw']));
  scene.addWorldLayer(() => calls.push(['worldDraw']));

  scene.draw(ctx);
  const idxScreen = calls.findIndex((c) => c[0] === 'screenDraw');
  const idxWorld = calls.findIndex((c) => c[0] === 'worldDraw');
  const idxTranslate = calls.findIndex((c) => c[0] === 'translate' && c[1] === -300 && c[2] === -120);
  const idxRestore = calls.findIndex((c) => c[0] === 'restore');
  assert.ok(idxScreen !== -1 && idxWorld !== -1);
  assert.ok(idxTranslate !== -1 && idxTranslate < idxWorld, 'worldLayer se dibuja después de translate(-cam)');
  assert.ok(idxWorld < idxScreen, 'screenLayer (HUD) se dibuja DESPUÉS de worldLayer para quedar encima');
  assert.ok(
    idxRestore !== -1 && idxRestore < idxScreen,
    'screenLayer se dibuja tras restore(), sin la transformación de cámara'
  );
});

test('Patrol y ShapeRenderer: patrulla oscila sin pasarse del rango y dibuja formas', async () => {
  const { World } = await import(engineUrl);
  const { engine, fake } = await setupEngine();
  engine.prefabs.define('patroller', {
    w: 32,
    h: 32,
    color: '#b56576',
    behaviors: [
      { type: 'shape', shape: 'rect' },
      { type: 'patrol', speed: 100, range: 80 },
    ],
  });

  const world = new World(engine, { gravity: 0 });
  const e = world.spawn('patroller', { x: 100, y: 50 });
  let minX = e.x;
  let maxX = e.x;
  for (let i = 0; i < 240; i++) {
    world.update(1 / 60);
    minX = Math.min(minX, e.x);
    maxX = Math.max(maxX, e.x);
  }
  assert.ok(minX >= 100 - 1e-6, `minX ${minX} >= 100`);
  assert.ok(maxX <= 180 + 1e-6, `maxX ${maxX} <= 180`);
  assert.ok(maxX - minX > 70, 'recorre la mayor parte del rango');

  // ShapeRenderer rect y circle dibujan sin lanzar errores
  world.draw(fake.ctx);
  assert.ok(fake.fills.length >= 1);
});

test('Colisión sólida cinemática (patrol): un sólido móvil no atraviesa un Body2D en reposo (velX=velY=0)', async () => {
  const { World } = await import(engineUrl);
  const { engine } = await setupEngine();
  engine.prefabs.define('kinematicPatrol', {
    w: 32,
    h: 32,
    color: '#6d597a',
    behaviors: [
      { type: 'collider', layer: 'wall', collidesWith: [], solid: true },
      { type: 'patrol', speed: 120, range: 200 },
    ],
  });
  engine.prefabs.define('floatingBody', {
    w: 32,
    h: 32,
    color: '#4cc9f0',
    behaviors: [
      { type: 'body', gravityScale: 0, boundsEnabled: true },
      { type: 'collider', layer: 'ship', collidesWith: ['wall'], solid: true },
    ],
  });

  const world = new World(engine, { gravity: 0, bounds: { minX: 0, minY: 0, maxX: 800, maxY: 400 } });
  const mover = world.spawn('kinematicPatrol', { x: 40, y: 100 });
  const body = world.spawn('floatingBody', { x: 120, y: 100 });
  const overlaps = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  let overlapFrames = 0;
  for (let i = 0; i < 300; i++) {
    world.update(1 / 60); // sin input: body se queda quieto (velX = velY = 0)
    assert.equal(body.getBehaviorByType('body').velX, 0);
    assert.equal(body.getBehaviorByType('body').velY, 0);
    if (overlaps(mover, body)) overlapFrames++;
  }
  assert.equal(overlapFrames, 0, `solapamientos entre sólido móvil y cuerpo quieto: ${overlapFrames}`);
});

test('Colisión sólida cinemática (patrol): se bloquea contra cuerpo apoyado en muro estático sin atravesarlo', async () => {
  const { World } = await import(engineUrl);
  const { engine } = await setupEngine();
  engine.prefabs.define('kinematicPatrol2', {
    w: 32,
    h: 32,
    behaviors: [
      { type: 'collider', layer: 'wall', collidesWith: [], solid: true },
      { type: 'patrol', speed: 120, range: 200 },
    ],
  });
  engine.prefabs.define('staticWall', {
    w: 32,
    h: 200,
    behaviors: [{ type: 'collider', layer: 'wall', collidesWith: [], solid: true }],
  });
  engine.prefabs.define('floatingBody2', {
    w: 32,
    h: 32,
    behaviors: [
      { type: 'body', gravityScale: 0, boundsEnabled: true },
      { type: 'collider', layer: 'ship', collidesWith: ['wall'], solid: true },
    ],
  });

  const world = new World(engine, { gravity: 0, bounds: { minX: 0, minY: 0, maxX: 800, maxY: 400 } });
  const mover = world.spawn('kinematicPatrol2', { x: 40, y: 100 });
  // Body pegado a la pared estática en x=168 (body ocupa 136..168)
  const wall = world.spawn('staticWall', { x: 168, y: 50 });
  const body = world.spawn('floatingBody2', { x: 136, y: 100 });
  const overlaps = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  for (let i = 0; i < 300; i++) {
    world.update(1 / 60);
    assert.equal(overlaps(body, wall), false, `frame ${i}: body penetra el muro estático`);
    assert.equal(overlaps(mover, body), false, `frame ${i}: mover solapa al body comprimido`);
  }
  assert.ok(mover.x + mover.w <= body.x + 1e-6, 'el sólido móvil queda a la izquierda del cuerpo, nunca detrás');
});
