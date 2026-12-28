// Responsabilidad: definir el nivel usando las clases de entities/.
// Las posiciones se expresan en CELDAS (col, row) y las plantillas en TILES;
// entityFactory.js hace la única conversión a píxeles del mundo lógico.
// Recibe solo los datos del mundo que usa: { tile, cols, rows, templates }.

import { Platform } from '../entities/platform.js';
import { Ground } from '../entities/ground.js';
import { Goal } from '../entities/goal.js';
import { createRect } from './entityFactory.js';

export function createLevel({ tile, cols, rows, templates }) {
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

  // Plataforma flotante creada desde su plantilla (5x1 celdas) y replicada
  // con cloneAt en otras celdas, sin repetir tamaño ni color.
  const firstPlatform = createRect(Platform, templates.platform, 4, groundRow - 3, tile);

  return {
    platforms: [
      groundLeft,
      groundRight,

      firstPlatform,
      firstPlatform.cloneAt(12 * tile, (groundRow - 5) * tile),
      firstPlatform.cloneAt(20 * tile, (groundRow - 7) * tile),
      firstPlatform.cloneAt(30 * tile, (groundRow - 5) * tile),
      firstPlatform.cloneAt(38 * tile, (groundRow - 3) * tile),
    ],
    // Meta (bandera) sobre la última plataforma
    goal: createRect(Goal, templates.goal, 41, groundRow - 5, tile),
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
}
