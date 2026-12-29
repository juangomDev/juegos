// Responsabilidad: reloj del juego con requestAnimationFrame.
// Calcula dt en segundos (capado a maxDt para evitar saltos enormes al volver
// de otra pestaña) y lo entrega a un callback tick(dt). Se puede parar con stop().

export class Loop {
  readonly maxDt: number;
  private readonly tick: (dt: number) => void;
  private rafId: number | null = null;
  private lastTime: number | null = null;
  private running = false;

  constructor(tick: (dt: number) => void, maxDt = 0.05) {
    this.tick = tick;
    this.maxDt = maxDt;
  }

  start(): void {
    if (this.running) return;
    if (typeof requestAnimationFrame !== 'function') {
      throw new Error('requestAnimationFrame no está disponible en este entorno');
    }
    this.running = true;
    this.lastTime = null;

    const frame = (timestamp: number): void => {
      if (!this.running) return;
      const dt =
        this.lastTime === null
          ? 0
          : Math.min(Math.max((timestamp - this.lastTime) / 1000, 0), this.maxDt);
      this.lastTime = timestamp;
      this.tick(dt);
      if (this.running) {
        this.rafId = requestAnimationFrame(frame);
      }
    };

    this.rafId = requestAnimationFrame(frame);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
    this.lastTime = null;
  }
}
