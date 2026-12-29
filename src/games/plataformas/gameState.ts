// Estado de una partida (vidas, monedas, modo) como datos puros + funciones.
// No conoce World ni Engine: la escena le pasa un callback respawnFn para
// reponer la posición del jugador cuando todavía quedan vidas.

export type GameMode = 'playing' | 'won' | 'gameOver';

export interface GameState {
  mode: GameMode;
  lives: number;
  coins: number;
  totalCoins: number;
}

export function createInitialState({
  lives,
  totalCoins,
}: {
  lives: number;
  totalCoins: number;
}): GameState {
  return {
    mode: 'playing',
    lives,
    coins: 0,
    totalCoins,
  };
}

// Devuelve true si la partida sigue (y llama a respawnFn), false si es gameOver.
// Las monedas NO se tocan: perder una vida conserva las monedas recogidas.
export function loseLife(state: GameState, respawnFn: () => void): boolean {
  if (state.mode !== 'playing') return false;

  state.lives -= 1;
  if (state.lives <= 0) {
    state.lives = 0;
    state.mode = 'gameOver';
    return false;
  }

  respawnFn();
  return true;
}

export function resetGame(state: GameState, lives: number, totalCoins?: number): void {
  state.mode = 'playing';
  state.lives = lives;
  state.coins = 0;
  if (totalCoins !== undefined) state.totalCoins = totalCoins;
}
