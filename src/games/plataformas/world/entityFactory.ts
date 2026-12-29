// Responsabilidad: traducir plantillas en TILES a entidades en píxeles del mundo.
// Es el ÚNICO lugar que convierte columnas/filas y wTiles/hTiles a unidades de mundo;
// las entidades no saben nada de la cuadrícula ni de CONFIG.

import type { GameObject } from '../entities/gameObject.js';

export interface Template {
  wTiles: number;
  hTiles: number;
  color: string;
}

export interface RectOverrides {
  wTiles?: number;
  hTiles?: number;
  color?: string;
  extra?: unknown[];
}

type EntityConstructor<T extends GameObject> = new (
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  ...extra: any[]
) => T;

export function createRect<T extends GameObject>(
  EntityClass: EntityConstructor<T>,
  template: Template,
  col: number,
  row: number,
  tile: number,
  overrides: RectOverrides = {}
): T {
  const {
    wTiles = template.wTiles,
    hTiles = template.hTiles,
    color = template.color,
    extra = [], // argumentos adicionales del constructor (ej. speed del Player)
  } = overrides;

  return new EntityClass(
    col * tile,
    row * tile,
    wTiles * tile,
    hTiles * tile,
    color,
    ...extra
  );
}
