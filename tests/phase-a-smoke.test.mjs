import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distUrl = (rel) => pathToFileURL(path.join(rootDir, 'dist', rel)).href;

function createBrowserStubs() {
  const listeners = {};
  const texts = [];
  const ctx = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'fillText') return (t) => texts.push(String(t));
        return () => {};
      },
      set() {
        return true;
      },
    }
  );
  const canvas = {
    width: 0,
    height: 0,
    style: {},
    getContext: () => ctx,
  };

  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    addEventListener(type, fn) {
      (listeners[type] ||= []).push(fn);
    },
  };
  globalThis.document = {
    getElementById: (id) => (id === 'game' ? canvas : null),
    querySelector: () => null,
  };
  let pendingFrame = null;
  globalThis.requestAnimationFrame = (fn) => {
    pendingFrame = fn;
    return 1;
  };

  let now = 0;
  const emit = (type, ev) => (listeners[type] || []).forEach((fn) => fn(ev));
  const press = (code) => emit('keydown', { code, repeat: false, preventDefault() {} });
  const release = (code) => emit('keyup', { code, preventDefault() {} });
  const stepFrame = () => {
    texts.length = 0;
    const fn = pendingFrame;
    pendingFrame = null;
    now += 16.6667;
    fn(now);
  };
  const tap = (code) => {
    press(code);
    stepFrame();
    release(code);
  };

  return { texts, press, release, stepFrame, tap };
}

test('Fase A: physics y colisiones puras siguen funcionando desde dist/', async () => {
  const { aabb } = await import(distUrl('collisions/aabb.js'));
  const { applyGravity, jump } = await import(distUrl('physics/gravity.js'));
  const { resolveVertical } = await import(distUrl('collisions/resolve.js'));
  const { createLevel } = await import(distUrl('world/level.js'));
  const { TEMPLATES, TILE, ROWS } = await import(distUrl('config.js'));

  assert.equal(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 }), false);
  assert.equal(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 10, h: 10 }), true);

  const body = { velY: 0, onGround: true };
  applyGravity(body, 1000, 0.5);
  assert.equal(body.velY, 500);
  body.velY = 0;
  jump(body, -720);
  assert.equal(body.velY, -720);
  assert.equal(body.onGround, false);

  const falling = { x: 0, y: 75, w: 32, h: 32, velX: 0, velY: 100, onGround: false };
  resolveVertical(falling, [{ x: 0, y: 100, w: 200, h: 32 }]);
  assert.equal(falling.y, 68);
  assert.equal(falling.velY, 0);
  assert.equal(falling.onGround, true);

  const emptyLevel = createLevel({
    tile: TILE,
    cols: 50,
    rows: ROWS,
    templates: TEMPLATES,
    definition: { name: 'Vacio', platforms: [], collectibles: [], goal: { col: 10, rowOffset: 5 } },
  });
  assert.equal(emptyLevel.platforms.length, 2);
});

test('Fase A: bootstrap compilado ejecuta menú, selector, niveles, pausa y bloqueo de nivel', async () => {
  const env = createBrowserStubs();
  await import(distUrl('main.js'));

  env.stepFrame();
  assert.ok(env.texts.includes('JUEGO DE PLATAFORMAS'), 'muestra menú inicial');

  env.tap('Enter');
  assert.ok(env.texts.some((t) => t.includes('SELECCIONA NIVEL')), 'entra al selector');

  env.tap('ArrowRight');
  env.tap('Enter');
  assert.ok(env.texts.some((t) => t.includes('SELECCIONA NIVEL')), 'nivel 2 bloqueado no entra');

  env.tap('Escape');
  assert.ok(env.texts.includes('JUEGO DE PLATAFORMAS'), 'Esc vuelve al menú');

  env.tap('Enter');
  env.tap('Enter');
  assert.ok(env.texts.some((t) => t.includes('Monedas: 0/5')), 'nivel 1 arranca con HUD de monedas');

  env.tap('Escape');
  assert.ok(env.texts.includes('PAUSA'), 'abre pausa');

  env.tap('Escape');
  assert.ok(!env.texts.includes('PAUSA'), 'cierra pausa sin quedarse atrapada');

  env.tap('Escape');
  assert.ok(env.texts.includes('PAUSA'), 'reabre pausa');

  env.tap('KeyR');
  assert.ok(!env.texts.includes('PAUSA'), 'reiniciar desde pausa cierra overlay');
});
