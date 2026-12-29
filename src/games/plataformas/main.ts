// Punto de entrada del juego de plataformas, construido SOBRE la librería del motor.
// Exporta createPlatformerGame para montar el juego en tests (sin DOM)
// y solo auto-arranca en el navegador si existe <canvas id="game">.

import { WIDTH, HEIGHT, PHYSICS, INPUT_BINDINGS } from './config.js';
import { Engine } from '../../engine/index.js';
import { MenuScene } from './scenes/menuScene.js';
import { LevelSelectScene } from './scenes/levelSelectScene.js';
import { createGameScene } from './scenes/gameScene.js';
import { LEVELS } from './levelData.js';
import { registerPlatformerContent } from './prefabs.js';
import { loadProgress, saveProgress, type StorageLike } from './storage.js';

export interface PlatformerGameOptions {
  canvas?: HTMLCanvasElement;
  canvasId?: string;
  storage?: StorageLike | null;
}

export interface PlatformerGame {
  engine: Engine;
  showMenu: () => void;
  showLevelSelect: () => void;
  startLevel: (levelIndex: number) => void;
  getHighestUnlockedLevel: () => number;
}

export function createPlatformerGame(
  options: PlatformerGameOptions = {}
): PlatformerGame {
  const engine = new Engine({
    canvas: options.canvas,
    canvasId: options.canvas ? undefined : options.canvasId ?? 'game',
    width: WIDTH,
    height: HEIGHT,
    gravity: PHYSICS.GRAVITY,
  });
  engine.input.bind(INPUT_BINDINGS);
  registerPlatformerContent(engine);

  // Valida y acota el progreso persistido al rango real de niveles [0, LEVELS.length - 1]
  const maxIndex = Math.max(0, LEVELS.length - 1);
  const stored = loadProgress(options.storage).highestUnlockedLevel;
  let highestUnlockedLevel = Math.min(Math.max(0, stored), maxIndex);

  function showMenu(): void {
    engine.scenes.replace(new MenuScene({ onStart: showLevelSelect }));
  }

  function showLevelSelect(): void {
    engine.scenes.replace(
      new LevelSelectScene({
        levels: LEVELS,
        highestUnlockedLevel,
        onSelectLevel: startLevel,
        onBack: showMenu,
      })
    );
  }

  function startLevel(levelIndex: number): void {
    const levelDefinition = LEVELS[levelIndex];
    if (!levelDefinition || levelIndex < 0 || levelIndex > highestUnlockedLevel) return;

    const nextLevelIndex = levelIndex + 1;
    const hasNextLevel = nextLevelIndex < LEVELS.length;

    engine.scenes.replace(
      createGameScene({
        levelDefinition,
        onLevelComplete: () => {
          if (hasNextLevel) {
            highestUnlockedLevel = Math.max(highestUnlockedLevel, nextLevelIndex);
          }
          saveProgress({ highestUnlockedLevel }, options.storage);
        },
        onNextLevel: hasNextLevel ? () => startLevel(nextLevelIndex) : null,
        onSelectLevel: showLevelSelect,
      })
    );
  }

  showMenu();

  return {
    engine,
    showMenu,
    showLevelSelect,
    startLevel,
    getHighestUnlockedLevel: () => highestUnlockedLevel,
  };
}

// Auto-arranque SOLO en navegador con el canvas del juego presente.
// Al importar este módulo en Node (tests) no ocurre ningún side-effect.
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.getElementById('game')) {
    const game = createPlatformerGame();
    game.engine.start();
  }
}
