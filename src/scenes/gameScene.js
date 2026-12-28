// Responsabilidad: la escena jugable (composición: nivel + física + colisiones + reglas).
// Importa las piezas concretas de config.js y pasa a cada sistema SOLO lo que necesita.

import {
  TILE, COLS, ROWS, WIDTH, HEIGHT,
  PHYSICS, PLAYER, TEMPLATES,
} from '../config.js';
import { Scene } from './scene.js';
import { createLevel, drawLevel } from '../world/level.js';
import { createRect } from '../world/entityFactory.js';
import { Player as PlayerEntity } from '../entities/player.js';
import { createInitialState, resetGame } from '../core/state.js';
import { applyGravity, jump } from '../physics/gravity.js';
import {
  resolveHorizontal,
  resolveVertical,
  clampToScreen,
} from '../collisions/resolve.js';
import { aabb } from '../collisions/aabb.js';
import { PauseScene } from './pauseScene.js';
import { WinScene } from './winScene.js';

export class GameScene extends Scene {
  constructor({ manager }) {
    super();
    this.manager = manager;

    // Composición: las plantillas en tiles se traducen a entidades en píxeles
    this.level = createLevel({
      tile: TILE,
      cols: COLS,
      rows: ROWS,
      templates: TEMPLATES,
    });
    this.player = createRect(
      PlayerEntity,
      TEMPLATES.player,
      PLAYER.SPAWN_COL,
      PLAYER.SPAWN_ROW,
      TILE,
      { extra: [PLAYER.SPEED] }
    );
    this.state = createInitialState();

    // Capas en orden de abajo arriba: fondo -> mundo -> jugador
    this.addLayer((ctx) => {
      ctx.fillStyle = '#87ceeb'; // cielo
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    });
    this.addLayer((ctx) => drawLevel(ctx, this.level));
    this.addLayer((ctx) => this.player.draw(ctx));
  }

  reset() {
    resetGame(this.state, this.player);
  }

  update(keyboard, dt) {
    // Pausa: apilamos PauseScene encima (bloqueante) sin tocar el estado del nivel
    if (keyboard.pausePressed) {
      keyboard.pausePressed = false;
      this.manager.push(new PauseScene({ manager: this.manager }));
      return;
    }

    // 1) Física vertical: gravedad y salto (usa onGround del frame anterior).
    //    La escena pasa los números; physics/ no sabe de CONFIG.
    applyGravity(this.player, PHYSICS.GRAVITY, dt);
    if (keyboard.jumpPressed) {
      jump(this.player, PHYSICS.JUMP_VELOCITY);
      keyboard.jumpPressed = false;
    }

    // 2) Preparamos onGround: solo resolveVertical lo pondrá true si hay apoyo
    this.player.onGround = false;

    // 3) Eje X: mover -> resolver choques laterales
    this.player.updateHorizontal(keyboard, dt);
    resolveHorizontal(this.player, this.level.platforms);

    // 4) Eje Y: mover -> resolver apoyos y techos
    this.player.updateVertical(dt);
    resolveVertical(this.player, this.level.platforms);

    // 5) Límites de la pantalla (solo ancho; por abajo se reinicia)
    clampToScreen(this.player, WIDTH);

    // 6) Reglas del juego
    if (this.player.y > HEIGHT) {
      // Caída por el hueco: reiniciar el nivel
      this.reset();
      return;
    }

    if (this.level.goal && aabb(this.player, this.level.goal)) {
      // Tocamos la meta: apilamos la pantalla de victoria
      this.manager.push(
        new WinScene({
          manager: this.manager,
          onRestart: () => this.reset(),
        })
      );
    }
  }
}

// Factory de escenas: crea una partida nueva con su nivel y su jugador
export function createGameScene(manager) {
  return new GameScene({ manager });
}
