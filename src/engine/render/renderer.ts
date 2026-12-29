// Responsabilidad: dueño del canvas, auto-dimensionado manteniendo la proporción
// del viewport lógico y escalado de coordenadas lógicas a píxeles reales (HiDPI).
// NO conoce HTML ajeno (no busca h1 ni .hint) ni CONFIG del juego.
// No toca document/window en top-level: solo si le pasan canvasId sin canvas inyectado.

export interface WorldSize {
  width: number;
  height: number;
}

export interface RendererOptions {
  canvas?: HTMLCanvasElement;
  canvasId?: string;
  width: number;
  height: number;
  margin?: number;
}

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly world: WorldSize;
  readonly margin: number;
  private readonly onWindowResize = (): void => {
    this.resize();
  };

  constructor(options: RendererOptions) {
    let canvas = options.canvas ?? null;
    if (!canvas && options.canvasId && typeof document !== 'undefined') {
      canvas = document.getElementById(options.canvasId) as HTMLCanvasElement | null;
      if (!canvas) {
        throw new Error(`No se encontró el canvas #${options.canvasId} en el HTML`);
      }
    }
    if (!canvas) {
      throw new Error('Renderer necesita un canvas inyectado o un canvasId válido');
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('El canvas no soporta contexto 2D');
    }

    this.canvas = canvas;
    this.ctx = ctx;
    this.world = { width: options.width, height: options.height };
    this.margin = options.margin ?? 32;

    this.resize();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', this.onWindowResize);
    }
  }

  resize(): void {
    const { canvas, world, margin } = this;
    const aspect = world.width / world.height;

    // Altura de los hermanos del canvas dentro de su contenedor (título, pistas...).
    // A diferencia de rect.top (que depende del propio canvas centrado y oscilaría),
    // los hermanos no cambian de altura al redimensionar el canvas: cálculo estable.
    let siblingsHeight = 0;
    const parent = canvas.parentElement;
    if (parent && parent.children) {
      for (let i = 0; i < parent.children.length; i++) {
        const child = parent.children[i];
        if (child !== canvas) {
          siblingsHeight += (child as HTMLElement).offsetHeight || 0;
        }
      }
    }

    const winW = typeof window !== 'undefined' ? window.innerWidth : world.width + margin * 2;
    const winH = typeof window !== 'undefined' ? window.innerHeight : world.height + margin * 2;
    const availableWidth = Math.max(320, winW - margin * 2);
    const availableHeight = Math.max(180, winH - siblingsHeight - margin * 2);

    const cssWidth = Math.min(availableWidth, availableHeight * aspect);
    const cssHeight = cssWidth / aspect;
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;

    canvas.style.width = `${Math.floor(cssWidth)}px`;
    canvas.style.height = `${Math.floor(cssHeight)}px`;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
  }

  beginFrame(): void {
    const { ctx, canvas, world } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(
      canvas.width / world.width,
      0,
      0,
      canvas.height / world.height,
      0,
      0
    );
  }

  destroy(): void {
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', this.onWindowResize);
    }
  }
}
