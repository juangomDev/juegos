import test from 'node:test';
import assert from 'node:assert/strict';
import { createFakeCanvas } from './helpers/fakes.mjs';

const engineUrl = new URL('../dist/engine/index.js', import.meta.url).href;

async function loadEngineModule() {
  return import(engineUrl);
}

test('Input: acciones con varias teclas, flancos de un solo frame y sin mutación externa', async () => {
  const { Input } = await loadEngineModule();
  const input = new Input();
  input.bind({
    left: ['ArrowLeft', 'KeyA'],
    jump: ['Space', 'KeyW'],
  });

  assert.equal(input.isDown('left'), false);
  assert.equal(input.wasPressed('left'), false);

  input.keyDown('ArrowLeft');
  assert.equal(input.isDown('left'), true);
  assert.equal(input.wasPressed('left'), true);

  // Repetición automática del sistema operativo no genera nuevos flancos tras endFrame
  input.endFrame();
  input.keyDown('ArrowLeft', true);
  assert.equal(input.isDown('left'), true);
  assert.equal(input.wasPressed('left'), false);

  // Segunda tecla de la MISMA acción tampoco genera un nuevo flanco
  input.keyDown('KeyA');
  assert.equal(input.wasPressed('left'), false);

  // Soltar una tecla mientras la otra sigue pulsada mantiene isDown
  input.keyUp('ArrowLeft');
  assert.equal(input.isDown('left'), true);
  assert.equal(input.wasPressed('left'), false);

  // Tras soltar todas y volver a pulsar, vuelve a haber flanco
  input.keyUp('KeyA');
  assert.equal(input.isDown('left'), false);
  input.endFrame();
  input.keyDown('KeyA');
  assert.equal(input.wasPressed('left'), true);

  input.releaseAll();
  assert.equal(input.isDown('left'), false);
  assert.equal(input.isDown('jump'), false);
});

test('Engine + SceneManager: inyección de engine, hooks de ciclo de vida y capas bloqueantes', async () => {
  const { Engine, Scene } = await loadEngineModule();
  const fake = createFakeCanvas();
  const engine = new Engine({ canvas: fake.canvas, width: 800, height: 450 });

  assert.equal(engine.viewportWidth, 800);
  assert.equal(engine.viewportHeight, 450);
  assert.equal(engine.gravity, 0);

  const log = [];
  class TestScene extends Scene {
    constructor(name, blocking = false) {
      super({ blocking });
      this.name = name;
      this.updates = 0;
      this.draws = 0;
      this.addLayer(() => {
        this.draws += 1;
      });
    }
    onEnter() {
      assert.ok(this.engine, 'engine inyectado antes de onEnter');
      log.push(`enter:${this.name}`);
    }
    onExit() {
      log.push(`exit:${this.name}`);
    }
    onPause() {
      log.push(`pause:${this.name}`);
    }
    onResume() {
      log.push(`resume:${this.name}`);
    }
    update() {
      this.updates += 1;
    }
  }

  const a = new TestScene('A', false);
  engine.scenes.push(a);
  assert.equal(a.engine, engine);
  assert.equal(a.updates, 0);
  engine.step(1 / 60);
  assert.equal(a.updates, 1);
  assert.equal(a.draws, 1);

  const overlay = new TestScene('Overlay', true);
  engine.scenes.push(overlay);
  engine.step(1 / 60);
  assert.equal(a.updates, 1, 'escena de abajo congelada por overlay bloqueante');
  assert.equal(a.draws, 2, 'escena de abajo se sigue dibujando detrás del overlay');
  assert.equal(overlay.draws, 1);

  engine.scenes.pop();
  assert.ok(log.includes('exit:Overlay'));
  assert.ok(log.includes('resume:A'));

  const b = new TestScene('B', false);
  engine.scenes.replace(b);
  assert.equal(engine.scenes.current, b);
  assert.ok(log.includes('exit:A'));
});

test('SceneManager: snapshot de update evita que escenas nuevas reciban update en el mismo frame', async () => {
  const { Engine, Scene } = await loadEngineModule();
  const fake = createFakeCanvas();
  const engine = new Engine({ canvas: fake.canvas, width: 800, height: 450 });

  const events = [];
  class Pusher extends Scene {
    update() {
      events.push('pusher');
      const pushed = new Scene({ blocking: false });
      pushed.update = () => events.push('pushed-update');
      engine.scenes.push(pushed);
    }
  }
  engine.scenes.push(new Pusher());
  engine.step(1 / 60);
  assert.deepEqual(events, ['pusher'], 'la escena apilada no recibe update en este frame');

  // Regresión: muerte + tecla de reintento en el MISMO frame no cierra GameOver al instante
  engine.scenes.replace(new Scene());
  class Lethal extends Scene {
    constructor() {
      super({ blocking: false });
      this.died = false;
    }
    update() {
      if (this.died) return;
      this.died = true;
      if (this.engine.input.wasPressed('restart')) {
        const over = new Scene({ blocking: true });
        over.update = () => {
          if (this.engine.input.wasPressed('restart')) this.engine.scenes.pop();
        };
        engine.scenes.push(over);
      }
    }
  }
  engine.input.bind({ restart: ['KeyR'] });
  const lethal = new Lethal();
  engine.scenes.replace(lethal);
  engine.input.keyDown('KeyR');
  engine.step(1 / 60);
  assert.equal(engine.scenes.stack.length, 2, 'GameOver sigue apilado tras el frame en que murió');
  engine.step(1 / 60);
  assert.equal(engine.scenes.stack.length, 2, 'mantener R pulsado tampoco lo cierra');
  engine.input.keyUp('KeyR');
  engine.step(1 / 60);
  engine.input.keyDown('KeyR');
  engine.step(1 / 60);
  assert.equal(engine.scenes.stack.length, 1, 're-pulsar R ya en GameOver sí reinicia/cierra');
});

test('Engine: start/stop gestionan rAF, primer dt = 0 y cap de dt en 0.05', async () => {
  const { Engine, Scene } = await loadEngineModule();
  const fake = createFakeCanvas();
  const engine = new Engine({ canvas: fake.canvas, width: 1600, height: 672 });

  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancel = globalThis.cancelAnimationFrame;
  let nextId = 1;
  const callbacks = new Map();
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextId++;
    callbacks.set(id, fn);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    callbacks.delete(id);
  };

  try {
    const dts = [];
    const scene = new Scene();
    scene.update = (dt) => dts.push(dt);
    engine.scenes.push(scene);

    engine.start();
    assert.equal(callbacks.size, 1, 'start programa un frame de rAF');

    const runOne = (ts) => {
      const [id, fn] = callbacks.entries().next().value;
      callbacks.delete(id);
      fn(ts);
    };

    runOne(1000);
    runOne(1016);
    runOne(5000); // hueco enorme (pestaña en segundo plano)
    assert.equal(dts[0], 0);
    assert.ok(Math.abs(dts[1] - 0.016) < 1e-9);
    assert.equal(dts[2], 0.05, 'dt queda capado a 0.05 s');

    engine.stop();
    assert.equal(callbacks.size, 0, 'stop cancela el rAF pendiente');
    assert.equal(callbacks.size, 0);
  } finally {
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCancel;
  }
});
