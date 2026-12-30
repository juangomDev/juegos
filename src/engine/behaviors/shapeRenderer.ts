// ShapeRenderer: dibuja la entidad como rectángulo, círculo, cápsula o polígono.
// No requiere sprites: suficiente para prototipos y demos de colisión.

import { Behavior, type BehaviorSchemaField } from '../scene/behavior.js';
import type { Entity } from '../scene/entity.js';
import type { BehaviorSpec } from '../scene/levelTypes.js';
import type { ColliderShape, Point } from '../collisions/shapes.js';

type ShapeKind = 'rect' | 'circle' | 'capsule' | 'polygon';

export interface ShapeRendererOptions {
  shape?: ShapeKind | ColliderShape;
  color?: string;
  strokeColor?: string;
  lineWidth?: number;
  alpha?: number;
}

function toShapeKind(shape: ShapeRendererOptions['shape']): ShapeKind {
  if (!shape) return 'rect';
  if (typeof shape === 'string') return shape;
  return shape.type;
}

function normalizeDrawShape(shape: ShapeRendererOptions['shape']): ColliderShape {
  if (!shape || shape === 'rect') return { type: 'rect' };
  if (shape === 'circle') return { type: 'circle' };
  if (shape === 'capsule') return { type: 'capsule', radius: 20, halfLength: 30 };
  if (shape === 'polygon') {
    return {
      type: 'polygon',
      points: [
        { x: 0, y: -30 },
        { x: 28, y: 24 },
        { x: -28, y: 24 },
      ],
    };
  }
  return shape;
}

export class ShapeRenderer extends Behavior {
  readonly type = 'shape';
  shape: ShapeKind;
  shapeSpec: ColliderShape;
  color?: string;
  strokeColor?: string;
  lineWidth?: number;
  alpha?: number;

  static schema: BehaviorSchemaField[] = [
    { key: 'shape', label: 'Forma (rect | circle | capsule | polygon)', kind: 'string' },
    { key: 'color', label: 'Color de relleno', kind: 'color' },
    { key: 'strokeColor', label: 'Color de borde', kind: 'color' },
    { key: 'lineWidth', label: 'Grosor de borde', kind: 'number', min: 0 },
    { key: 'alpha', label: 'Opacidad', kind: 'number', min: 0, max: 1, step: 0.05 },
  ];

  constructor(options: ShapeRendererOptions = {}) {
    super();
    this.shape = toShapeKind(options.shape);
    this.shapeSpec = normalizeDrawShape(options.shape);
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
    const cx =
      entity.x + entity.w / 2 + (this.shapeSpec.type === 'rect' ? 0 : (this.shapeSpec.offsetX ?? 0));
    const cy =
      entity.y + entity.h / 2 + (this.shapeSpec.type === 'rect' ? 0 : (this.shapeSpec.offsetY ?? 0));
    const inset = this.strokeColor ? strokeW / 2 : 0;

    if (this.shapeSpec.type === 'circle') {
      const radius = Math.max(
        0,
        (this.shapeSpec.radius ?? Math.min(entity.w, entity.h) / 2) - inset
      );
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      this.paint(ctx, fill, strokeW);
    } else if (this.shapeSpec.type === 'capsule') {
      const radius = Math.max(0, this.shapeSpec.radius - inset);
      const half = Math.max(0, this.shapeSpec.halfLength);
      const angle = ((this.shapeSpec.angle ?? 0) * Math.PI) / 180;
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-half, -radius);
      ctx.lineTo(half, -radius);
      ctx.arc(half, 0, radius, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(-half, radius);
      ctx.arc(-half, 0, radius, Math.PI / 2, -Math.PI / 2);
      ctx.closePath();
      this.paint(ctx, fill, strokeW);
    } else if (this.shapeSpec.type === 'polygon') {
      const points = this.shapeSpec.points;
      if (points.length > 0) {
        ctx.beginPath();
        ctx.moveTo(cx + points[0].x, cy + points[0].y);
        for (let i = 1; i < points.length; i++) {
          const p = points[i] as Point;
          ctx.lineTo(cx + p.x, cy + p.y);
        }
        ctx.closePath();
        this.paint(ctx, fill, strokeW);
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

  private paint(ctx: CanvasRenderingContext2D, fill: string, strokeW: number): void {
    ctx.fillStyle = fill;
    ctx.fill();
    if (this.strokeColor) {
      ctx.strokeStyle = this.strokeColor;
      ctx.lineWidth = strokeW;
      ctx.stroke();
    }
  }

  toSpec(): BehaviorSpec {
    const spec: BehaviorSpec = { type: this.type, shape: this.shape };
    if (this.shapeSpec.type !== 'rect') {
      spec.shape = this.shapeSpec as unknown as Record<string, unknown>;
    }
    if (this.color !== undefined) spec.color = this.color;
    if (this.strokeColor !== undefined) spec.strokeColor = this.strokeColor;
    if (this.lineWidth !== undefined) spec.lineWidth = this.lineWidth;
    if (this.alpha !== undefined) spec.alpha = this.alpha;
    return spec;
  }
}