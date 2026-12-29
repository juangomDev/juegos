export interface PositionDef {
  col: number;
  rowOffset: number;
}

export interface LevelDefinition {
  name: string;
  platforms: PositionDef[];
  collectibles: PositionDef[];
  goal: PositionDef;
}

export const LEVELS: readonly LevelDefinition[] = Object.freeze([
  Object.freeze({
    name: 'Pradera',
    platforms: [
      { col: 4, rowOffset: 3 },
      { col: 12, rowOffset: 5 },
      { col: 20, rowOffset: 7 },
      { col: 30, rowOffset: 5 },
      { col: 38, rowOffset: 3 },
    ],
    collectibles: [
      { col: 6, rowOffset: 4 },
      { col: 14, rowOffset: 6 },
      { col: 22, rowOffset: 8 },
      { col: 32, rowOffset: 6 },
      { col: 39, rowOffset: 4 },
    ],
    goal: { col: 41, rowOffset: 5 },
  }),
  Object.freeze({
    name: 'Cumbres',
    platforms: [
      { col: 5, rowOffset: 3 },
      { col: 12, rowOffset: 5 },
      { col: 19, rowOffset: 7 },
      { col: 27, rowOffset: 5 },
      { col: 35, rowOffset: 7 },
      { col: 42, rowOffset: 4 },
    ],
    collectibles: [
      { col: 7, rowOffset: 4 },
      { col: 14, rowOffset: 6 },
      { col: 21, rowOffset: 8 },
      { col: 29, rowOffset: 6 },
      { col: 43, rowOffset: 5 },
    ],
    goal: { col: 44, rowOffset: 5 },
  }),
]);
