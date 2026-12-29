// ShapeRenderer: dibuja la entidad como rectángulo o círculo con color/borde.
// No requiere sprites: suficiente para prototipos y niveles data-driven.

import { Behavior, type BehaviorSchemaField } from '../scene/behavior.js';
import type { Entity } from '../scene/entity.js';
import type { BehaviorSpec } from '../scene/levelTypes.js';

export interface ShapeRendererOptions {
  shape?: 'rect' | 'circle';
  color?: string;
  strokeColor?: string;
  lineWidth?: number;
  alpha?: number;
}

export class ShapeRenderer extends Behavior {
  readonly type = 'shape';
  shape: 'rect' | 'circle';
  color?: string;
  strokeColor?: string;
  lineWidth?: number;
  alpha?: number;

  static schema: BehaviorSchemaField[] = [
    { key: 'shape', label: 'Forma (rect | circle)', kind: 'string' },
    { key: 'color', label: 'Color de relleno', kind: 'color' },
    { key: 'strokeColor', label: 'Color de borde', kind: 'color' },
    { key: 'lineWidth', label: 'Grosor de borde', kind: 'number', min: 0 },
    { key: 'alpha', label: 'Opacidad', kind: 'number', min: 0, max: 1, step: 0.05 },
  ];

  constructor(options: ShapeRendererOptions = {}) {
    super();
    this.shape = options.shape ?? 'rect';
    this.color = options.color;
    this.strokeColor = options.strokeColor;
    this.lineWidth = options.lineWidth;
    this.alpha = options.alpha;
  }

  onDraw(entity: Entity, ctx: CanvasRenderingContext2D): void {
    ctx.save();
    if (this.alpha !== undefined) ctx.globalAlpha = this.alpha;

    const fill = this.color ?? entity.color ?? '#ffffff';
    const strokeW = this.lineWidth ?? 3;

    if (this.shape === 'circle') {
      const cx = entity.x + entity.w / 2;
      const cy = entity.y + entity.h / 2;
      // Con borde, el radio se reduce para que el trazo quede DENTRO del bounding box:
      // así la caja de colisión coincide con lo que ve el jugador.
      const inset = this.strokeColor ? strokeW / 2 : 0;
      const radius = Math.max(0, Math.min(entity.w, entity.h) / 2 - inset);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      if (this.strokeColor) {
        ctx.strokeStyle = this.strokeColor;
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = fill;
      ctx.fillRect(entity.x, entity.y, entity.w, entity.h);
      if (this.strokeColor) {
        ctx.strokeStyle = this.strokeColor;
        ctx.lineWidth = strokeW;
        ctx.strokeRect(entity.x, entity.y, entity.w, entity.h);
      }
    }

    ctx.restore();
  }

  toSpec(): BehaviorSpec {
    const spec: BehaviorSpec = { type: this.type, shape: this.shape };
    if (this.color !== undefined) spec.color = this.color;
    if (this.strokeColor !== undefined) spec.strokeColor = this.strokeColor;
    if (this.lineWidth !== undefined) spec.lineWidth = this.lineWidth;
    if (this.alpha !== undefined) spec.alpha = this.alpha;
    return spec;
  }
}
