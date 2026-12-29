import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFakeCanvas } from './helpers/fakes.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distUrl = (rel) => pathToFileURL(path.join(rootDir, 'dist', rel)).href;

const circle = (x, y, radius) => ({
  type: 'circle',
  center: { x, y },
  radius,
});
const capsule = (x1, y1, x2, y2, radius) => ({
  type: 'capsule',
  start: { x: x1, y: y1 },
  end: { x: x2, y: y2 },
  radius,
});
const polygon = (points) => ({ type: 'polygon', points });
const triangle = (x, y, size) =>
  polygon([
    { x, y },
    { x: x + size, y },
    { x: x + size / 2, y: y + size },
  ]);

test('Formas: rect, círculo, cápsula y polígono detectan solapamientos básicos', async () => {
  const { intersectsShapes } = await import(distUrl('engine/collisions/shapes.js'));

  assert.equal(
    intersectsShapes({ x: 0, y: 0, w: 20, h: 20 }, { x: 19, y: 0, w: 20, h: 20 }),
    true
  );
  assert.equal(
    intersectsShapes(circle(10, 10, 10), circle(29, 10, 10)),
    true
  );
  assert.equal(
    intersectsShapes(circle(10, 10, 10), circle(30, 10, 10)),
    false,
    'contacto tangente no cuenta como solapamiento'
  );
  assert.equal(
    intersectsShapes(circle(10, 10, 10), { x: 15, y: 5, w: 20, h: 20 }),
    true
  );
  assert.equal(
    intersectsShapes(capsule(0, 10, 20, 10, 5), circle(24, 10, 5)),
    true
  );
  assert.equal(
    intersectsShapes(capsule(0, 10, 20, 10, 5), { x: 24, y: 5, w: 10, h: 10 }),
    true
  );
  assert.equal(
    intersectsShapes(capsule(0, 10, 20, 10, 5), capsule(10, 15, 10, 40, 5)),
    true
  );
  assert.equal(
    intersectsShapes(triangle(0, 0, 20), { x: 8, y: 8, w: 4, h: 4 }),
    true
  );
  assert.equal(
    intersectsShapes(triangle(0, 0, 20), { x: 20, y: 0, w: 10, h: 10 }),
    false
  );
  assert.equal(
    intersectsShapes(circle(10, 10, 6), triangle(0, 0, 20)),
    true
  );
  assert.equal(
    intersectsShapes(capsule(0, 10, 20, 10, 3), triangle(0, 0, 20)),
    true
  );
});

test('Collider: shape se serializa y solo triggers admiten formas distintas de rect', async () => {
  const { Collider } = await import(distUrl('engine/index.js'));

  const trigger = new Collider({
    layer: 'coin',
    collidesWith: ['player'],
    solid: false,
    shape: { type: 'circle', radius: 10, offsetX: 2 },
  });
  assert.deepEqual(trigger.toSpec().shape, {
    type: 'circle',
    radius: 10,
    offsetX: 2,
    offsetY: 0,
  });

  assert.throws(
    () =>
      new Collider({
        layer: 'wall',
        solid: true,
        shape: { type: 'circle', radius: 10 },
      }),
    /formas sólidas distintas de rect/
  );
});

test('World: trigger circular dispara onOverlap contra jugador rectangular', async () => {
  const { Engine, World, Behavior } = await import(distUrl('engine/index.js'));
  const { canvas } = createFakeCanvas();
  const engine = new Engine({ canvas, width: 800, height: 450 });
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
      return { type: this.type };
    }
  }
  engine.behaviors.register('counter', () => new Counter());
  engine.prefabs.define('circleTrigger', {
    w: 20,
    h: 20,
    behaviors: [
      {
        type: 'collider',
        layer: 'coin',
        collidesWith: ['player'],
        solid: false,
        shape: { type: 'circle' },
      },
      { type: 'counter' },
    ],
  });
  engine.prefabs.define('rectPlayer', {
    w: 20,
    h: 20,
    behaviors: [
      { type: 'collider', layer: 'player', collidesWith: ['coin'], solid: false },
      { type: 'counter' },
    ],
  });

  const world = new World(engine, { gravity: 0 });
  world.spawn('circleTrigger', { x: 0, y: 0 });
  world.spawn('rectPlayer', { x: 15, y: 15 });
  world.update(1 / 60);
  assert.equal(overlaps, 2, 'ambas entidades reciben el overlap por trigger circular');

  overlaps = 0;
  const world2 = new World(engine, { gravity: 0 });
  world2.spawn('circleTrigger', { x: 0, y: 0 });
  world2.spawn('rectPlayer', { x: 20, y: 0 });
  world2.update(1 / 60);
  assert.equal(overlaps, 0, 'contacto tangente circular no genera overlap');
});
