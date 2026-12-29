// Responsabilidad: dibujar una pila ordenada de capas (algoritmo del pintor).
// Cada capa es una función que recibe ctx; se ejecutan en orden, así la última
// queda encima de las anteriores.

export type DrawLayer = (ctx: CanvasRenderingContext2D) => void;

export function drawLayers(ctx: CanvasRenderingContext2D, layers: DrawLayer[]): void {
  for (const layer of layers) {
    layer(ctx);
  }
}
