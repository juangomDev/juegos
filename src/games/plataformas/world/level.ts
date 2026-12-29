// Responsabilidad: definir el nivel usando las clases de entities/.
// Las posiciones se expresan en CELDAS (col, row) y las plantillas en TILES;
// entityFactory.ts hace la única conversión a píxeles del mundo lógico.
// Recibe solo los datos del mundo que usa: { tile, cols, rows, templates }.

import { Platform } from '../entities/platform.js';
import { Ground } from '../entities/ground.js';
import { Goal } from '../entities/goal.js';
import { Coin } from '../entities/coin.js';
import type { GameObject } from '../entities/gameObject.js';
import { createRect, type Template } from './entityFactory.js';
import type { LevelDefinition } from './levelData.js';

export interface Level {
  platforms: GameObject[];
  collectibles: Coin[];
  goal: Goal;
}

export interface LevelOptions {
  tile: number;
  cols: number;
  rows: number;
  templates: {
    ground: Template;
    platform: Template;
    coin: Template;
    goal: Template;
  };
  definition: LevelDefinition;
}

export function createLevel({ tile, cols, rows, templates, definition }: LevelOptions): Level {
  const groundRow = rows - 1; // última fila = suelo

  // Suelo con un hueco en el medio para poder caerse y probar el reinicio
  const gapCols = 3;
  const leftWidth = Math.floor((cols - gapCols) / 2);
  const rightCol = leftWidth + gapCols;

  const groundLeft = createRect(Ground, templates.ground, 0, groundRow, tile, {
    wTiles: leftWidth,
  });
  // Mismo suelo, otra columna: cloneAt conserva w/h/color y la subclase
  const groundRight = groundLeft.cloneAt(rightCol * tile, groundRow * tile);

  // Plantilla base en píxeles para replicar todas las plataformas con cloneAt
  // (también funciona si definition.platforms está vacío).
  const platformTemplate = createRect(
    Platform,
    templates.platform,
    0,
    0,
    tile
  );

  return {
    platforms: [
      groundLeft,
      groundRight,
      ...definition.platforms.map((position) =>
        platformTemplate.cloneAt(
          position.col * tile,
          (groundRow - position.rowOffset) * tile
        )
      ),
    ],
    collectibles: definition.collectibles.map((position) =>
      createRect(
        Coin,
        templates.coin,
        position.col,
        groundRow - position.rowOffset,
        tile
      )
    ),
    goal: createRect(
      Goal,
      templates.goal,
      definition.goal.col,
      groundRow - definition.goal.rowOffset,
      tile
    ),
  };
}

export function drawLevel(ctx: CanvasRenderingContext2D, level: Level): void {
  // Cada objeto sabe dibujarse a sí mismo (heredado de GameObject)
  for (const platform of level.platforms) {
    platform.draw(ctx);
  }
  if (level.goal) {
    level.goal.draw(ctx);
  }
  for (const collectible of level.collectibles) {
    collectible.draw(ctx);
  }
}
