import test from 'node:test';
import assert from 'node:assert/strict';
import { createFakeCanvas, createMemoryStorage } from './helpers/fakes.mjs';

const root = new URL('../dist/', import.meta.url);
const url = (rel) => new URL(rel, root).href;

async function loadModules() {
  const [main, config, levelBuilder, levelData, prefabs, gameState, storage, engineMod] =
    await Promise.all([
      import(url('games/plataformas/main.js')),
      import(url('games/plataformas/config.js')),
      import(url('games/plataformas/levelBuilder.js')),
      import(url('games/plataformas/levelData.js')),
      import(url('games/plataformas/prefabs.js')),
      import(url('games/plataformas/gameState.js')),
      import(url('games/plataformas/storage.js')),
      import(url('engine/index.js')),
    ]);
  return { main, config, levelBuilder, levelData, prefabs, gameState, storage, engineMod };
}

async function makeGame({ storage } = {}) {
  const { createPlatformerGame } = await import(url('games/plataformas/main.js'));
  const { HEIGHT } = await import(url('games/plataformas/config.js'));
  const fake = createFakeCanvas();
  const memory = storage ?? createMemoryStorage();
  const game = createPlatformerGame({ canvas: fake.canvas, storage: memory });
  const step = (n = 1, dt = 1 / 60) => {
    for (let i = 0; i < n; i++) game.engine.step(dt);
  };
  const tap = (code) => {
    game.engine.input.keyDown(code);
    step(1);
    game.engine.input.keyUp(code);
    // No hacemos step extra aquí: quien necesite más frames llama a step()
  };
  const goToLevel1 = () => {
    tap('Enter'); // menú -> selector
    tap('Enter'); // selector -> nivel 1
  };
  return { game, fake, memory, HEIGHT, step, tap, goToLevel1 };
}

function getBody(entity) {
  return entity.getBehaviorByType('body');
}

test('Fase D: importar módulos del juego en Node no produce side-effects de DOM', async () => {
  assert.equal(typeof globalThis.document, 'undefined');
  assert.equal(typeof globalThis.window, 'undefined');
  await loadModules();
  assert.ok(true);
});

test('FONT conserva tamaños exactos del usuario y añade hint; física sin cambios', async () => {
  const { config } = await loadModules();
  const { FONT, PHYSICS, PLAYER, INPUT_BINDINGS } = config;
  assert.equal(FONT.title, 'bold 60px system-ui, sans-serif');
  assert.equal(FONT.body, '36px system-ui, sans-serif');
  assert.equal(FONT.winTitle, 'bold 100px system-ui, sans-serif');
  assert.equal(FONT.winBody, '30px system-ui, sans-serif');
  assert.equal(FONT.hud, 'bold 28px system-ui, sans-serif');
  assert.equal(FONT.hint, 'bold 22px system-ui, sans-serif');

  assert.equal(PHYSICS.GRAVITY, 2160);
  assert.equal(PHYSICS.JUMP_VELOCITY, -720);
  assert.equal(PLAYER.SPEED, 240);
  assert.ok(INPUT_BINDINGS.left.includes('ArrowLeft') && INPUT_BINDINGS.jump.includes('Space'));
});

test('buildLevelData produce LevelData 100% JSON puro, hueco de 3 celdas, monedas 0.6 y bounds', async () => {
  const { levelBuilder, config, levelData } = await loadModules();
  const { TILE, COLS, ROWS, PHYSICS, PLAYER } = config;
  const { buildLevelData, COIN_TILES } = levelBuilder;
  const { LEVELS } = levelData;

  assert.equal(COIN_TILES, 0.6);

  const data = buildLevelData(LEVELS[0]);
  const roundTrip = JSON.parse(JSON.stringify(data));
  assert.deepEqual(roundTrip, data, 'LevelData sobrevive a JSON.stringify/parse sin pérdidas');

  assert.equal(data.gravity, PHYSICS.GRAVITY);
  assert.equal(data.tileSize, TILE);
  assert.deepEqual(data.bounds, { minX: 0, maxX: COLS * TILE, minY: 0 });
  assert.deepEqual(data.cameraBounds, { minX: 0, minY: 0, maxX: COLS * TILE, maxY: ROWS * TILE });

  const groundLeft = data.instances.find((i) => i.prefab === 'groundLeft' || (i.prefab === 'ground' && (i.col ?? 0) === 0));
  const groundInstances = data.instances.filter((i) => i.prefab === 'ground');
  assert.equal(groundInstances.length, 2, 'hay suelo izquierdo y derecho');
  assert.ok(groundLeft);

  const groundRow = ROWS - 1;
  const leftW = Math.floor((COLS - 3) / 2);
  const rightCol = leftW + 3;
  assert.equal(groundInstances[0].col ?? 0, 0);
  assert.equal(groundInstances[0].wTiles, leftW);
  assert.equal(groundInstances[1].col, rightCol);
  assert.equal(groundInstances[1].wTiles, COLS - rightCol);
  assert.equal(groundInstances[0].row, groundRow);
  assert.equal(groundInstances[1].row, groundRow);

  const platforms = data.instances.filter((i) => i.prefab === 'platform');
  assert.equal(platforms.length, LEVELS[0].platforms.length);
  assert.equal(platforms[0].col, LEVELS[0].platforms[0].col);
  assert.equal(platforms[0].row, groundRow - LEVELS[0].platforms[0].rowOffset);

  const coinSize = COIN_TILES * TILE;
  const coins = data.instances.filter((i) => i.prefab === 'coin');
  assert.equal(coins.length, LEVELS[0].collectibles.length);
  LEVELS[0].collectibles.forEach((c, idx) => {
    const inst = coins[idx];
    assert.ok(Math.abs(inst.w - coinSize) < 1e-9);
    assert.ok(Math.abs(inst.h - coinSize) < 1e-9);
    assert.ok(Math.abs(inst.x - (c.col + (1 - COIN_TILES) / 2) * TILE) < 1e-9);
    assert.ok(Math.abs(inst.y - ((groundRow - c.rowOffset + 1) * TILE - coinSize)) < 1e-9);
  });

  const goals = data.instances.filter((i) => i.prefab === 'goal');
  assert.equal(goals.length, 1);
  assert.equal(goals[0].col, LEVELS[0].goal.col);
  assert.equal(goals[0].row, groundRow - LEVELS[0].goal.rowOffset);

  const players = data.instances.filter((i) => i.prefab === 'player');
  assert.equal(players.length, 1);
  assert.equal(players[0].col, PLAYER.SPAWN_COL);
  assert.equal(players[0].row, PLAYER.SPAWN_ROW);

  // Nivel con platforms: [] crea suelo izquierdo y derecho sin romperse
  const empty = buildLevelData({
    name: 'Vacio',
    platforms: [],
    collectibles: [],
    goal: { col: 10, rowOffset: 5 },
  });
  assert.equal(empty.instances.filter((i) => i.prefab === 'ground').length, 2);
  assert.equal(empty.instances.filter((i) => i.prefab === 'platform').length, 0);
  assert.equal(empty.instances.filter((i) => i.prefab === 'coin').length, 0);
});

test('Prefabs del juego: capas, sólidos, tags, prioridad de goalDoor y toSpec serializable', async () => {
  const { prefabs, engineMod, config } = await loadModules();
  const fake = createFakeCanvas();
  const engine = new engineMod.Engine({ canvas: fake.canvas, width: 800, height: 450 });
  prefabs.registerPlatformerContent(engine);

  const p = engine.prefabs.get('player');
  assert.ok(p.tags.includes('player'));
  assert.equal(p.zIndex, 10);
  assert.deepEqual(
    p.behaviors.map((b) => b.type),
    ['shape', 'body', 'collider', 'platformer']
  );
  assert.equal(p.behaviors[3].speed, config.PLAYER.SPEED);
  assert.equal(p.behaviors[3].jumpVelocity, config.PHYSICS.JUMP_VELOCITY);

  const world = new engineMod.World(engine, { gravity: config.PHYSICS.GRAVITY, tileSize: config.TILE });
  const player = world.spawn('player', { x: 100, y: 100 });
  const body = getBody(player);
  assert.equal(body.velY, 0);

  for (const name of ['ground', 'platform', 'player', 'coin', 'goal']) {
    assert.ok(engine.prefabs.has(name), `prefab ${name} definido`);
  }
  const specs = world.spawn('goal', { x: 0, y: 0 }).behaviors.map((b) => b.toSpec());
  const goalDoorSpec = specs.find((s) => s.type === 'goalDoor');
  assert.ok(goalDoorSpec);
  assert.doesNotThrow(() => JSON.stringify(specs));
});

test('gameState: createInitialState, loseLife conserva monedas y resetGame reinicia', async () => {
  const { gameState } = await loadModules();
  const { createInitialState, loseLife, resetGame } = gameState;
  const s = createInitialState({ lives: 3, totalCoins: 5 });
  assert.deepEqual(s, { mode: 'playing', lives: 3, coins: 0, totalCoins: 5 });
  s.coins = 4;
  let respawns = 0;
  const respawn = () => { respawns += 1; };

  assert.equal(loseLife(s, respawn), true);
  assert.equal(s.lives, 2);
  assert.equal(s.coins, 4, 'conserva monedas al perder una vida');
  assert.equal(respawns, 1);
  assert.equal(s.mode, 'playing');

  assert.equal(loseLife(s, respawn), true);
  assert.equal(s.lives, 1);
  assert.equal(loseLife(s, respawn), false);
  assert.equal(s.lives, 0);
  assert.equal(s.mode, 'gameOver');
  assert.equal(respawns, 2, 'no reaparece cuando se acaban las vidas');
  assert.equal(loseLife(s, respawn), false, 'no resta vidas en gameOver');

  resetGame(s, 3);
  assert.deepEqual(s, { mode: 'playing', lives: 3, coins: 0, totalCoins: 5 });
});

test('storage: localStorage con clave versionada, validación y tolerancia a errores', async () => {
  const { storage } = await loadModules();
  const { loadProgress, saveProgress, STORAGE_KEY } = storage;
  assert.equal(STORAGE_KEY, 'plataformas.progress.v1');

  const mem = createMemoryStorage();
  assert.deepEqual(loadProgress(mem), { highestUnlockedLevel: 0 });
  saveProgress({ highestUnlockedLevel: 1 }, mem);
  assert.ok(mem.dump()[STORAGE_KEY], 'guarda en la clave exacta');
  assert.deepEqual(loadProgress(mem), { highestUnlockedLevel: 1 });

  for (const bad of ['not json', '{"highestUnlockedLevel":-1}', '{"highestUnlockedLevel":1.5}', '{"highestUnlockedLevel":"1"}', 'null', '{}']) {
    const m = createMemoryStorage({ [STORAGE_KEY]: bad });
    const loaded = loadProgress(m);
    assert.equal(loaded.highestUnlockedLevel, 0, `valor inválido ${bad} cae a 0`);
  }

  const throwing = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceeded'); },
  };
  assert.deepEqual(loadProgress(throwing), { highestUnlockedLevel: 0 });
  assert.doesNotThrow(() => saveProgress({ highestUnlockedLevel: 1 }, throwing));
  assert.deepEqual(loadProgress(null), { highestUnlockedLevel: 0 });
  assert.doesNotThrow(() => saveProgress({ highestUnlockedLevel: 1 }, null));
});

test('Flujo completo headless: menú, selector, bloqueo, salto, monedas, vidas, pausa y Game Over', async () => {
  const { game, fake, HEIGHT, step, tap, goToLevel1 } = await makeGame();

  step();
  assert.ok(fake.hasText('JUEGO DE PLATAFORMAS'), 'arranca en el menú');

  tap('Enter');
  assert.ok(fake.hasText('SELECCIONA NIVEL'), 'Enter lleva al selector');

  tap('ArrowRight');
  tap('Enter');
  assert.ok(fake.hasText('SELECCIONA NIVEL'), 'nivel 2 bloqueado no se abre');
  game.startLevel(1);
  assert.ok(fake.hasText('SELECCIONA NIVEL'), 'startLevel(1) respeta el bloqueo');

  tap('Escape');
  assert.ok(fake.hasText('JUEGO DE PLATAFORMAS'), 'Esc vuelve al menú');

  goToLevel1();
  step(1);
  assert.ok(fake.hasText('Monedas: 0/5'), 'HUD de monedas visible');
  assert.ok(fake.hasText('Vidas: 3'), 'HUD de vidas visible');
  assert.ok(fake.hasText('Salta ↑'), 'texto de ayuda sobre la meta visible');

  const { FONT } = await loadModules().then((m) => m.config);
  const hintDraw = fake.texts.find((t) => t.text === 'Salta ↑');
  assert.equal(hintDraw.font, FONT.hint, 'usa FONT.hint');

  const scene = game.engine.scenes.current;
  const world = scene.world;
  const player = scene.player;
  const body = getBody(player);
  const startX = player.x;

  // Movimiento horizontal por input sin mutar flags
  game.engine.input.keyDown('ArrowRight');
  step(5); // 20px: sigue lejos del borde de la plataforma 1 (col 4 -> x=128)
  game.engine.input.keyUp('ArrowRight');
  assert.ok(player.x > startX + 15, 'jugador se movió a la derecha');
  assert.ok(body.onGround, 'jugador sigue apoyado en el suelo');

  // Salto
  tap('Space');
  assert.ok(player.y < player.spawnY - 10, 'jugador salta al pulsar Space');
  step(90);
  assert.ok(body.onGround, 'jugador vuelve a aterrizar');

  // Pausa congela el mundo y no se auto-cierra
  tap('Escape');
  step(1);
  assert.ok(fake.hasText('PAUSA'), 'abre overlay de pausa');
  const xDuringPause = player.x;
  game.engine.input.keyDown('ArrowRight');
  step(15);
  game.engine.input.keyUp('ArrowRight');
  assert.equal(player.x, xDuringPause, 'mundo congelado durante pausa');
  tap('Escape');
  step(1);
  assert.ok(!fake.hasText('PAUSA'), 'Esc reanuda la partida');

  // Recoger moneda: hitbox 0.6 y colisión trigger
  const coin = world.findByTag('coin')[0];
  assert.ok(Math.abs(coin.w - 0.6 * 32) < 1e-9 && Math.abs(coin.h - 0.6 * 32) < 1e-9);
  player.x = coin.x;
  player.y = coin.y - 40; // un poco por encima para caer sobre ella
  game.engine.input.keyUp('ArrowRight');
  step(20);
  assert.equal(scene.state.coins, 1, 'contador de monedas sube a 1');
  assert.equal(world.findByTag('coin').length, 4, 'moneda recogida desaparece del world');
  step(20);
  assert.equal(scene.state.coins, 1, 'una moneda no suma dos veces');

  // Perder 1 vida conserva monedas y reaparece en spawn
  player.y = HEIGHT + 10;
  step(1);
  assert.equal(scene.state.lives, 2, 'quedan 2 vidas');
  assert.equal(scene.state.coins, 1, 'se conservan las monedas al perder 1 vida');
  assert.equal(player.x, player.spawnX, 'jugador reaparece en spawn X');
  assert.equal(player.y, player.spawnY, 'jugador reaparece en spawn Y');

  // Recoger otra moneda y reiniciar desde PAUSA con R: pone todo a 0 y repone monedas
  const coin2 = world.findByTag('coin')[0];
  player.x = coin2.x;
  player.y = coin2.y - 20;
  step(20);
  assert.equal(scene.state.coins, 2);
  tap('Escape');
  step(1);
  tap('KeyR');
  step(1);
  assert.ok(!fake.hasText('PAUSA'), 'R desde pausa cierra pausa');
  assert.equal(scene.state.lives, 3);
  assert.equal(scene.state.coins, 0);
  assert.equal(world.findByTag('coin').length, 5, 'monedas repuestas tras reiniciar');

  // Perder las 3 vidas -> Game Over -> R reinicia vidas y monedas
  for (let i = 0; i < 3; i++) {
    scene.player.y = HEIGHT + 10;
    step(1);
  }
  step(1);
  assert.ok(fake.hasText('Fin del juego'), 'muestra Game Over tras 3 muertes');
  assert.equal(scene.state.mode, 'gameOver');

  tap('KeyR');
  step(1);
  assert.ok(!fake.hasText('Fin del juego'), 'R cierra Game Over');
  assert.equal(scene.state.lives, 3, 'reinicio devuelve 3 vidas');
  assert.equal(scene.state.coins, 0, 'reinicio pone monedas a 0');
  assert.equal(scene.state.mode, 'playing');
  assert.equal(scene.world.findByTag('coin').length, 5, 'monedas del nivel reaparecen');
});

test('Victoria en meta exige estar dentro + apoyado + saltar, guarda progreso y avanza', async () => {
  const { game, fake, step, tap, goToLevel1 } = await makeGame();
  goToLevel1();
  step(1);

  const scene = game.engine.scenes.current;
  const goal = scene.world.findByTag('goal')[0];
  const player = scene.player;

  // Estar dentro de la meta sin saltar NO gana
  player.x = goal.x + 2;
  player.y = goal.y + goal.h - player.h - 64; // justo encima de la superficie de la meta? Mejor sobre plataforma real
  const body = getBody(player);
  body.velY = 0;
  step(10);
  assert.ok(!fake.hasText('completado'), 'solo estar dentro sin saltar no gana');

  // Preparar posición apoyada dentro de la meta:
  // Buscamos apoyo bajo la meta colocando al jugador en un punto donde tras caer quede onGround solapando meta.
  // En Pradera, la meta está sobre la plataforma P5 (col 38, row 17). Colocamos al jugador sobre esa zona:
  const platforms = scene.world.entities.filter(
    (e) => e.getBehaviorByType('collider')?.solid && e.getBehaviorByType('collider').layer === 'ground'
  );
  const support = platforms
    .filter((p) => p.y < 640)
    .find((p) => p.x <= goal.x && p.x + p.w >= goal.x + goal.w);
  const groundY = support ? support.y : (goal.y + goal.h);
  // Aseguramos que el jugador solape la meta al estar apoyado (y...y+64 contra goal.y..goal.y+64)
  player.x = goal.x + 2;
  player.y = Math.max(groundY - player.h, goal.y);
  // Si groundY - h quedó por debajo de la meta, subimos al jugador para solaparla sobre un sólido:
  player.y = goal.y + goal.h - player.h;
  // Colocamos un suelo temporal bajo los pies para garantizar onGround dentro de la meta
  const tempFloor = scene.world.spawn('ground', {
    x: goal.x - 64,
    y: player.y + player.h,
    w: 200,
    h: 32,
  });
  player.y = tempFloor.y - player.h;
  body.velX = 0;
  body.velY = 0;
  body.onGround = false;
  step(3);
  assert.ok(body.onGround, 'jugador apoyado sobre superficie bajo la meta');
  assert.ok(player.x + player.w > goal.x && player.x < goal.x + goal.w);
  assert.ok(player.y + player.h > goal.y && player.y < goal.y + goal.h, 'jugador solapa meta');

  tap('Space');
  step(1);
  assert.ok(fake.hasText('Pradera completado'), 'overlay de victoria visible');
  assert.ok(fake.hasText('Enter: siguiente'), 'ofrece siguiente nivel');
  assert.equal(scene.state.mode, 'won');
  assert.equal(game.getHighestUnlockedLevel(), 1, 'desbloquea nivel 2 en memoria');

  tap('Enter');
  step(1);
  const level2Scene = game.engine.scenes.current;
  assert.notEqual(level2Scene, scene, 'Enter cambia a una nueva GameScene');
  assert.equal(level2Scene.levelDefinition.name, 'Cumbres');
  assert.equal(level2Scene.state.coins, 0);
  step(1);
  assert.ok(fake.hasText('Monedas: 0/5'), 'nivel 2 recién iniciado');

  // Ganar nivel 2 (último): muestra ¡Juego completado! y Enter lleva a niveles
  const g2 = level2Scene.world.findByTag('goal')[0];
  const p2 = level2Scene.player;
  const floor2 = level2Scene.world.spawn('ground', { x: g2.x - 64, y: g2.y + g2.h, w: 200, h: 32 });
  p2.x = g2.x + 2;
  p2.y = floor2.y - p2.h;
  const b2 = getBody(p2);
  b2.velX = 0;
  b2.velY = 0;
  step(3);
  assert.ok(b2.onGround);
  tap('Space');
  step(1);
  assert.ok(fake.hasText('Cumbres completado'), 'victoria en Cumbres');
  assert.ok(fake.hasText('¡Juego completado!'), 'mensaje de cierre al ganar el último nivel');
  assert.equal(game.getHighestUnlockedLevel(), 1, 'máximo índice desbloqueado sigue siendo 1 (último nivel)');

  tap('Enter');
  step(1);
  assert.ok(fake.hasText('SELECCIONA NIVEL'), 'Enter en último nivel vuelve al selector de niveles');
});

test('Persistencia real entre instancias del juego con storage compartido y clamp de valores extremos', async () => {
  const { createMemoryStorage: cms } = await import('./helpers/fakes.mjs');
  const shared = cms();

  const first = await makeGame({ storage: shared });
  first.goToLevel1();
  first.step(1);
  // Ganar nivel 1 directamente mediante posición válida + salto
  const scene1 = first.game.engine.scenes.current;
  const goal1 = scene1.world.findByTag('goal')[0];
  const floor = scene1.world.spawn('ground', { x: goal1.x - 64, y: goal1.y + goal1.h, w: 200, h: 32 });
  scene1.player.x = goal1.x + 2;
  scene1.player.y = floor.y - scene1.player.h;
  scene1.player.getBehaviorByType('body').velY = 0;
  first.step(3);
  first.tap('Space');
  first.step(1);
  assert.ok(first.fake.hasText('Pradera completado'));

  // Nueva sesión (nueva instancia del juego) lee localStorage persistido
  const second = await makeGame({ storage: shared });
  assert.equal(second.game.getHighestUnlockedLevel(), 1, 'recupera nivel desbloqueado al arrancar');
  second.game.showLevelSelect();
  second.step(1);
  assert.ok(second.fake.hasText('Cumbres'));
  const unlockedBadges = second.fake.textStrings().filter((t) => t === 'Disponible');
  assert.equal(unlockedBadges.length, 2, 'ambas tarjetas aparecen como Disponible');

  // Puede abrir directamente el nivel 2 desde el selector
  second.tap('ArrowRight');
  second.tap('Enter');
  second.step(1);
  assert.equal(second.game.engine.scenes.current.levelDefinition.name, 'Cumbres');

  // Valores extremos almacenados se validan al usarlos (0 <= n < LEVELS.length)
  const { STORAGE_KEY } = await loadModules().then((m) => m.storage);
  shared.setItem(STORAGE_KEY, JSON.stringify({ highestUnlockedLevel: 999 }));
  const third = await makeGame({ storage: shared });
  assert.ok(third.game.getHighestUnlockedLevel() >= 0 && third.game.getHighestUnlockedLevel() < 2);
});

// --- Alcanzabilidad real en ambos niveles usando SOLO inputs y engine.step ---

// Bot determinista que juega con keyDown/keyUp reales sobre la física del motor.
// Política de salto entre plataformas: se posiciona en un punto de despegue despejado
// (fuera de la proyección horizontal de la plataforma destino o en el borde de origen)
// y entonces salta con dirección hacia la plataforma destino.
function createReachabilityBot(game, gs) {
  const input = game.engine.input;
  const release = () => {
    input.keyUp('ArrowLeft');
    input.keyUp('ArrowRight');
    input.keyUp('Space');
  };
  const steerTo = (x) => {
    const p = gs.player;
    const cx = p.x + p.w / 2;
    input.keyUp('ArrowLeft');
    input.keyUp('ArrowRight');
    if (cx < x - 5) input.keyDown('ArrowRight');
    else if (cx > x + 5) input.keyDown('ArrowLeft');
  };

  function standOn(plat) {
    if (!gs.player || gs.state.mode !== 'playing') return false;
    const p = gs.player;
    const b = getBody(p);
    return (
      b.onGround &&
      Math.abs(p.y + p.h - plat.y) < 1.5 &&
      p.x + p.w > plat.x + 2 &&
      p.x < plat.x + plat.w - 2
    );
  }

  function findSupportUnder(p) {
    const cx = p.x + p.w / 2;
    const bottom = p.y + p.h;
    return gs.world.entities.find((e) => {
      const c = e.getBehaviorByType('collider');
      return (
        c &&
        c.solid &&
        c.layer === 'ground' &&
        cx >= e.x &&
        cx <= e.x + e.w &&
        Math.abs(e.y - bottom) < 3
      );
    });
  }

  function walkTo(targetX, mustStayOn, maxFrames = 240) {
    for (let f = 0; f < maxFrames; f++) {
      if (gs.state.mode !== 'playing') {
        release();
        return gs.state.mode === 'won';
      }
      const cx = gs.player.x + gs.player.w / 2;
      if (mustStayOn && !standOn(mustStayOn)) {
        release();
        return false;
      }
      if (Math.abs(cx - targetX) <= 8) {
        release();
        game.engine.step(1 / 60);
        return true;
      }
      input.keyUp('Space');
      steerTo(targetX);
      game.engine.step(1 / 60);
    }
    release();
    return false;
  }

  function hopTo(target, maxFrames = 900) {
    let phase = 'approach';
    let launchX = 0;
    for (let f = 0; f < maxFrames; f++) {
      if (gs.state.mode !== 'playing') {
        release();
        return gs.state.mode === 'won';
      }
      const p = gs.player;
      const b = getBody(p);
      const cx = p.x + p.w / 2;
      const bottom = p.y + p.h;
      input.keyUp('Space');

      if (phase === 'approach') {
        if (standOn(target)) {
          release();
          game.engine.step(1 / 60);
          return true;
        }
        if (b.onGround) {
          const cur = findSupportUnder(p);
          if (!cur) {
            release();
            return false;
          }
          const fromLeft = cx < target.x + target.w / 2;
          launchX = fromLeft ? target.x - 32 : target.x + target.w + 32;
          launchX = Math.max(cur.x + 20, Math.min(cur.x + cur.w - 20, launchX));
          phase = 'walk';
        } else {
          release();
        }
      } else if (phase === 'walk') {
        if (standOn(target)) {
          release();
          game.engine.step(1 / 60);
          return true;
        }
        if (!b.onGround) {
          phase = 'approach';
          release();
        } else if (Math.abs(cx - launchX) <= 8) {
          release();
          input.keyDown('Space');
          steerTo(launchX + (launchX < target.x ? 100 : -100));
          phase = 'jump';
          game.engine.step(1 / 60);
          continue;
        } else {
          steerTo(launchX);
        }
      } else if (phase === 'jump') {
        steerTo(target.x + target.w / 2);
        if (standOn(target)) {
          release();
          game.engine.step(1 / 60);
          return true;
        }
        if (b.onGround && Math.abs(bottom - target.y) >= 2 && f > 25) {
          phase = 'approach';
        }
      }
      game.engine.step(1 / 60);
    }
    release();
    return false;
  }

  function collectOn(plat) {
    const onPlat = gs.world
      .findByTag('coin')
      .filter((c) => Math.abs(c.y + c.h - plat.y) < 2 && c.x + c.w > plat.x && c.x < plat.x + plat.w)
      .sort((a, b) => a.x - b.x);
    for (const coin of onPlat) {
      if (!coin.active) continue;
      if (!walkTo(coin.x + coin.w / 2, plat, 300)) return false;
      game.engine.step(1 / 60);
    }
    return true;
  }

  function winAtGoal(goal) {
    for (let f = 0; f < 600; f++) {
      if (gs.state.mode === 'won') {
        release();
        return true;
      }
      if (gs.state.mode !== 'playing') {
        release();
        return false;
      }
      const p = gs.player;
      const b = getBody(p);
      input.keyUp('Space');
      steerTo(goal.x + goal.w / 2);
      const overlapX = p.x + p.w > goal.x && p.x < goal.x + goal.w;
      const overlapY = p.y + p.h > goal.y && p.y < goal.y + goal.h;
      if (b.onGround && overlapX && overlapY) input.keyDown('Space');
      game.engine.step(1 / 60);
    }
    release();
    return false;
  }

  return { hopTo, collectOn, winAtGoal };
}

test('Alcanzabilidad real (solo teclado + física): 5/5 monedas, sin perder vidas y victoria en Pradera y Cumbres', async () => {
  const { game, fake, step, tap, goToLevel1 } = await makeGame();
  goToLevel1();
  step(2);

  for (let lvl = 0; lvl < 2; lvl++) {
    const gs = game.engine.scenes.current;
    const solids = gs.world.entities.filter(
      (e) => e.getBehaviorByType('collider')?.solid && e.getBehaviorByType('collider').layer === 'ground'
    );
    const platforms = solids.filter((p) => p.y < 640).sort((a, b) => a.x - b.x);
    const groundLeft = solids.find((p) => p.y === 640 && p.x === 0);
    const sequence = [groundLeft, ...platforms];
    const bot = createReachabilityBot(game, gs);

    for (let i = 0; i < sequence.length; i++) {
      const plat = sequence[i];
      if (i > 0) {
        assert.ok(
          bot.hopTo(plat),
          `${gs.levelDefinition.name}: salto alcanzable a plataforma x=${plat.x}, y=${plat.y}`
        );
      }
      assert.ok(
        bot.collectOn(plat),
        `${gs.levelDefinition.name}: monedas alcanzables sobre plataforma x=${plat.x}`
      );
    }

    assert.equal(gs.state.coins, gs.state.totalCoins, `${gs.levelDefinition.name}: 5/5 monedas`);
    assert.equal(gs.state.lives, 3, `${gs.levelDefinition.name}: completado sin perder vidas`);

    assert.ok(bot.winAtGoal(gs.world.findByTag('goal')[0]), `${gs.levelDefinition.name} ganado`);
    step(2);
    assert.ok(fake.hasText(`${gs.levelDefinition.name} completado`));

    if (lvl === 0) {
      tap('Enter'); // WinScene -> siguiente nivel (desbloqueado legítimamente)
      step(2);
      assert.equal(game.getHighestUnlockedLevel(), 1);
      assert.equal(game.engine.scenes.current.levelDefinition.name, 'Cumbres');
    } else {
      assert.ok(fake.hasText('¡Juego completado!'), 'cierre al terminar el segundo nivel');
    }
  }
});
