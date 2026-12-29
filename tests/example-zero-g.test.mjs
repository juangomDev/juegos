import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createFakeCanvas } from './helpers/fakes.mjs';

const rootUrl = new URL('../', import.meta.url);
const distUrl = (rel) => new URL(`dist/${rel}`, rootUrl).href;
const fileUrl = (rel) => new URL(rel, rootUrl);

async function loadZeroG() {
  return import(distUrl('examples/zero-g/main.js'));
}

function makeGame(options = {}) {
  const fake = createFakeCanvas();
  return loadZeroG().then(({ createZeroGGame }) => {
    const game = createZeroGGame({ canvas: fake.canvas, ...options });
    const step = (n = 1, dt = 1 / 60) => {
      for (let i = 0; i < n; i++) game.engine.step(dt);
    };
    return { game, fake, step };
  });
}

function fly(input, keyCodes, steps, stepFn) {
  for (const code of keyCodes) input.keyDown(code);
  stepFn(steps);
  for (const code of keyCodes) input.keyUp(code);
  stepFn(1);
}

test('zero-g: módulo sin side-effects de DOM y solo importa de engine/index.js', async () => {
  assert.equal(typeof globalThis.document, 'undefined');
  assert.equal(typeof globalThis.window, 'undefined');

  // Comprobamos estáticamente tanto la fuente .ts como el .js compilado
  const tsSource = readFileSync(fileUrl('src/examples/zero-g/main.ts'), 'utf8');
  const jsSource = readFileSync(fileUrl('dist/examples/zero-g/main.js'), 'utf8');

  for (const source of [tsSource, jsSource]) {
    const specifiers = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    assert.ok(specifiers.length > 0, 'hay imports declarados');
    for (const spec of specifiers) {
      assert.equal(spec, '../../engine/index.js', `import permitido: ${spec}`);
    }
  }

  const mod = await loadZeroG();
  assert.equal(typeof mod.createZeroGGame, 'function');
});

test('zero-g: arranca headless con gravedad 0, mundo 2400x1600 > viewport y LevelData JSON puro', async () => {
  const { ZERO_G_LEVEL, VIEWPORT_WIDTH, VIEWPORT_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT } = await loadZeroG();
  assert.equal(WORLD_WIDTH, 2400);
  assert.equal(WORLD_HEIGHT, 1600);
  assert.equal(VIEWPORT_WIDTH, 1600);
  assert.equal(VIEWPORT_HEIGHT, 672);
  assert.ok(WORLD_WIDTH > VIEWPORT_WIDTH && WORLD_HEIGHT > VIEWPORT_HEIGHT);
  assert.equal(ZERO_G_LEVEL.gravity, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(ZERO_G_LEVEL)), ZERO_G_LEVEL);
  assert.ok(ZERO_G_LEVEL.cameraBounds, 'LevelData define cameraBounds');

  const { game, step } = await makeGame();
  assert.equal(game.engine.gravity, 0);
  const scene = game.engine.scenes.current;
  assert.equal(scene.world.gravity, 0, 'gravedad del World es 0');
  assert.equal(scene.world.findByTag('player').length, 1);
  assert.ok(scene.world.findByTag('pickup').length >= 4, 'hay varios objetos coleccionables');
  assert.ok(scene.screenLayers.length >= 1, 'HUD registrado con addScreenLayer');

  // Registra behaviors personalizados desde el propio ejemplo
  assert.ok(game.engine.behaviors.has('topDown'));
  assert.ok(game.engine.behaviors.has('pickup'));

  // En reposo no cae: gravedad 0 y velY = 0 tras muchos frames
  const player = scene.player;
  const y0 = player.y;
  step(60);
  assert.equal(player.y, y0, 'el jugador flota sin caer en gravedad 0');
});

test('zero-g: asteroides en patrulla no atraviesan la nave aunque el jugador esté quieto', async () => {
  const { game, step } = await makeGame();
  const scene = game.engine.scenes.current;
  const world = scene.world;
  const ship = scene.player;
  const asteroids = world
    .findByTag('wall')
    .filter((e) => e.getBehaviorByType('patrol') !== undefined);
  assert.ok(asteroids.length >= 1, 'el nivel tiene obstáculos en patrulla');

  const overlaps = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  for (const ast of asteroids) {
    // Colocamos la nave quieta dentro de la ruta horizontal del asteroide, sin pulsar teclas
    ship.x = ast.spawnX + 60;
    ship.y = ast.y + (ast.h - ship.h) / 2;
    ship.getBehaviorByType('body').setVelocity(0, 0);

    let overlapFrames = 0;
    for (let f = 0; f < 300; f++) {
      step(1);
      if (overlaps(ship, ast)) overlapFrames++;
    }
    assert.equal(
      overlapFrames,
      0,
      `el asteroide (spawnX=${ast.spawnX}) solapó a la nave quieta en ${overlapFrames}/300 frames`
    );
  }
});

test('zero-g: behavior topDown se mueve en las 4 direcciones (y diagonales) y colisiona con sólidos', async () => {
  const { game, step } = await makeGame();
  const scene = game.engine.scenes.current;
  const player = scene.player;
  const body = player.getBehaviorByType('body');
  const input = game.engine.input;

  const x0 = player.x;
  fly(input, ['ArrowRight'], 30, step);
  assert.ok(player.x > x0 + 50, `se mueve a la derecha (${x0} -> ${player.x})`);
  assert.equal(body.velY, 0, 'sin deriva vertical al ir en horizontal');

  const xr = player.x;
  fly(input, ['KeyA'], 30, step); // acción alternativa por letra
  assert.ok(player.x < xr - 50, 'se mueve a la izquierda');

  const y0 = player.y;
  fly(input, ['ArrowDown'], 30, step);
  assert.ok(player.y > y0 + 50, 'se mueve hacia abajo');

  const yd = player.y;
  fly(input, ['ArrowUp'], 30, step);
  assert.ok(player.y < yd - 50, 'se mueve hacia arriba');

  // Diagonal: x e y cambian simultáneamente
  const dx0 = player.x;
  const dy0 = player.y;
  fly(input, ['ArrowRight', 'ArrowDown'], 20, step);
  assert.ok(player.x > dx0 && player.y > dy0, 'movimiento diagonal en ambos ejes');

  // Los límites del mundo (bounds) no dejan salir a la nave en ningún extremo
  fly(input, ['ArrowLeft', 'ArrowUp'], 600, step);
  assert.ok(player.x >= 0, `no sale por la izquierda (x=${player.x})`);
  assert.ok(player.y >= 0, `no sale por arriba (y=${player.y})`);

  fly(input, ['ArrowRight', 'ArrowDown'], 900, step);
  assert.ok(player.x + player.w <= 2400, `no sale por la derecha (x+w=${player.x + player.w})`);
  assert.ok(player.y + player.h <= 1600, `no sale por abajo (y+h=${player.y + player.h})`);

  // Obstáculo sólido: al menos una entidad con layer wall que bloquea el paso
  const walls = scene.world.findByTag('wall');
  assert.ok(walls.length > 0, 'existen obstáculos sólidos tag wall');
  const solidInteriorWall = walls.find((w) => w.x > 100 && w.y > 100);
  assert.ok(solidInteriorWall, 'hay obstáculos interiores para rodear');
  player.x = solidInteriorWall.x - player.w - 40;
  player.y = solidInteriorWall.y + 10;
  body.velX = 0;
  body.velY = 0;
  fly(input, ['ArrowRight'], 90, step);
  assert.ok(
    player.x + player.w <= solidInteriorWall.x + 0.5,
    'el obstáculo sólido frena a la nave (no la atraviesa)'
  );

  // toSpec + schema de behaviors del ejemplo
  const topDown = player.getBehaviorByType('topDown');
  assert.equal(topDown.toSpec().type, 'topDown');
  assert.ok(Array.isArray(topDown.constructor.schema));
  assert.doesNotThrow(() => JSON.stringify(topDown.toSpec()));
});

test('zero-g: cámara sigue al jugador y respeta cameraBounds en todos los bordes', async () => {
  const { game, step } = await makeGame();
  const scene = game.engine.scenes.current;
  const world = scene.world;
  const cam = world.camera;
  const player = scene.player;
  const input = game.engine.input;
  const maxCamX = 2400 - game.engine.viewportWidth;
  const maxCamY = 1600 - game.engine.viewportHeight;

  assert.ok(maxCamX > 0 && maxCamY > 0, 'el mundo desborda la ventana (hay scroll real)');

  // Cerca del origen, la cámara se queda anclada en (0, 0)
  fly(input, ['ArrowLeft', 'ArrowUp'], 120, step);
  step(5);
  assert.equal(cam.x, 0);
  assert.equal(cam.y, 0);

  // Al avanzar hacia el centro/derecha, la cámara persigue al jugador
  fly(input, ['ArrowRight'], 200, step);
  step(3);
  assert.ok(cam.x > 50, `la cámara se desplaza con el jugador (cam.x=${cam.x})`);
  const expectedX = Math.min(
    Math.max(player.x + player.w / 2 - game.engine.viewportWidth / 2, 0),
    maxCamX
  );
  assert.ok(Math.abs(cam.x - expectedX) < 1, 'cámara centrada en el jugador dentro de bounds');

  // Empujamos al extremo inferior derecho: nunca pasa cameraBounds
  fly(input, ['ArrowRight', 'ArrowDown'], 900, step);
  step(5);
  assert.ok(Math.abs(cam.x - maxCamX) < 1, `cámara limitada a maxCamX (${cam.x} vs ${maxCamX})`);
  assert.ok(Math.abs(cam.y - maxCamY) < 1, `cámara limitada a maxCamY (${cam.y} vs ${maxCamY})`);
});

test('zero-g: pickup usa onOverlap + world.destroy, suma puntos y actualiza HUD fijo en pantalla', async () => {
  const { game, fake, step } = await makeGame();
  const scene = game.engine.scenes.current;
  const world = scene.world;
  const player = scene.player;
  const input = game.engine.input;
  step(1);

  const initialPickups = world.findByTag('pickup').length;
  assert.ok(initialPickups > 0);
  assert.ok(fake.hasText(`0/${initialPickups}`), 'HUD muestra contador inicial');

  // Colocamos un pickup a 120px a la derecha del jugador en una zona libre y volamos hacia él
  // Buscamos un hueco libre cerca del centro de spawn (sin obstáculos a <150px a la derecha)
  player.x = 200;
  player.y = 300;
  const extra = world.spawn('star', { x: 320, y: 300 + (player.h - 24) / 2 });
  assert.ok(extra.active);

  fly(input, ['ArrowRight'], 40, step);
  assert.equal(extra.active, false, 'pickup destruido por world.destroy al solaparse');
  assert.ok(!world.entities.includes(extra), 'pickup retirado del array del World');
  assert.equal(world.findByTag('pickup').length, initialPickups, 'la suma cuadra con el nuevo pickup');
  assert.equal(scene.score, 1, 'score interno sube a 1');
  assert.ok(fake.hasText(`Energía: 1/${initialPickups}`), 'HUD refleja 1 punto recogido');

  // HUD es screen-space: aunque la cámara tenga scroll grande, el texto del HUD sigue en (x pequeño).
  // Nos situamos en el pasillo superior libre de obstáculos (y=80) para volar a lo largo del mapa.
  player.x = 200;
  player.y = 80;
  player.getBehaviorByType('body').setVelocity(0, 0);
  fly(input, ['ArrowRight'], 240, step);
  assert.ok(world.camera.x > 100, 'la cámara se ha movido (hay scroll)');
  const hudTexts = fake.texts.filter((t) => t.text.includes('Energía') || t.text.includes('Recogidos'));
  assert.ok(hudTexts.length > 0, 'existe texto de HUD de puntuación');
  assert.ok(hudTexts[0].x < 100, `HUD dibujado en coordenadas de pantalla (x=${hudTexts[0].x})`);

  // Recoger una moneda/estrella real del nivel volando solo con teclas (sin teletransporte tras spawn):
  // Cogemos todas las posiciones de pickups y verificamos que al solapar añaden exactamente su valor
  const before = scene.score;
  const next = world.findByTag('pickup')[0];
  // Nos acercamos hasta colindar con él (posición adyacente libre justo encima) y bajamos con teclas
  player.x = next.x + next.w / 2 - player.w / 2;
  player.y = next.y - player.h - 24;
  fly(input, ['ArrowDown'], 60, step);
  assert.equal(scene.score, before + 1, 'recogida por input real incrementa score');
});

test('zero-g: example-zero-g.html existe en la raíz y carga el módulo compilado correcto', () => {
  const htmlPath = fileUrl('example-zero-g.html');
  assert.ok(existsSync(htmlPath), 'existe example-zero-g.html en la raíz');
  const html = readFileSync(htmlPath, 'utf8');
  assert.match(html, /type="module"/);
  assert.match(html, /src="\.\/dist\/examples\/zero-g\/main\.js"/);
  assert.match(html, /<canvas id="game">/);
  assert.match(html, /href="\.\/style\.css"/);
  assert.ok(existsSync(fileUrl('dist/examples/zero-g/main.js')), 'existe JS compilado del ejemplo');
});
