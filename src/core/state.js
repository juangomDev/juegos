// Responsabilidad: estado global de una partida y reinicio.
// No conoce CONFIG: coordina al jugador (que sabe resetearse a sí mismo).

export function createInitialState() {
  return {
    mode: 'playing', // 'playing' | 'won'
  };
}

export function resetGame(state, player) {
  player.reset();
  state.mode = 'playing';
}
