// Responsabilidad: el jugador, un GameObject con velocidad, estado y movimiento.
// No importa CONFIG: recibe su tamaño, posición inicial y velocidad ya resueltos.
// La física (gravedad/salto) y las colisiones siguen siendo sistemas separados.

import { GameObject } from './gameObject.js';

export class Player extends GameObject {
  spawnX: number;
  spawnY: number;
  speed: number;
  velX: number;
  velY: number;
  onGround: boolean;

  constructor(x: number, y: number, w: number, h: number, color: string, speed: number) {
    super(x, y, w, h, color);

    // Guardamos el spawn para poder reiniciar sin consultar config
    this.spawnX = x;
    this.spawnY = y;
    this.speed = speed;

    this.velX = 0;
    this.velY = 0;
    this.onGround = false;
  }

  updateHorizontal(input: { left: boolean; right: boolean }, dt: number): void {
    // -1 izquierda, +1 derecha, 0 quieto (si se pulsan ambas, se cancelan)
    const direction = Number(input.right) - Number(input.left);
    this.velX = direction * this.speed;
    this.x += this.velX * dt;
  }

  updateVertical(dt: number): void {
    // La física decide velY; aquí solo integramos la posición
    this.y += this.velY * dt;
  }

  reset(): void {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.velX = 0;
    this.velY = 0;
    this.onGround = false;
  }
}
