// Tipos de datos PUROS (100% serializables a JSON) para prefabs, niveles y overrides.
// Estos son los formatos que en el futuro leerá/escribirá el IDE visual.

export type BehaviorSpec = { type: string } & Record<string, unknown>;

export interface WorldBounds {
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
}

export interface PrefabDef {
  w?: number;
  h?: number;
  wTiles?: number;
  hTiles?: number;
  color?: string;
  zIndex?: number;
  tags?: string[];
  behaviors: BehaviorSpec[];
}

export interface InstanceSpec {
  prefab: string;
  x?: number;
  y?: number;
  col?: number;
  row?: number;
  w?: number;
  h?: number;
  wTiles?: number;
  hTiles?: number;
  color?: string;
  zIndex?: number;
  tags?: string[];
  behaviorOverrides?: Record<string, Record<string, unknown>>;
}

export interface LevelData {
  gravity?: number;
  tileSize?: number;
  bounds?: WorldBounds;
  cameraBounds?: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };
  instances: InstanceSpec[];
}
