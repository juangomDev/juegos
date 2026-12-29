// Responsabilidad: estado global de una partida y reinicio.
// No conoce CONFIG: coordina al jugador (que sabe resetearse a sí mismo).

export type GameMode = 'playing' | 'won' | 'gameOver';

export interface GameState {
  mode: GameMode;
  lives: number;
  coins: number;
  totalCoins: number;
}

interface ResettablePlayer {
  reset(): void;
}

interface CollectibleFlag {
  collected: boolean;
}

export function createInitialState({ lives, totalCoins }: { lives: number; totalCoins: number }): GameState {
  return {
    mode: 'playing', // 'playing' | 'won' | 'gameOver'
    lives,
    coins: 0,
    totalCoins,
  };
}

export function loseLife(state: GameState, player: ResettablePlayer): boolean {
  if (state.mode !== 'playing') return false;

  state.lives -= 1;
  if (state.lives <= 0) {
    state.lives = 0;
    state.mode = 'gameOver';
    return false;
  }

  player.reset();
  return true;
}

export function resetGame(
  state: GameState,
  player: ResettablePlayer,
  collectibles: CollectibleFlag[],
  startingLives: number
): void {
  player.reset();
  state.mode = 'playing';
  state.lives = startingLives;
  state.coins = 0;
  for (const collectible of collectibles) {
    collectible.collected = false;
  }
}
