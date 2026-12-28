# TODO / Roadmap: Juego de Plataformas Web (aprender desde cero)

## Objetivo
Construir un **juego de plataformas simple tipo Mario** para la web, usando **HTML + Canvas + JavaScript puro (sin motor)**, para aprender desde cero cada pieza que conforma un juego: desde dibujar en pantalla hasta detectar y resolver colisiones.

**Regla de aprendizaje:** primero formas simples (rectángulos) y un mundo fijo en una sola pantalla. Nada de sprites, scroll ni motor hasta dominar los fundamentos.

---

## Fase 0 — Preparación del proyecto
- [x] **0.1 Crear la estructura de archivos**
  - Crear: `index.html`, `style.css`, `main.js`.
  - **Aprender:** cómo el navegador carga una página; cómo enlazar CSS/JS desde HTML; cómo abrir el juego con un servidor local simple (o abriendo el archivo) y usar la consola del navegador (F12) para ver errores.

- [x] **0.2 Montar el lienzo (canvas)**
  - Añadir un `<canvas>` con ancho/alto fijos (ej. 800x450) y un estilo básico.
  - **Aprender:** qué es el canvas y su sistema de coordenadas (origen arriba-izquierda, `x` crece a la derecha, `y` crece hacia abajo).

---

## Fase 1 — Dibujar en pantalla
- [x] **1.1 Obtener el contexto y dibujar formas**
  - En `main.js`, obtener `getContext('2d')` y dibujar rectángulos (cielo/fondo, suelo, un “jugador”).
  - **Aprender:** API 2D básica (`fillStyle`, `fillRect`, `clearRect`); diferencia entre dibujar una vez y redibujar.

- [x] **1.2 Representar objetos con datos**
  - Crear objetos JS para el jugador y las plataformas (`x, y, w, h, color`).
  - **Aprender:** separar *estado* (datos) de *dibujado* (render); recorrer una lista de plataformas para dibujarlas.

---

## Fase 2 — Bucle de juego (el corazón del juego)
- [x] **2.1 Crear el game loop**
  - Implementar un bucle con `requestAnimationFrame` que haga: **actualizar → dibujar → repetir**.
  - **Aprender:** qué es un bucle de juego; por qué se usa `requestAnimationFrame` (sincronía con la pantalla) en vez de `setInterval`.

- [x] **2.2 Limpiar y redibujar cada frame**
  - Limpiar el canvas al inicio de cada frame y volver a dibujar todo según el estado.
  - **Aprender:** la ilusión de movimiento = borrar + dibujar en nueva posición muchas veces por segundo (FPS).

- [x] **2.3 (Opcional recomendado) Tiempo delta**
  - Medir el tiempo entre frames (`deltaTime`) y usarlo en el movimiento.
  - **Aprender:** movimiento independiente de la velocidad de frames (consistencia entre equipos).

---

## Fase 3 — Entrada del jugador (teclado)
- [x] **3.1 Capturar teclas**
  - Escuchar `keydown`/`keyup` y guardar el estado de las teclas (izquierda, derecha, salto).
  - **Aprender:** eventos del teclado; por qué guardar “está presionada” en vez de mover solo dentro del evento (movimiento fluido).

- [x] **3.2 Mover al jugador en horizontal**
  - Cambiar `x` según las teclas (usar una velocidad).
  - **Aprender:** posición vs. velocidad; actualizar estado en `update()` y dibujar en `draw()`.

---

## Fase 4 — Física básica (gravedad y salto)
- [x] **4.1 Aplicar gravedad**
  - Dar al jugador `velX/velY`; en cada frame aplicar gravedad (`velY += gravedad`) y luego `y += velY`.
  - **Aprender:** velocidad vertical, aceleración constante (gravedad) e integración simple por frame.

- [x] **4.2 Saltar**
  - Al pulsar salto, asignar una velocidad vertical negativa (impulso hacia arriba) solo si el jugador está en el suelo.
  - **Aprender:** ejes y signo (arriba es `y` menor); condición “en el suelo” (`onGround`) para evitar saltos infinitos.

- [x] **4.3 Ajustar la “sensación” (game feel)**
  - Probar valores de gravedad, fuerza de salto y velocidad.
  - **Aprender:** cómo los números cambian la sensación del control; iteración rápida.

---

## Fase 5 — Mundo y colisiones (núcleo del plataformas)
- [x] **5.1 Definir el mundo de plataformas**
  - Crear una lista de plataformas (suelo + 2-3 plataformas en el aire) como rectángulos.
  - **Aprender:** modelar el nivel como datos; colisionar contra un conjunto de objetos.

- [x] **5.2 Detectar colisión AABB (rectángulo contra rectángulo)**
  - Escribir una función `colisiona(a, b)` que devuelva `true/false` si dos rectángulos se solapan.
  - **Aprender:** AABB (Axis-Aligned Bounding Box); la condición de solapamiento en X e Y.

- [x] **5.3 Resolver colisiones (separar ejes)**
  - Mover en X, resolver colisiones en X; mover en Y, resolver colisiones en Y. Al caer sobre una plataforma: colocar al jugador encima y poner `velY = 0` y `onGround = true`.
  - **Aprender:** detectar no basta, hay que *resolver* (sacar al jugador del sólido); por qué separar ejes evita atravesar paredes/suelo; diferenciar chocar por arriba/lados/abajo.

- [x] **5.4 Límites de la pantalla**
  - Evitar que el jugador salga por los lados (y opcionalmente por arriba).
  - **Aprender:** colisión contra bordes del mundo; “clamp” de posición.

---

## Fase 6 — Reglas básicas del juego
- [x] **6.1 Reiniciar al caer**
  - Si el jugador cae por debajo de la pantalla, reiniciar su posición/velocidades.
  - **Aprender:** estado inicial vs. estado en juego; función de `reset()`.

- [x] **6.2 Meta simple (opcional)**
  - Añadir una “bandera” o “moneda” (un rectángulo). Al tocarla, mostrar “¡Ganaste!” y opción de reiniciar.
  - **Aprender:** condición de victoria; estados del juego (jugando / ganado).

---

## Fase 7 — Pulido y siguientes pasos (después de dominar lo básico)
- [ ] **7.1 Depurar visualmente**
  - Dibujar cajas/valores (velocidad, onGround) para entender qué pasa.
  - **Aprender:** depuración de lógica de juego.
- [ ] **7.2 Mejoras de aprendizaje (por orden sugerido)**
  - [ ] Cámara/scroll simple (mundo más grande que la pantalla).
  - [ ] Sprites y animaciones (reemplazar rectángulos por imágenes).
  - [ ] Tiles/mapa (nivel dibujado desde una grilla).
  - [ ] Enemigos y peligros (patrulla, daño, reinicio).
  - [ ] Sonido y HUD (puntos, vidas).
  - **Aprender:** cada mejora introduce un sistema nuevo sobre los fundamentos ya dominados.

---

## Refactor de arquitectura (hecho tras la Fase 6)
- [x] Jerarquía OOP: `GameObject` (padre) → `Platform`, `Ground`, `Goal`, `Player`
- [x] Reutilización: `cloneAt(x, y)` para replicar una plataforma con `w/h/color` definidos una sola vez
- [x] Capas de dibujo ordenadas (`render/layers.js`, `scenes/scene.js`)
- [x] Pila de escenas (`core/sceneManager.js`): `MenuScene`, `GameScene`, `PauseScene`, `WinScene`
- [x] Bucle genérico (`core/loop.js`) y física/colisiones separados como funciones
- [x] Mundo lógico fijo 800×450 + canvas auto-dimensionado 16:9 con HiDPI (`render/canvas.js`)
- [x] Config por responsabilidades (`PHYSICS`/`PLAYER`/`TEMPLATES` en tiles) + `dt` en unidades/segundo
- [x] Config exporta cada pieza por separado y agrupada en `CONFIG`; física, colisiones y entidades reciben solo valores concretos; `world/entityFactory.js` traduce tiles → píxeles
- [x] `main.js` como punto de entrada autocontenido (`bootstrap()`): renderer dueño del resize, loop sin config y escenas importando solo las piezas que usan

## Conceptos clave que dominarás al terminar
- [ ] Sistema de coordenadas y dibujo en canvas
- [ ] Bucle de juego (`update` / `draw`) y tiempo
- [ ] Estado del juego y objetos
- [ ] Entrada por teclado
- [ ] Velocidad, gravedad y salto
- [ ] Colisión AABB (detección) y resolución por ejes
- [ ] Condiciones de ganar/perder y reinicio

## Definición de “terminado” (MVP de aprendizaje)
- [ ] Se abre en el navegador
- [ ] Un cuadrado se mueve izquierda/derecha y salta con gravedad
- [ ] Hay suelo y plataformas y el jugador puede pararse sobre ellas (colisiones correctas)
- [ ] Al caer fuera de la pantalla, el juego se reinicia
- [ ] El código está en `index.html`, `style.css`, `main.js` y entiendes qué hace cada parte
