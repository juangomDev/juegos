import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distUrl = (rel) => pathToFileURL(path.join(rootDir, 'dist', rel)).href;

test('Física y colisiones puras del motor siguen funcionando desde dist/engine', async () => {
  const { aabb } = await import(distUrl('engine/collisions/aabb.js'));
  const { applyGravity, jump } = await import(distUrl('engine/physics/gravity.js'));
  const { resolveVertical } = await import(distUrl('engine/collisions/resolve.js'));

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
  const result = resolveVertical(falling, [{ x: 0, y: 100, w: 200, h: 32 }]);
  assert.equal(falling.y, 68);
  assert.equal(falling.velY, 0);
  assert.equal(result.onGround, true);
});

test('Nivel con platforms: [] crea suelo izquierdo y derecho sin romperse', async () => {
  const { createLevel } = await import(distUrl('games/plataformas/world/level.js'));
  const { TEMPLATES, TILE, ROWS } = await import(distUrl('games/plataformas/config.js'));

  const emptyLevel = createLevel({
    tile: TILE,
    cols: 50,
    rows: ROWS,
    templates: TEMPLATES,
    definition: { name: 'Vacio', platforms: [], collectibles: [], goal: { col: 10, rowOffset: 5 } },
  });
  assert.equal(emptyLevel.platforms.length, 2);
});
