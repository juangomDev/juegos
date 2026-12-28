// Responsabilidad: traducir plantillas en TILES a entidades en píxeles del mundo.
// Es el ÚNICO lugar que convierte columnas/filas y wTiles/hTiles a unidades de mundo;
// las entidades no saben nada de la cuadrícula ni de CONFIG.

export function createRect(EntityClass, template, col, row, tile, overrides = {}) {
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
