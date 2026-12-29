// Punto de entrada: conecta módulos y define transiciones entre pantallas.
// No contiene lógica de juego: solo ensambla las piezas.
// Al ser <script type="module">, el navegador lo ejecuta tras parsear el HTML,
// así que el canvas ya existe y no hace falta escuchar DOMContentLoaded.

import { WIDTH, HEIGHT } from './config.js';
import { createRenderer } from './render/canvas.js';
import { createKeyboard } from './input/keyboard.js';
import { SceneManager } from './core/sceneManager.js';
import { MenuScene } from './scenes/menuScene.js';
import { LevelSelectScene } from './scenes/levelSelectScene.js';
import { createGameScene } from './scenes/gameScene.js';
import { LEVELS } from './world/levelData.js';
import { startLoop } from './core/loop.js';

const CANVAS_ID = 'game';

function bootstrap(): void {
  // 1) Renderer: dueño del canvas, del tamaño del mundo y del auto-resize
  const renderer = createRenderer(CANVAS_ID, { width: WIDTH, height: HEIGHT });

  // 2) Entrada del jugador y pila de pantallas
  const keyboard = createKeyboard();
  const sceneManager = new SceneManager();

  // 3) Navegación entre pantallas: menú -> selector de niveles -> partida
  let highestUnlockedLevel = 0;

  function showMenu(): void {
    sceneManager.replace(new MenuScene({ onStart: showLevelSelect }));
  }

  function showLevelSelect(): void {
    sceneManager.replace(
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
    if (!levelDefinition || levelIndex > highestUnlockedLevel) return;

    const nextLevelIndex = levelIndex + 1;
    const hasNextLevel = nextLevelIndex < LEVELS.length;

    sceneManager.replace(
      createGameScene({
        manager: sceneManager,
        levelDefinition,
        onLevelComplete: () => {
          if (hasNextLevel) {
            highestUnlockedLevel = Math.max(
              highestUnlockedLevel,
              nextLevelIndex
            );
          }
        },
        onNextLevel: hasNextLevel
          ? () => startLevel(nextLevelIndex)
          : null,
        onSelectLevel: showLevelSelect,
      })
    );
  }

  // 4) Pantalla inicial (con la pila vacía, replace equivale a push)
  showMenu();

  // 5) Bucle: actualizar escenas -> preparar frame -> dibujar capas
  startLoop({ renderer, sceneManager, keyboard });
}

bootstrap();
