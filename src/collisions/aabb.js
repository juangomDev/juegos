// Responsabilidad: detectar solapamiento entre dos rectángulos (AABB).
// AABB = Axis-Aligned Bounding Box (cajas alineadas a los ejes).

export function aabb(a, b) {
  // Dos rectángulos chocan si se solapan EN X *y* EN Y al mismo tiempo.
  // Usamos < y > (estrictos) para que "tocar el borde justo" NO cuente como choque:
  // así el jugador puede pararse encima del suelo sin quedar atrapado dentro de él.
  const overlapX = a.x < b.x + b.w && a.x + a.w > b.x;
  const overlapY = a.y < b.y + b.h && a.y + a.h > b.y;

  return overlapX && overlapY;
}
