// Responsabilidad: moneda coleccionable con una caja de colisión cuadrada.

import { GameObject } from './gameObject.js';

export class Coin extends GameObject {
  collected: boolean;

  constructor(x: number, y: number, w: number, h: number, color: string) {
    super(x, y, w, h, color);
    this.collected = false;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    if (this.collected) return;

    ctx.save();
    ctx.beginPath();
    ctx.arc(
      this.x + this.w / 2,
      this.y + this.h / 2,
      Math.min(this.w, this.h) * 0.38,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff3b0';
    ctx.stroke();
    ctx.restore();
  }
}
