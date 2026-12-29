// Responsabilidad: acceso al canvas, auto-dimensionado con la proporción del
// mundo lógico y escalado de coordenadas del mundo al tamaño real de pantalla.
// No conoce CONFIG: recibe el tamaño del mundo una sola vez al crearse.

export interface WorldSize {
  width: number;
  height: number;
}

export interface Renderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  world: WorldSize;
}

export function createRenderer(canvasId: string, world: WorldSize): Renderer {
  const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error(`No se encontró el canvas #${canvasId} en index.html`);
  }
  // El "contexto" 2D es el objeto con los métodos para dibujar (rectángulos, etc.)
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error(`El canvas #${canvasId} no soporta contexto 2D`);
  }
  const renderer: Renderer = { canvas, ctx, world: { width: world.width, height: world.height } };

  // El renderer es dueño del canvas: también gestiona su reajuste al resize
  resizeRenderer(renderer);
  window.addEventListener('resize', () => resizeRenderer(renderer));

  return renderer;
}

export function resizeRenderer(renderer: Renderer): void {
  const { canvas, world } = renderer;
  const aspect = world.width / world.height;

  // Espacio disponible de la ventana (se calcula desde window, no desde el
  // contenedor, para que el propio canvas no altere el cálculo al crecer).
  const title = document.querySelector('h1') as HTMLElement | null;
  const hint = document.querySelector('.hint') as HTMLElement | null;
  const chromeHeight =
    (title ? title.offsetHeight + 12 : 0) +
    (hint ? hint.offsetHeight + 10 : 0) +
    40;
  const availableWidth = Math.max(320, window.innerWidth - 40);
  const availableHeight = Math.max(180, window.innerHeight - chromeHeight);

  // El mayor rectángulo con la misma proporción del mundo que cabe en el espacio disponible
  const cssWidth = Math.min(availableWidth, availableHeight * aspect);
  const cssHeight = cssWidth / aspect;

  // devicePixelRatio: más píxeles reales en pantallas HiDPI/Retina para que se vea nítido
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = `${Math.floor(cssWidth)}px`;
  canvas.style.height = `${Math.floor(cssHeight)}px`;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
}

export function beginFrame(renderer: Renderer): void {
  const { ctx, canvas, world } = renderer;

  // 1) Resetear transformación y limpiar TODO el lienzo a tamaño real.
  // Sin el reset, clearRect usaría la escala del frame anterior.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 2) Escalar del mundo lógico (world.width x world.height) al canvas real.
  // Todas las escenas dibujan en coordenadas lógicas sin saber cuánto mide el canvas.
  ctx.setTransform(
    canvas.width / world.width,
    0,
    0,
    canvas.height / world.height,
    0,
    0
  );
}
