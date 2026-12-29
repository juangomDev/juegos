// Configuración / "perillas" del juego.
// Unidades: MUNDO LÓGICO (el renderer escala a píxeles reales de pantalla).
// Convención: velocidades en unidades/segundo (el loop calcula dt).
// Cada pieza se exporta por separado (para importar solo lo que necesitas)
// y también se agrupa en CONFIG (para quemar todo el juego desde un lugar).

export const TILE = 32;
export const COLS = 50;
export const ROWS = 21; // 50x21 celdas = 1600x672 mundo lógico
export const WIDTH = COLS * TILE;
export const HEIGHT = ROWS * TILE;

// Física (unidades/segundo, independiente de FPS)
export const PHYSICS = Object.freeze({
  GRAVITY: 2160,        // u/s²
  JUMP_VELOCITY: -720,  // u/s (negativo = hacia arriba)
});

// Jugador
export const PLAYER = Object.freeze({
  SPEED: 240, // u/s
  SPAWN_COL: 2,
  SPAWN_ROW: ROWS - 3, // se apoya sobre el suelo (fila ROWS-1)
});

export const GAME = Object.freeze({
  STARTING_LIVES: 3,
});

// Tipografía (en unidades de mundo; el escalado la ajusta a pantalla)
export const FONT = Object.freeze({
  title: 'bold 60px system-ui, sans-serif',
  body: '36px system-ui, sans-serif',
  winTitle: 'bold 100px system-ui, sans-serif',
  winBody: '30px system-ui, sans-serif',
  hud: 'bold 28px system-ui, sans-serif',
  hint: 'bold 22px system-ui, sans-serif',
});

// Plantillas por tipo (tamaños en TILES, no en píxeles)
export const TEMPLATES = Object.freeze({
  platform: Object.freeze({ wTiles: 5, hTiles: 1, color: '#588157' }),
  ground:   Object.freeze({ wTiles: 1, hTiles: 1, color: '#3a5a40' }),
  goal:     Object.freeze({ wTiles: 1, hTiles: 2, color: '#ffd166' }),
  player:   Object.freeze({ wTiles: 1, hTiles: 2, color: '#e63946' }),
  coin:     Object.freeze({ wTiles: 1, hTiles: 1, color: '#ffca3a' }),
});

// Teclas del juego -> acciones abstractas que consume el motor
export const INPUT_BINDINGS = Object.freeze({
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['Space', 'ArrowUp', 'KeyW'],
  restart: ['KeyR'],
  start: ['Enter'],
  pause: ['Escape', 'KeyP'],
});

// Agrupación cómoda: punto de entrada para main.ts y las escenas
export const CONFIG = Object.freeze({
  TILE, COLS, ROWS, WIDTH, HEIGHT,
  PHYSICS, PLAYER, GAME, FONT, TEMPLATES, INPUT_BINDINGS,
});
