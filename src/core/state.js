// Responsabilidad: estado global de una partida y reinicio.
// No conoce CONFIG: coordina al jugador (que sabe resetearse a sí mismo).

export function createInitialState({ lives, totalCoins }) {
  return {
    mode: 'playing', // 'playing' | 'won' | 'gameOver'
    lives,
    coins: 0,
    totalCoins,
  };
}

export function loseLife(state, player) {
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

export function resetGame(state, player, collectibles, startingLives) {
  player.reset();
  state.mode = 'playing';
  state.lives = startingLives;
  state.coins = 0;
  for (const collectible of collectibles) {
    collectible.collected = false;
  }
}
