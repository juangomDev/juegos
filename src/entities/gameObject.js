// Responsabilidad: clase padre de TODO elemento rectangular del juego.
// Guarda el estado común (posición, tamaño, color) y sabe dibujarse.

export class GameObject {
  constructor(x, y, w, h, color) {
    // x/y = esquina superior izquierda; sistema de coordenadas del canvas
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.color = color;
  }

  draw(ctx) {
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.w, this.h);
  }

  // Replica este objeto en otra posición, conservando w, h, color y SUBCLASE.
  // `new this.constructor(...)` crea una instancia del tipo real (Platform,
  // Ground, Goal...), no siempre GameObject. Así defines w/h/color una sola vez.
  cloneAt(x, y) {
    return new this.constructor(x, y, this.w, this.h, this.color);
  }
}
