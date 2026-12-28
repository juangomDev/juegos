// Responsabilidad: dibujar una pila ordenada de capas (algoritmo del pintor).
// Cada capa es una función que recibe ctx; se ejecutan en orden, así la última
// queda encima de las anteriores.

export function drawLayers(ctx, layers) {
  for (const layer of layers) {
    layer(ctx);
  }
}
