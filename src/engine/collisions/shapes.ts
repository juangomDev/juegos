import { aabb, type Rect } from './aabb.js';

export interface Point {
  x: number;
  y: number;
}

export type ColliderShape =
  | { type: 'rect' }
  | { type: 'circle'; radius?: number; offsetX?: number; offsetY?: number }
  | {
      type: 'capsule';
      radius: number;
      halfLength: number;
      angle?: number;
      offsetX?: number;
      offsetY?: number;
    }
  | {
      type: 'polygon';
      points: readonly Point[];
      offsetX?: number;
      offsetY?: number;
    };

export type WorldShape =
  | Rect
  | { type: 'circle'; center: Point; radius: number }
  | { type: 'capsule'; start: Point; end: Point; radius: number }
  | { type: 'polygon'; points: Point[] };

export function normalizeColliderShape(shape?: ColliderShape): ColliderShape {
  if (shape === undefined || shape.type === 'rect') return { type: 'rect' };

  const offsetX = finiteOrZero(shape.offsetX, 'offsetX');
  const offsetY = finiteOrZero(shape.offsetY, 'offsetY');

  if (shape.type === 'circle') {
    if (shape.radius !== undefined && (!Number.isFinite(shape.radius) || shape.radius <= 0)) {
      throw new RangeError('El radio del círculo debe ser un número mayor que 0');
    }
    return { type: 'circle', radius: shape.radius, offsetX, offsetY };
  }

  if (shape.type === 'capsule') {
    if (!Number.isFinite(shape.radius) || shape.radius <= 0) {
      throw new RangeError('El radio de la cápsula debe ser un número mayor que 0');
    }
    if (!Number.isFinite(shape.halfLength) || shape.halfLength < 0) {
      throw new RangeError('La mitad de la longitud de la cápsula debe ser 0 o mayor');
    }
    const angle = shape.angle ?? 0;
    if (!Number.isFinite(angle)) {
      throw new TypeError('El ángulo de la cápsula debe ser un número finito en grados');
    }
    return {
      type: 'capsule',
      radius: shape.radius,
      halfLength: shape.halfLength,
      angle,
      offsetX,
      offsetY,
    };
  }

  if (shape.type === 'polygon') {
    validateConvexPolygon(shape.points);
    return {
      type: 'polygon',
      points: shape.points.map(({ x, y }) => ({ x, y })),
      offsetX,
      offsetY,
    };
  }

  throw new TypeError(`Forma de colisión desconocida: ${(shape as { type?: unknown }).type}`);
}

export function toWorldShape(rect: Rect, shape: ColliderShape): WorldShape {
  if (shape.type === 'rect') return { x: rect.x, y: rect.y, w: rect.w, h: rect.h };

  const center = {
    x: rect.x + rect.w / 2 + (shape.offsetX ?? 0),
    y: rect.y + rect.h / 2 + (shape.offsetY ?? 0),
  };

  if (shape.type === 'circle') {
    return {
      type: 'circle',
      center,
      radius: shape.radius ?? Math.min(rect.w, rect.h) / 2,
    };
  }

  if (shape.type === 'capsule') {
    const angle = ((shape.angle ?? 0) * Math.PI) / 180;
    const dx = Math.cos(angle) * shape.halfLength;
    const dy = Math.sin(angle) * shape.halfLength;
    return {
      type: 'capsule',
      start: { x: center.x - dx, y: center.y - dy },
      end: { x: center.x + dx, y: center.y + dy },
      radius: shape.radius,
    };
  }

  return {
    type: 'polygon',
    points: shape.points.map((point) => ({
      x: center.x + point.x,
      y: center.y + point.y,
    })),
  };
}

export function intersectsShapes(a: WorldShape, b: WorldShape): boolean {
  if (!aabb(boundsOf(a), boundsOf(b))) return false;

  if (isRect(a) && isRect(b)) return aabb(a, b);
  if (isCircle(a) && isCircle(b)) return circlesIntersect(a, b);
  if (isCircle(a) && isRect(b)) return circleRectIntersect(a, b);
  if (isRect(a) && isCircle(b)) return circleRectIntersect(b, a);
  if (isPolygon(a) && isPolygon(b)) return polygonsIntersect(a.points, b.points);
  if (isCircle(a) && isPolygon(b)) return circlePolygonIntersect(a, b.points);
  if (isPolygon(a) && isCircle(b)) return circlePolygonIntersect(b, a.points);
  if (isCapsule(a) && isCircle(b)) return capsuleCircleIntersect(a, b);
  if (isCircle(a) && isCapsule(b)) return capsuleCircleIntersect(b, a);
  if (isCapsule(a) && isCapsule(b)) {
    return segmentDistanceSquared(a.start, a.end, b.start, b.end) <
      (a.radius + b.radius) ** 2;
  }
  if (isCapsule(a) && isRect(b)) return capsulePolygonIntersect(a, rectPoints(b));
  if (isRect(a) && isCapsule(b)) return capsulePolygonIntersect(b, rectPoints(a));
  if (isCapsule(a) && isPolygon(b)) return capsulePolygonIntersect(a, b.points);
  if (isPolygon(a) && isCapsule(b)) return capsulePolygonIntersect(b, a.points);
  if (isRect(a) && isPolygon(b)) return polygonsIntersect(rectPoints(a), b.points);
  if (isPolygon(a) && isRect(b)) return polygonsIntersect(a.points, rectPoints(b));

  throw new TypeError('No se pudo determinar la intersección entre las formas');
}

function finiteOrZero(value: number | undefined, name: string): number {
  if (value === undefined) return 0;
  if (!Number.isFinite(value)) throw new TypeError(`${name} debe ser un número finito`);
  return value;
}

function validateConvexPolygon(points: readonly Point[]): void {
  if (!Array.isArray(points) || points.length < 3) {
    throw new TypeError('Un polígono necesita al menos 3 vértices');
  }
  for (const point of points) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new TypeError('Los vértices del polígono deben tener coordenadas finitas');
    }
  }

  let turnSign = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const c = points[(i + 2) % points.length];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (cross === 0) continue;
    const sign = Math.sign(cross);
    if (turnSign !== 0 && sign !== turnSign) {
      throw new TypeError('Solo se admiten polígonos convexos');
    }
    turnSign = sign;
  }
  if (turnSign === 0) throw new TypeError('Los vértices del polígono no pueden ser colineales');
}

function boundsOf(shape: WorldShape): Rect {
  if (isRect(shape)) return shape;
  if (isCircle(shape)) {
    return {
      x: shape.center.x - shape.radius,
      y: shape.center.y - shape.radius,
      w: shape.radius * 2,
      h: shape.radius * 2,
    };
  }
  if (isCapsule(shape)) {
    const minX = Math.min(shape.start.x, shape.end.x) - shape.radius;
    const minY = Math.min(shape.start.y, shape.end.y) - shape.radius;
    return {
      x: minX,
      y: minY,
      w: Math.max(shape.start.x, shape.end.x) - Math.min(shape.start.x, shape.end.x) + 2 * shape.radius,
      h: Math.max(shape.start.y, shape.end.y) - Math.min(shape.start.y, shape.end.y) + 2 * shape.radius,
    };
  }
  const xs = shape.points.map((point) => point.x);
  const ys = shape.points.map((point) => point.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {
    x: minX,
    y: minY,
    w: Math.max(...xs) - minX,
    h: Math.max(...ys) - minY,
  };
}

function circlesIntersect(
  a: Extract<WorldShape, { type: 'circle' }>,
  b: Extract<WorldShape, { type: 'circle' }>
): boolean {
  return distanceSquared(a.center, b.center) < (a.radius + b.radius) ** 2;
}

function circleRectIntersect(
  circle: Extract<WorldShape, { type: 'circle' }>,
  rect: Rect
): boolean {
  const closest = {
    x: clamp(circle.center.x, rect.x, rect.x + rect.w),
    y: clamp(circle.center.y, rect.y, rect.y + rect.h),
  };
  return distanceSquared(circle.center, closest) < circle.radius ** 2;
}

function circlePolygonIntersect(
  circle: Extract<WorldShape, { type: 'circle' }>,
  points: readonly Point[]
): boolean {
  if (pointInPolygon(circle.center, points)) return true;
  for (const [a, b] of polygonEdges(points)) {
    if (pointSegmentDistanceSquared(circle.center, a, b) < circle.radius ** 2) return true;
  }
  return false;
}

function capsuleCircleIntersect(
  capsule: Extract<WorldShape, { type: 'capsule' }>,
  circle: Extract<WorldShape, { type: 'circle' }>
): boolean {
  return pointSegmentDistanceSquared(circle.center, capsule.start, capsule.end) <
    (capsule.radius + circle.radius) ** 2;
}

function capsulePolygonIntersect(
  capsule: Extract<WorldShape, { type: 'capsule' }>,
  points: readonly Point[]
): boolean {
  if (pointInPolygon(capsule.start, points) || pointInPolygon(capsule.end, points)) return true;
  for (const [a, b] of polygonEdges(points)) {
    if (segmentDistanceSquared(capsule.start, capsule.end, a, b) < capsule.radius ** 2) {
      return true;
    }
  }
  return false;
}

function polygonsIntersect(a: readonly Point[], b: readonly Point[]): boolean {
  return !hasSeparatingAxis(a, b) && !hasSeparatingAxis(b, a);
}

function hasSeparatingAxis(source: readonly Point[], target: readonly Point[]): boolean {
  for (const [a, b] of polygonEdges(source)) {
    const axis = { x: -(b.y - a.y), y: b.x - a.x };
    const projectionA = project(source, axis);
    const projectionB = project(target, axis);
    if (projectionA.max <= projectionB.min || projectionB.max <= projectionA.min) return true;
  }
  return false;
}

function project(points: readonly Point[], axis: Point): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const point of points) {
    const value = point.x * axis.x + point.y * axis.y;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return { min, max };
}

function pointInPolygon(point: Point, polygon: readonly Point[]): boolean {
  let inside = false;
  for (const [a, b] of polygonEdges(polygon)) {
    if (pointSegmentDistanceSquared(point, a, b) === 0) return true;
    const crosses = (a.y > point.y) !== (b.y > point.y);
    if (crosses && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

function polygonEdges(points: readonly Point[]): Array<[Point, Point]> {
  return points.map((point, index) => [point, points[(index + 1) % points.length]]);
}

function rectPoints(rect: Rect): Point[] {
  return [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.w, y: rect.y },
    { x: rect.x + rect.w, y: rect.y + rect.h },
    { x: rect.x, y: rect.y + rect.h },
  ];
}

function segmentDistanceSquared(a1: Point, a2: Point, b1: Point, b2: Point): number {
  if (segmentsIntersect(a1, a2, b1, b2)) return 0;
  return Math.min(
    pointSegmentDistanceSquared(a1, b1, b2),
    pointSegmentDistanceSquared(a2, b1, b2),
    pointSegmentDistanceSquared(b1, a1, a2),
    pointSegmentDistanceSquared(b2, a1, a2)
  );
}

function segmentsIntersect(a: Point, b: Point, c: Point, d: Point): boolean {
  const abC = orientation(a, b, c);
  const abD = orientation(a, b, d);
  const cdA = orientation(c, d, a);
  const cdB = orientation(c, d, b);
  return abC * abD < 0 && cdA * cdB < 0 ||
    (abC === 0 && pointOnSegment(c, a, b)) ||
    (abD === 0 && pointOnSegment(d, a, b)) ||
    (cdA === 0 && pointOnSegment(a, c, d)) ||
    (cdB === 0 && pointOnSegment(b, c, d));
}

function orientation(a: Point, b: Point, c: Point): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function pointOnSegment(point: Point, a: Point, b: Point): boolean {
  return (
    point.x >= Math.min(a.x, b.x) &&
    point.x <= Math.max(a.x, b.x) &&
    point.y >= Math.min(a.y, b.y) &&
    point.y <= Math.max(a.y, b.y)
  );
}

function pointSegmentDistanceSquared(point: Point, a: Point, b: Point): number {
  const abX = b.x - a.x;
  const abY = b.y - a.y;
  const lengthSquared = abX * abX + abY * abY;
  if (lengthSquared === 0) return distanceSquared(point, a);
  const t = clamp(
    ((point.x - a.x) * abX + (point.y - a.y) * abY) / lengthSquared,
    0,
    1
  );
  return distanceSquared(point, { x: a.x + abX * t, y: a.y + abY * t });
}

function distanceSquared(a: Point, b: Point): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function isRect(shape: WorldShape): shape is Rect {
  return !('type' in shape);
}

function isCircle(shape: WorldShape): shape is Extract<WorldShape, { type: 'circle' }> {
  return 'type' in shape && shape.type === 'circle';
}

function isCapsule(shape: WorldShape): shape is Extract<WorldShape, { type: 'capsule' }> {
  return 'type' in shape && shape.type === 'capsule';
}

function isPolygon(shape: WorldShape): shape is Extract<WorldShape, { type: 'polygon' }> {
  return 'type' in shape && shape.type === 'polygon';
}
