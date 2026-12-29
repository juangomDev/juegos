// Responsabilidad: la escena jugable (composición: nivel + física + colisiones + reglas).
// Importa las piezas concretas de config.ts y pasa a cada sistema SOLO lo que necesita.

import {
  TILE, COLS, ROWS, WIDTH, HEIGHT, GAME, FONT,
  PHYSICS, PLAYER, TEMPLATES,
} from '../config.js';
import { Scene } from './scene.js';
import { createLevel, drawLevel, type Level } from '../world/level.js';
import { createRect } from '../world/entityFactory.js';
import { Player as PlayerEntity } from '../entities/player.js';
import { createInitialState, loseLife, resetGame, type GameState } from '../core/state.js';
import { applyGravity, jump } from '../physics/gravity.js';
import {
  resolveHorizontal,
  resolveVertical,
  clampToScreen,
} from '../collisions/resolve.js';
import { aabb } from '../collisions/aabb.js';
import { PauseScene } from './pauseScene.js';
import { WinScene } from './winScene.js';
import { GameOverScene } from './gameOverScene.js';
import type { SceneManager } from '../core/sceneManager.js';
import type { KeyboardState } from '../input/keyboard.js';
import type { LevelDefinition } from '../world/levelData.js';

export interface GameSceneOptions {
  manager: SceneManager;
  levelDefinition: LevelDefinition;
  onLevelComplete?: () => void;
  onNextLevel?: (() => void) | null;
  onSelectLevel?: () => void;
}

export class GameScene extends Scene {
  manager: SceneManager;
  levelDefinition: LevelDefinition;
  onLevelComplete: () => void;
  onNextLevel: (() => void) | null;
  onSelectLevel: () => void;
  level: Level;
  player: PlayerEntity;
  state: GameState;

  constructor({
    manager,
    levelDefinition,
    onLevelComplete = () => {},
    onNextLevel = null,
    onSelectLevel = () => {},
  }: GameSceneOptions) {
    super();
    this.manager = manager;
    this.levelDefinition = levelDefinition;
    this.onLevelComplete = onLevelComplete;
    this.onNextLevel = onNextLevel;
    this.onSelectLevel = onSelectLevel;

    // Composición: las plantillas en tiles se traducen a entidades en píxeles
    this.level = createLevel({
      tile: TILE,
      cols: COLS,
      rows: ROWS,
      templates: TEMPLATES,
      definition: levelDefinition,
    });
    this.player = createRect(
      PlayerEntity,
      TEMPLATES.player,
      PLAYER.SPAWN_COL,
      PLAYER.SPAWN_ROW,
      TILE,
      { extra: [PLAYER.SPEED] }
    );
    this.state = createInitialState({
      lives: GAME.STARTING_LIVES,
      totalCoins: this.level.collectibles.length,
    });

    // Capas en orden de abajo arriba: fondo -> mundo -> jugador -> HUD
    this.addLayer((ctx) => {
      ctx.fillStyle = '#87ceeb'; // cielo
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    });
    this.addLayer((ctx) => drawLevel(ctx, this.level));
    this.addLayer((ctx) => this.player.draw(ctx));
    this.addLayer((ctx) => {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(16, 16, 430, 56);
      ctx.fillStyle = '#ffffff';
      ctx.font = FONT.hud;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `Monedas: ${this.state.coins}/${this.state.totalCoins}  |  Vidas: ${this.state.lives}`,
        32,
        44
      );
      ctx.restore();
    });
  }

  reset(): void {
    resetGame(
      this.state,
      this.player,
      this.level.collectibles,
      GAME.STARTING_LIVES
    );
  }

  update(keyboard: KeyboardState, dt: number): void {
    // Pausa: apilamos PauseScene encima (bloqueante) sin tocar el estado del nivel
    if (keyboard.pausePressed) {
      keyboard.pausePressed = false;
      this.manager.push(
        new PauseScene({
          manager: this.manager,
          onRestart: () => this.reset(),
          onSelectLevel: this.onSelectLevel,
        })
      );
      return;
    }

    // La meta funciona como una puerta: hay que estar dentro, apoyado y saltar.
    if (
      keyboard.jumpPressed &&
      this.player.onGround &&
      this.level.goal &&
      aabb(this.player, this.level.goal)
    ) {
      keyboard.jumpPressed = false;
      this.state.mode = 'won';
      this.onLevelComplete();
      this.manager.push(
        new WinScene({
          manager: this.manager,
          levelName: this.levelDefinition.name,
          coins: this.state.coins,
          totalCoins: this.state.totalCoins,
          onRestart: () => this.reset(),
          onContinue: this.onNextLevel || this.onSelectLevel,
          onSelectLevel: this.onSelectLevel,
          hasNextLevel: Boolean(this.onNextLevel),
        })
      );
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
      // Perder una vida conserva las monedas y reposiciona al jugador.
      if (!loseLife(this.state, this.player)) {
        this.manager.push(
          new GameOverScene({
            manager: this.manager,
            coins: this.state.coins,
            totalCoins: this.state.totalCoins,
            onRestart: () => this.reset(),
            onSelectLevel: this.onSelectLevel,
          })
        );
      }
      return;
    }

    for (const collectible of this.level.collectibles) {
      if (!collectible.collected && aabb(this.player, collectible)) {
        collectible.collected = true;
        this.state.coins += 1;
      }
    }
  }
}

// Factory de escenas: crea una partida para la definición de nivel seleccionada.
export function createGameScene(options: GameSceneOptions): GameScene {
  return new GameScene(options);
}
