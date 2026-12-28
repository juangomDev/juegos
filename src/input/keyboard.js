// Responsabilidad: capturar el estado del teclado.
// No mueve al jugador ni cambia de escena: solo informa qué teclas están presionadas.

export function createKeyboard() {
  const keys = {
    left: false,
    right: false,
    jump: false,
    restart: false,
    // Avisos de un solo frame para acciones puntuales (se consumen en update)
    jumpPressed: false,
    restartPressed: false,
    startPressed: false,
    pausePressed: false,
    leftPressed: false,
    rightPressed: false,
  };

  // Mapa de teclas físicas -> acciones del juego.
  // `event.code` no depende del idioma del teclado (mejor que `event.key`).
  const KEY_MAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'jump',
    ArrowUp: 'jump',
    KeyW: 'jump',
    KeyR: 'restart',
    Enter: 'start',
    Escape: 'pause',
    KeyP: 'pause',
  };

  // Acciones que solo queremos detectar en el instante de pulsar
  const EDGE_ACTIONS = {
    jump: 'jumpPressed',
    restart: 'restartPressed',
    start: 'startPressed',
    pause: 'pausePressed',
    left: 'leftPressed',
    right: 'rightPressed',
  };

  window.addEventListener('keydown', (event) => {
    const action = KEY_MAP[event.code];
    if (!action) return;

    // Evitamos que las flechas o el espacio hagan scroll en la página
    event.preventDefault();

    // event.repeat es true cuando el sistema repite una tecla mantenida
    const edgeFlag = EDGE_ACTIONS[action];
    if (edgeFlag && !event.repeat && !keys[action]) {
      keys[edgeFlag] = true;
    }

    keys[action] = true;
  });

  window.addEventListener('keyup', (event) => {
    const action = KEY_MAP[event.code];
    if (!action) return;

    event.preventDefault();
    keys[action] = false;
  });

  return keys;
}
