// Responsabilidad: definir el nivel usando las clases de entities/.
// Las posiciones se expresan en CELDAS (col, row) y las plantillas en TILES;
// entityFactory.js hace la única conversión a píxeles del mundo lógico.
// Recibe solo los datos del mundo que usa: { tile, cols, rows, templates }.

import { Platform } from '../entities/platform.js';
import { Ground } from '../entities/ground.js';
import { Goal } from '../entities/goal.js';
import { Coin } from '../entities/coin.js';
import { createRect } from './entityFactory.js';

export function createLevel({ tile, cols, rows, templates, definition }) {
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

  const [firstPlatformPosition, ...otherPlatformPositions] = definition.platforms;
  const firstPlatform = createRect(
    Platform,
    templates.platform,
    firstPlatformPosition.col,
    groundRow - firstPlatformPosition.rowOffset,
    tile
  );

  return {
    platforms: [
      groundLeft,
      groundRight,
      firstPlatform,
      ...otherPlatformPositions.map((position) =>
        firstPlatform.cloneAt(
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

export function drawLevel(ctx, level) {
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
