// Responsabilidad: la escena jugable (composición: nivel + física + colisiones + reglas).
// Lee acciones del motor (this.engine.input) SIN modificar su estado.

import {
  TILE, COLS, ROWS, GAME, FONT,
  PHYSICS, PLAYER, TEMPLATES,
} from '../config.js';
import { createLevel, drawLevel, type Level } from '../world/level.js';
import { createRect } from '../world/entityFactory.js';
import { Player as PlayerEntity } from '../entities/player.js';
import { createInitialState, loseLife, resetGame, type GameState } from '../state.js';
import {
  Scene,
  applyGravity,
  jump,
  resolveHorizontal,
  resolveVertical,
  clampToScreen,
  aabb,
} from '../../../engine/index.js';
import { PauseScene } from './pauseScene.js';
import { WinScene } from './winScene.js';
import { GameOverScene } from './gameOverScene.js';
import type { LevelDefinition } from '../world/levelData.js';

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
  level: Level;
  player: PlayerEntity;
  state: GameState;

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

    this.addLayer((ctx) => {
      ctx.fillStyle = '#87ceeb';
      ctx.fillRect(0, 0, this.engine.viewportWidth, this.engine.viewportHeight);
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

  update(dt: number): void {
    const input = this.engine.input;
    const scenes = this.engine.scenes;
    const viewportW = this.engine.viewportWidth;
    const viewportH = this.engine.viewportHeight;

    if (input.wasPressed('pause')) {
      scenes.push(
        new PauseScene({
          onRestart: () => this.reset(),
          onSelectLevel: this.onSelectLevel,
        })
      );
      return;
    }

    const jumpPressed = input.wasPressed('jump');

    // Meta como puerta: dentro + apoyado + saltar
    if (
      jumpPressed &&
      this.player.onGround &&
      this.level.goal &&
      aabb(this.player, this.level.goal)
    ) {
      this.state.mode = 'won';
      this.onLevelComplete();
      scenes.push(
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
      return;
    }

    applyGravity(this.player, PHYSICS.GRAVITY, dt);
    if (jumpPressed) {
      jump(this.player, PHYSICS.JUMP_VELOCITY);
    }

    this.player.onGround = false;

    this.player.updateHorizontal(
      { left: input.isDown('left'), right: input.isDown('right') },
      dt
    );
    resolveHorizontal(this.player, this.level.platforms);

    this.player.updateVertical(dt);
    this.player.onGround = resolveVertical(this.player, this.level.platforms).onGround;

    clampToScreen(this.player, viewportW);

    if (this.player.y > viewportH) {
      if (!loseLife(this.state, this.player)) {
        scenes.push(
          new GameOverScene({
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

export function createGameScene(options: GameSceneOptions): GameScene {
  return new GameScene(options);
}
