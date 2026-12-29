// Responsabilidad: cámara 2D con posición de esquina superior izquierda (x, y),
// seguimiento opcional de un objetivo y límites del mundo visibles (bounds).

export interface CameraBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface FollowTarget {
  x: number;
  y: number;
  w?: number;
  h?: number;
}

export interface Camera2DOptions {
  viewportWidth: number;
  viewportHeight: number;
  bounds?: CameraBounds;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export class Camera2D {
  x = 0;
  y = 0;
  viewportWidth: number;
  viewportHeight: number;
  bounds?: CameraBounds;
  private target: FollowTarget | null = null;
  private offsetX = 0;
  private offsetY = 0;

  constructor({ viewportWidth, viewportHeight, bounds }: Camera2DOptions) {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this.bounds = bounds;
  }

  follow(target: FollowTarget, offsetX = 0, offsetY = 0): void {
    this.target = target;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.update(); // encuadra enseguida para no ver 1 frame desplazado
  }

  stopFollow(): void {
    this.target = null;
  }

  update(): void {
    if (this.target) {
      this.x =
        this.target.x +
        (this.target.w ?? 0) / 2 -
        this.viewportWidth / 2 +
        this.offsetX;
      this.y =
        this.target.y +
        (this.target.h ?? 0) / 2 -
        this.viewportHeight / 2 +
        this.offsetY;
    }

    if (this.bounds) {
      this.x = clamp(this.x, this.bounds.minX, this.bounds.maxX - this.viewportWidth);
      this.y = clamp(this.y, this.bounds.minY, this.bounds.maxY - this.viewportHeight);
    }
  }
}
