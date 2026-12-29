// Traduce el formato compacto de niveles del juego ({ col, rowOffset }) a
// LevelData puro (100% serializable a JSON) para World.loadLevel().
// No instancia clases: solo devuelve datos.

import { TILE, COLS, ROWS, PHYSICS, PLAYER } from './config.js';
import type { LevelData, InstanceSpec } from '../../engine/index.js';
import type { LevelDefinition } from './levelData.js';

export const COIN_TILES = 0.6;

export interface BuildLevelOptions {
  tile?: number;
  cols?: number;
  rows?: number;
  coinTiles?: number;
  spawnCol?: number;
  spawnRow?: number;
}

export function buildLevelData(
  definition: LevelDefinition,
  options: BuildLevelOptions = {}
): LevelData {
  const tile = options.tile ?? TILE;
  const cols = options.cols ?? COLS;
  const rows = options.rows ?? ROWS;
  const coinTiles = options.coinTiles ?? COIN_TILES;
  const spawnCol = options.spawnCol ?? PLAYER.SPAWN_COL;
  const spawnRow = options.spawnRow ?? PLAYER.SPAWN_ROW;

  const groundRow = rows - 1; // última fila = suelo

  // Hueco central de 3 celdas en el suelo
  const gapCols = 3;
  const leftWidth = Math.floor((cols - gapCols) / 2);
  const rightCol = leftWidth + gapCols;
  const rightWidth = Math.max(0, cols - rightCol);

  const coinSize = coinTiles * tile;

  const instances: InstanceSpec[] = [
    // Suelo izquierdo y derecho
    { prefab: 'ground', col: 0, row: groundRow, wTiles: leftWidth, hTiles: 1 },
    { prefab: 'ground', col: rightCol, row: groundRow, wTiles: rightWidth, hTiles: 1 },

    // Plataformas flotantes (wTiles/hTiles por defecto vienen del prefab)
    ...definition.platforms.map((position) => ({
      prefab: 'platform',
      col: position.col,
      row: groundRow - position.rowOffset,
    })),

    // Meta ANTES que el jugador: su behavior (priority -10) se evalúa antes
    // de que PlatformerController consuma el salto, garantizando "dentro + salta -> gana".
    {
      prefab: 'goal',
      col: definition.goal.col,
      row: groundRow - definition.goal.rowOffset,
    },

    // Monedas: tamaño 0.6 celdas, centradas horizontalmente en su celda y
    // apoyadas en el borde inferior de la celda (sobre la plataforma de esa fila).
    ...definition.collectibles.map((position) => ({
      prefab: 'coin',
      x: (position.col + (1 - coinTiles) / 2) * tile,
      y: (groundRow - position.rowOffset + 1) * tile - coinSize,
      w: coinSize,
      h: coinSize,
    })),

    // Jugador
    { prefab: 'player', col: spawnCol, row: spawnRow },
  ];

  return {
    gravity: PHYSICS.GRAVITY,
    tileSize: tile,
    bounds: { minX: 0, maxX: cols * tile, minY: 0 }, // sin maxY: caer por abajo mata
    cameraBounds: { minX: 0, minY: 0, maxX: cols * tile, maxY: rows * tile },
    instances,
  };
}
