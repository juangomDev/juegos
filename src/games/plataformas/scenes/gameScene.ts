// Responsabilidad: la escena jugable construida sobre World + prefabs + behaviors.
// La lógica de colisiones/física la ejecuta World; las reglas de juego del nivel
// (monedas, vidas, caída al vacío, meta) se conectan aquí mediante eventos del World
// y el estado puro de gameState.ts. Input se usa SIEMPRE en modo solo-lectura.

import { GAME, FONT, PHYSICS, TILE } from '../config.js';
import type { LevelDefinition } from '../levelData.js';
import { buildLevelData } from '../levelBuilder.js';
import { registerPlatformerContent } from '../prefabs.js';
import { createInitialState, loseLife, resetGame, type GameState } from '../gameState.js';
import {
  Scene,
  World,
  Body2D,
  type Entity,
  type LevelData,
} from '../../../engine/index.js';
import { PauseScene } from './pauseScene.js';
import { WinScene } from './winScene.js';
import { GameOverScene } from './gameOverScene.js';

export interface GameSceneOptions {
  levelDefinition: LevelDefinition;
  onLevelComplete?: () => void;
  onNextLevel?: (() => void) | null;
  onSelectLevel?: () => void;
}

export class GameScene extends Scene {
  levelDefinition: LevelDefinition;
  onLevelComplete: () => void;
  onNextLevel: (() => void) | null;
  onSelectLevel: () => void;

  declare world: World;
  state!: GameState;
  levelData: LevelData;

  private initialized = false;
  private subscribed = false;

  constructor({
    levelDefinition,
    onLevelComplete = () => {},
    onNextLevel = null,
    onSelectLevel = () => {},
  }: GameSceneOptions) {
    super();
    this.levelDefinition = levelDefinition;
    this.onLevelComplete = onLevelComplete;
    this.onNextLevel = onNextLevel;
    this.onSelectLevel = onSelectLevel;
    this.levelData = buildLevelData(levelDefinition);

    // Fondo cielo fijo a pantalla
    this.addLayer((ctx) => {
      ctx.fillStyle = '#87ceeb';
      ctx.fillRect(0, 0, this.engine.viewportWidth, this.engine.viewportHeight);
    });

    // HUD en coordenadas de pantalla (mismos textos, posiciones y fuente que el original)
    this.addScreenLayer((ctx) => {
      if (!this.state) return;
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

    // Entidades del nivel dibujadas en capa de mundo (con transformación de cámara)
    this.addWorldLayer((ctx) => {
      if (this.world) this.world.draw(ctx);
    });
  }

  get player(): Entity {
    return this.world.findByTag('player')[0];
  }

  onEnter(): void {
    if (!this.initialized) {
      if (
        !this.engine.prefabs.has('player') ||
        !this.engine.behaviors.has('collectible') ||
        !this.engine.behaviors.has('goalDoor')
      ) {
        registerPlatformerContent(this.engine);
      }

      this.world = new World(this.engine, {
        gravity: PHYSICS.GRAVITY,
        tileSize: TILE,
      });
      this.world.loadLevel(this.levelData);
      this.state = createInitialState({
        lives: GAME.STARTING_LIVES,
        totalCoins: this.levelDefinition.collectibles.length,
      });
      const p = this.player;
      if (p) this.world.camera.follow(p);
      this.initialized = true;
    }

    if (!this.subscribed) {
      this.world.events.on('coin:collected', this.handleCoinCollected);
      this.world.events.on('goal:entered', this.handleGoalEntered);
      this.subscribed = true;
    }
  }

  onExit(): void {
    if (this.subscribed && this.world) {
      this.world.events.off('coin:collected', this.handleCoinCollected);
      this.world.events.off('goal:entered', this.handleGoalEntered);
      this.subscribed = false;
    }
  }

  private readonly handleCoinCollected = (): void => {
    if (this.state.mode !== 'playing') return;
    this.state.coins += 1;
  };

  private readonly handleGoalEntered = (): void => {
    if (this.state.mode !== 'playing') return;
    this.state.mode = 'won';
    this.onLevelComplete();
    this.engine.scenes.push(
      new WinScene({
        levelName: this.levelDefinition.name,
        coins: this.state.coins,
        totalCoins: this.state.totalCoins,
        onRestart: () => this.reset(),
        onContinue: this.onNextLevel || this.onSelectLevel,
        onSelectLevel: this.onSelectLevel,
        hasNextLevel: Boolean(this.onNextLevel),
      })
    );
  };

  reset(): void {
    this.world.loadLevel(this.levelData);
    resetGame(this.state, GAME.STARTING_LIVES, this.levelDefinition.collectibles.length);
    const p = this.player;
    if (p) {
      this.world.camera.follow(p);
    }
  }

  private respawnPlayer(): void {
    const p = this.player;
    if (!p) return;
    p.x = p.spawnX;
    p.y = p.spawnY;
    const body = p.getBehavior(Body2D);
    if (body) {
      body.velX = 0;
      body.velY = 0;
      body.onGround = false;
    }
    this.world.camera.update();
  }

  private handleFall(): void {
    const survived = loseLife(this.state, () => this.respawnPlayer());
    if (!survived) {
      this.world.paused = true;
      this.engine.scenes.push(
        new GameOverScene({
          coins: this.state.coins,
          totalCoins: this.state.totalCoins,
          onRestart: () => this.reset(),
          onSelectLevel: this.onSelectLevel,
        })
      );
    }
  }

  update(_dt: number): void {
    const input = this.engine.input;
    const scenes = this.engine.scenes;

    if (input.wasPressed('pause')) {
      scenes.push(
        new PauseScene({
          onRestart: () => this.reset(),
          onSelectLevel: this.onSelectLevel,
        })
      );
      return;
    }

    if (this.state.mode !== 'playing') return;

    // Las reglas de meta (GoalDoor) y monedas (Collectible) se disparan dentro de world.update
    this.world.update(_dt);
    if (this.world.paused || this.state.mode !== 'playing') return;

    const p = this.player;
    if (p && p.y > this.engine.viewportHeight) {
      this.handleFall();
    }
  }
}

export function createGameScene(options: GameSceneOptions): GameScene {
  return new GameScene(options);
}
