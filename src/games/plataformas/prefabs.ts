// Prefabs del juego de plataformas (100% datos serializables) y función para
// registrarlos junto con los behaviors propios del juego en un Engine.

import type { Engine, PrefabDef } from '../../engine/index.js';
import { PHYSICS, PLAYER, TEMPLATES } from './config.js';
import { Collectible } from './behaviors/collectible.js';
import { GoalDoor } from './behaviors/goalDoor.js';

export const PREFABS: Record<string, PrefabDef> = {
  ground: {
    wTiles: TEMPLATES.ground.wTiles,
    hTiles: TEMPLATES.ground.hTiles,
    color: TEMPLATES.ground.color,
    zIndex: 1,
    tags: ['ground'],
    behaviors: [
      { type: 'shape', shape: 'rect' },
      { type: 'collider', layer: 'ground', collidesWith: [], solid: true },
    ],
  },
  platform: {
    wTiles: TEMPLATES.platform.wTiles,
    hTiles: TEMPLATES.platform.hTiles,
    color: TEMPLATES.platform.color,
    zIndex: 1,
    tags: ['platform'],
    behaviors: [
      { type: 'shape', shape: 'rect' },
      { type: 'collider', layer: 'ground', collidesWith: [], solid: true },
    ],
  },
  player: {
    wTiles: TEMPLATES.player.wTiles,
    hTiles: TEMPLATES.player.hTiles,
    color: TEMPLATES.player.color,
    zIndex: 10,
    tags: ['player'],
    behaviors: [
      { type: 'shape', shape: 'rect' },
      { type: 'body', gravityScale: 1 },
      { type: 'collider', layer: 'player', collidesWith: ['ground'], solid: true },
      {
        type: 'platformer',
        speed: PLAYER.SPEED,
        jumpVelocity: PHYSICS.JUMP_VELOCITY,
      },
    ],
  },
  coin: {
    color: TEMPLATES.coin.color,
    zIndex: 5,
    tags: ['coin'],
    behaviors: [
      { type: 'shape', shape: 'circle', strokeColor: '#fff3b0', lineWidth: 3 },
      {
        type: 'collider',
        layer: 'coin',
        collidesWith: ['player'],
        solid: false,
        shape: { type: 'circle' },
      },
      { type: 'collectible' },
    ],
  },
  goal: {
    wTiles: TEMPLATES.goal.wTiles,
    hTiles: TEMPLATES.goal.hTiles,
    color: TEMPLATES.goal.color,
    zIndex: 2,
    tags: ['goal'],
    behaviors: [
      { type: 'shape', shape: 'rect' },
      { type: 'collider', layer: 'goal', collidesWith: ['player'], solid: false },
      { type: 'goalDoor' },
    ],
  },
};

export function registerPlatformerContent(engine: Engine): void {
  engine.behaviors.register('collectible', (options) => new Collectible(options));
  engine.behaviors.register('goalDoor', (options) => new GoalDoor(options));

  for (const [name, def] of Object.entries(PREFABS)) {
    engine.prefabs.define(name, def);
  }
}
