// Responsabilidad: clase padre de TODO elemento rectangular del juego.
// Guarda el estado común (posición, tamaño, color) y sabe dibujarse.

export class GameObject {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;

  constructor(x: number, y: number, w: number, h: number, color: string) {
    // x/y = esquina superior izquierda; sistema de coordenadas del canvas
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.color = color;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.w, this.h);
  }

  // Replica este objeto en otra posición, conservando w, h, color y SUBCLASE.
  cloneAt(x: number, y: number): this {
    const Ctor = this.constructor as new (
      x: number,
      y: number,
      w: number,
      h: number,
      color: string
    ) => this;
    return new Ctor(x, y, this.w, this.h, this.color);
  }
}
