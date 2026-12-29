import test from 'node:test';
import assert from 'node:assert/strict';
import { createFakeCanvas } from './helpers/fakes.mjs';

const mainUrl = new URL('../dist/games/plataformas/main.js', import.meta.url).href;
const configUrl = new URL('../dist/games/plataformas/config.js', import.meta.url).href;

async function makeGame() {
  const { createPlatformerGame } = await import(mainUrl);
  const { HEIGHT } = await import(configUrl);
  const fake = createFakeCanvas();
  const game = createPlatformerGame({ canvas: fake.canvas });
  const step = (n = 1, dt = 1 / 60) => {
    for (let i = 0; i < n; i++) game.engine.step(dt);
  };
  const tap = (code) => {
    game.engine.input.keyDown(code);
    step(1);
    game.engine.input.keyUp(code);
  };
  const goToLevel1 = () => {
    tap('Enter'); // menú -> selector
    tap('Enter'); // selector -> nivel 1
  };
  return { game, fake, HEIGHT, step, tap, goToLevel1 };
}

test('Fase B: importar main.js en Node no produce side-effects de DOM', async () => {
  assert.equal(typeof globalThis.document, 'undefined');
  await import(mainUrl);
  assert.ok(true);
});

test('Fase B: paridad completa de flujo (menú, bloqueo, nivel 1, pausa, monedas, vidas, GameOver)', async () => {
  const { game, fake, HEIGHT, step, tap, goToLevel1 } = await makeGame();
  step();
  assert.ok(fake.hasText('JUEGO DE PLATAFORMAS'), 'arranca en el menú');

  tap('Enter');
  assert.ok(fake.hasText('SELECCIONA NIVEL'), 'Enter lleva al selector');

  tap('ArrowRight');
  tap('Enter');
  assert.ok(fake.hasText('SELECCIONA NIVEL'), 'nivel 2 bloqueado no se abre');

  tap('Escape');
  assert.ok(fake.hasText('JUEGO DE PLATAFORMAS'), 'Esc vuelve al menú');

  goToLevel1();
  assert.ok(fake.hasText('Monedas: 0/5'), 'HUD de monedas visible');
  assert.ok(fake.hasText('Vidas: 3'), 'HUD de vidas visible');

  const scene = game.engine.scenes.current;
  const startX = scene.player.x;

  // Movimiento horizontal por input sin mutar flags
  game.engine.input.keyDown('ArrowRight');
  step(5); // 20px: sigue lejos del borde de la plataforma 1 (col 4 -> x=128)
  game.engine.input.keyUp('ArrowRight');
  assert.ok(scene.player.x > startX + 15, 'jugador se movió a la derecha');
  assert.ok(scene.player.onGround, 'jugador sigue apoyado en el suelo');

  // Salto
  tap('Space');
  assert.ok(scene.player.y < scene.player.spawnY - 10, 'jugador salta al pulsar Space');
  step(90);
  assert.ok(scene.player.onGround, 'jugador vuelve a aterrizar');

  // Pausa congela el mundo y no se auto-cierra
  tap('Escape');
  assert.ok(fake.hasText('PAUSA'), 'abre overlay de pausa');
  const xDuringPause = scene.player.x;
  game.engine.input.keyDown('ArrowRight');
  step(15);
  game.engine.input.keyUp('ArrowRight');
  assert.equal(scene.player.x, xDuringPause, 'mundo congelado durante pausa');
  tap('Escape');
  assert.ok(!fake.hasText('PAUSA'), 'Esc reanuda la partida');

  // Recoger moneda: monedas +1 y se marca recogida
  const coin = scene.level.collectibles[0];
  scene.player.x = coin.x;
  scene.player.y = coin.y;
  step(1);
  assert.equal(scene.state.coins, 1, 'contador de monedas sube a 1');
  assert.equal(coin.collected, true, 'moneda marcada como recogida');

  // Perder 1 vida conserva monedas y reaparece en spawn
  scene.player.y = HEIGHT + 10;
  step(1);
  assert.equal(scene.state.lives, 2, 'quedan 2 vidas');
  assert.equal(scene.state.coins, 1, 'se conservan las monedas al perder 1 vida');
  assert.equal(scene.player.x, scene.player.spawnX, 'jugador reaparece en spawn X');

  // Perder las 2 vidas restantes -> Game Over -> R reinicia vidas y monedas
  scene.player.y = HEIGHT + 10;
  step(1);
  scene.player.y = HEIGHT + 10;
  step(1);
  assert.ok(fake.hasText('Fin del juego'), 'muestra Game Over tras 3 muertes');

  tap('KeyR');
  assert.ok(!fake.hasText('Fin del juego'), 'R cierra Game Over');
  assert.equal(scene.state.lives, 3, 'reinicio devuelve 3 vidas');
  assert.equal(scene.state.coins, 0, 'reinicio pone monedas a 0');
  assert.ok(scene.level.collectibles.every((c) => !c.collected), 'monedas del nivel reaparecen');
});

test('Fase B: victoria en meta exige salto dentro, desbloquea nivel 2 y Enter avanza al nivel 2', async () => {
  const { game, fake, step, tap, goToLevel1 } = await makeGame();
  goToLevel1();

  const scene = game.engine.scenes.current;
  const goal = scene.level.goal;

  // Estar dentro de la meta sin saltar NO gana
  scene.player.x = goal.x + 2;
  scene.player.y = goal.y + goal.h - scene.player.h;
  step(10);
  assert.ok(!fake.hasText('completado'), 'solo estar dentro no gana');

  // Apoyado dentro + salto -> victoria
  scene.player.y = goal.y + goal.h - scene.player.h;
  step(2);
  assert.ok(scene.player.onGround);
  tap('Space');
  assert.ok(fake.hasText('Pradera completado'), 'overlay de victoria visible');
  assert.ok(fake.hasText('Enter: siguiente'), 'ofrece siguiente nivel');

  tap('Enter');
  const level2Scene = game.engine.scenes.current;
  assert.notEqual(level2Scene, scene, 'Enter cambia a una nueva GameScene');
  assert.equal(level2Scene.levelDefinition.name, 'Cumbres');
  assert.ok(fake.hasText('Monedas: 0/5'), 'nivel 2 recién iniciado');
});
