// Responsabilidad: física básica (gravedad y salto).
// Estas funciones cambian VELOCIDADES; no dibujan ni leen teclado.
// No conocen CONFIG: reciben los números que necesitan, así sirven para
// cualquier cuerpo (jugador, enemigo, etc.) con su propia gravedad.
// Unidades: velocidad en u/s, gravedad en u/s², dt en segundos.

export interface VerticalBody {
  velY: number;
  onGround: boolean;
}

export function applyGravity(body: { velY: number }, gravity: number, dt: number): void {
  // La gravedad aumenta la velocidad vertical hacia abajo cada segundo.
  body.velY += gravity * dt;
}

export function jump(body: VerticalBody, jumpVelocity: number): void {
  // Solo se puede saltar si el cuerpo está apoyado (evita saltos en el aire).
  // Impulso negativo porque "arriba" es y menor en el canvas.
  if (!body.onGround) return;

  body.velY = jumpVelocity;
  body.onGround = false;
}
