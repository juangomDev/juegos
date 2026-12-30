import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createFakeCanvas } from './helpers/fakes.mjs';

const rootUrl = new URL('../', import.meta.url);
const distUrl = (rel) => new URL(`dist/${rel}`, rootUrl).href;
const fileUrl = (rel) => new URL(rel, rootUrl);

async function loadFormas() {
  return import(distUrl('games/formas/main.js'));
}

test('formas: módulo sin side-effects de DOM y solo importa de engine/index.js', async () => {
  assert.equal(typeof globalThis.document, 'undefined');
  const tsSource = readFileSync(fileUrl('src/games/formas/main.ts'), 'utf8');
  const jsSource = readFileSync(fileUrl('dist/games/formas/main.js'), 'utf8');
  for (const source of [tsSource, jsSource]) {
    const specifiers = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    assert.ok(specifiers.length > 0);
    for (const spec of specifiers) {
      assert.equal(spec, '../../engine/index.js', `import permitido: ${spec}`);
    }
  }
  const mod = await loadFormas();
  assert.equal(typeof mod.createFormasGame, 'function');
});

test('formas: detecta colisiones reales entre rectángulo, círculo, cápsula y polígonos', async () => {
  const { createFormasGame } = await loadFormas();
  const fake = createFakeCanvas();
  const game = createFormasGame({ canvas: fake.canvas });
  const { scene, engine } = game;
  scene.onEnter();
  const player = scene.player;
  assert.ok(player);

  const step = (n = 1) => { for (let i = 0; i < n; i++) engine.step(1 / 60); };
  step(2);

  // Coloca jugador sobre el círculo (centro aprox x=1055,y=335, radio 75)
  player.x = 980;
  player.y = 260;
  step(1);
  assert.ok(scene.collisions >= 1, 'debe detectar colisión al solapar círculo');
  assert.ok(scene.lastContacts.includes('Círculo'));

  // Mueve a zona vacía
  player.x = 100;
  player.y = 700;
  step(1);
  assert.equal(scene.collisions, 0, 'sin solapamiento no hay colisión');

  // Cambia a círculo con Space y colisiona contra rectángulo (560,220 160x120)
  engine.input.keyDown('Space');
  step(1);
  engine.input.keyUp('Space');
  step(1);
  player.x = 560;
  player.y = 220;
  step(1);
  assert.ok(scene.lastContacts.includes('Rectángulo'));

  // Cápsula
  engine.input.keyDown('Enter');
  step(1);
  engine.input.keyUp('Enter');
  step(1);
  player.x = 620;
  player.y = 540;
  step(1);
  assert.ok(scene.lastContacts.includes('Cápsula'));

  // Polígono (triángulo)
  engine.input.keyDown('Space');
  step(1);
  engine.input.keyUp('Space');
  step(1);
  player.x = 1120;
  player.y = 560;
  step(1);
  assert.ok(scene.lastContacts.includes('Triángulo'));

  // Rombo
  engine.input.keyDown('Space');
  step(1);
  engine.input.keyUp('Space');
  step(1);
  player.x = 1320;
  player.y = 220;
  step(1);
  assert.ok(scene.lastContacts.includes('Rombo'));
});

test('formas: autoBoot en navegador usa canvas#game sin inyectarlo y dibuja el primer frame', async () => {
  const fake = createFakeCanvas();
  const rafQueue = [];
  const listeners = [];
  const win = {
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    addEventListener: (type, fn) => listeners.push([type, fn]),
    removeEventListener: () => {},
  };
  const doc = {
    getElementById: (id) => (id === 'game' ? fake.canvas : null),
  };

  globalThis.window = win;
  globalThis.document = doc;
  globalThis.requestAnimationFrame = (cb) => {
    rafQueue.push(cb);
    return rafQueue.length;
  };
  globalThis.cancelAnimationFrame = () => {};

  try {
    const mod = await import(`${distUrl('games/formas/main.js')}?browser-boot-test`);
    assert.ok(rafQueue.length > 0, 'autoBoot en top-level registró requestAnimationFrame');
    // Ejecutamos 2 frames del loop real (16ms) como haría el navegador
    const cb1 = rafQueue.shift();
    cb1(16);
    const cb2 = rafQueue.shift();
    cb2(32);
    assert.ok(fake.textStrings().some((t) => t.includes('Demo de colisiones geométricas')));
    assert.ok(fake.fills.length > 0, 'se dibujaron figuras en el canvas');

    // También createFormasGame() sin canvas explícito debe resolver #game por defecto
    const manual = mod.createFormasGame();
    manual.engine.step(1 / 60);
    manual.engine.stop();
  } finally {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  }
});

test('formas: example-formas.html carga el módulo compilado', () => {
  const htmlPath = fileUrl('example-formas.html');
  assert.ok(existsSync(htmlPath));
  const html = readFileSync(htmlPath, 'utf8');
  assert.match(html, /src="\.\/dist\/games\/formas\/main\.js"/);
  assert.match(html, /<canvas id="game">/);
});