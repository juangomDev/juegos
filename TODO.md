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
- [x] **6.1 Perder una vida al caer**
  - Si el jugador cae, pierde una vida y reaparece; al quedarse sin vidas, aparece la pantalla de fin.
  - **Aprender:** vidas, estado de juego y reinicio del jugador.

- [x] **6.2 Meta simple (opcional)**
  - Añadir una meta rectangular. Al estar dentro y saltar, mostrar “¡Ganaste!” y opción de reiniciar.
  - **Aprender:** condición de victoria; estados del juego (jugando / ganado).

- [x] **6.3 Monedas y contador**
  - Recoger monedas una sola vez y mostrar las monedas obtenidas respecto al total del nivel.
  - **Aprender:** coleccionables, detección de colisiones y HUD.

- [x] **6.4 Vidas**
  - Comenzar con tres vidas; conservar las monedas al perder una y reiniciar todo al comenzar otra partida.
  - **Aprender:** estado de partida, reaparición y condición de fin.

---

## Fase 7 — Selección y progresión de niveles
- [x] Separar la definición de los mapas de la lógica que los construye.
- [x] Crear dos niveles y una pantalla de selección con niveles bloqueados/desbloqueados.
- [x] Desbloquear el siguiente nivel al ganar y permitir volver al selector desde las pantallas de pausa, victoria y fin.
- [x] Guardar el progreso desbloqueado entre sesiones.

---

## Fase 8 — Pulido y siguientes pasos (después de dominar lo básico)
- [ ] **7.1 Depurar visualmente**
  - Dibujar cajas/valores (velocidad, onGround) para entender qué pasa.
  - **Aprender:** depuración de lógica de juego.
- [ ] **7.2 Mejoras de aprendizaje (por orden sugerido)**
  - [x] Cámara/scroll simple (mundo más grande que la pantalla) — `Camera2D` del motor + ejemplo `example-zero-g.html` (mundo 2400×1600 con viewport 1600×672).
  - [ ] Sprites y animaciones (reemplazar rectángulos por imágenes).
  - [ ] Tiles/mapa (nivel dibujado desde una grilla).
  - [ ] Enemigos y peligros (patrulla, daño, reinicio) — el behavior `patrol` ya existe en el motor y se usa en obstáculos de `zero-g`; falta aplicar daño al jugador en plataformas.
  - [ ] Sonido.
  - **Aprender:** cada mejora introduce un sistema nuevo sobre los fundamentos ya dominados.

---

## Refactor de arquitectura (hecho tras la Fase 7)
- [x] Jerarquía OOP: `GameObject` (padre) → `Platform`, `Ground`, `Goal`, `Player`, `Coin`
- [x] Reutilización: `cloneAt(x, y)` para replicar una plataforma con `w/h/color` definidos una sola vez
- [x] Capas de dibujo ordenadas (`render/layers.js`, `scenes/scene.js`)
- [x] Pila de escenas (`core/sceneManager.js`): `MenuScene`, `LevelSelectScene`, `GameScene`, `PauseScene`, `WinScene`, `GameOverScene`
- [x] Bucle genérico (`core/loop.js`) y física/colisiones separados como funciones
- [x] Mundo lógico fijo 800×450 + canvas auto-dimensionado 16:9 con HiDPI (`render/canvas.js`)
- [x] Config por responsabilidades (`PHYSICS`/`PLAYER`/`TEMPLATES` en tiles) + `dt` en unidades/segundo
- [x] Config exporta cada pieza por separado y agrupada en `CONFIG`; física, colisiones y entidades reciben solo valores concretos; `world/entityFactory.js` traduce tiles → píxeles
- [x] `main.js` como punto de entrada autocontenido (`bootstrap()`): renderer dueño del resize, loop sin config y escenas importando solo las piezas que usan

> Nota: esta jerarquía OOP intermedia (`GameObject`, `cloneAt`, `world/entityFactory.js`) se sustituyó después por el motor reutilizable `src/engine/` basado en **Entidades + Behaviors + Prefabs** y niveles `LevelData` en JSON (ver sección «Motor 2D reutilizable» más abajo).

## Conceptos clave que dominarás al terminar
- [x] Sistema de coordenadas y dibujo en canvas
- [x] Bucle de juego (`update` / `draw`) y tiempo
- [x] Estado del juego y objetos
- [x] Coleccionables, contador y HUD
- [x] Vidas, reaparición y fin de partida
- [x] Entrada por teclado
- [x] Velocidad, gravedad y salto
- [x] Colisión AABB (detección) y resolución por ejes
- [x] Condiciones de ganar/perder y reinicio

## Definición de “terminado” (MVP de aprendizaje)
- [x] Se abre en el navegador
- [x] Un cuadrado se mueve izquierda/derecha y salta con gravedad
- [x] Hay suelo y plataformas y el jugador puede pararse sobre ellas (colisiones correctas)
- [x] Al caer fuera de la pantalla, se pierde una vida; al agotarlas, se muestra fin de partida
- [x] Se recogen monedas y se actualiza el contador
- [x] El código está organizado en módulos TypeScript en `src/` (compilados a `dist/` y cargados como ES modules desde `index.html` y `style.css`) y entiendes qué hace cada parte

---

## Motor 2D reutilizable (`src/engine/`) — hecho (Fases A–E)
- [x] Toolchain TypeScript **sin bundler** (`tsc` con `NodeNext`, `strict: true`, `declaration: true`, salida a `dist/`). `npm run build` limpia `dist/` antes de compilar; `npm run dev` compila en watch y sirve en `http://localhost:3000`.
- [x] Separación estricta: `src/engine/` no importa nada del juego; el juego vive en `src/games/plataformas/` y otro juego de ejemplo independiente en `src/examples/zero-g/`.
- [x] `Input` por acciones en **solo lectura** (`isDown`, `wasPressed`), con `endFrame()` llamado automáticamente por `Engine.step(dt)` y simulación de teclas en tests con `keyDown`/`keyUp`.
- [x] `Engine` ejecutable en navegador (`start()`/`stop()`) y **headless** en Node (`step(dt)` con canvas mock para tests).
- [x] Escenas con pila (`SceneManager`, overlays bloqueantes como Pausa/Victoria/Game Over) y capas explícitas:
  - `addLayer(fn)`: fondo a pantalla completa.
  - `addWorldLayer(fn)`: dibujado con la transformación de `Camera2D` (`translate(-cam.x, -cam.y)`).
  - `addScreenLayer(fn)`: HUD/interfaz fija a pantalla y dibujada **encima** del mundo.
- [x] Modelo **Entidades + Behaviors + Prefabs**:
  - `Entity`, `Behavior` (`onAttach`, `onUpdate`, `onDraw`, `onOverlap`, `priority`, `schema`, `toSpec()`), `BehaviorRegistry` y `PrefabRegistry`.
  - `World` con gravedad configurable por nivel (incluido `gravity: 0`), `bounds` del mundo, `cameraBounds`, colas diferidas de `spawn`/`destroy`, flag `paused` y bus de eventos propio (`world.events`).
  - `LevelData` **100% serializable a JSON** (`JSON.stringify`/`parse` sin pérdidas): listo para que un editor visual guarde y cargue niveles.
- [x] `Camera2D` con `follow(target)` y límites (`bounds`), probada en mundo mayor que la ventana (`example-zero-g.html`).
- [x] Colisiones AABB por **capas y triggers** (`Collider`: `layer`, `collidesWith`, `solid`) separando resolución sólida por ejes (`resolveHorizontal`/`resolveVertical`/`clampToBounds`) de solapamientos `onOverlap`.
- [x] Behaviors estándar incluidos en el motor: `shape`, `body`, `collider`, `platformer`, `patrol`.
- [x] El juego de plataformas reescrito como consumidor puro del motor (prefabs + `levelBuilder` + behaviors propios `Collectible` y `GoalDoor`, persistencia `localStorage` del progreso desbloqueado, `"¡Juego completado!"`, hitbox de moneda `0.6` celdas y ayuda `"Salta ↑"`).
- [x] Ejemplo `zero-g` (`src/examples/zero-g/main.ts` + `example-zero-g.html`) importando **únicamente** de `engine/index.js`, definiendo behaviors propios (`topDown`, `pickup`), `gravity: 0`, cámara con seguimiento y HUD de puntos en `addScreenLayer`.
- [x] 33 tests automáticos en `tests/` con `node:test` (`npm test`), verificación visual real en navegador de `index.html` y `example-zero-g.html` sin errores de consola.

## Roadmap pendiente del motor (camino hacia el IDE visual)
- [ ] **Sprites y animaciones**: behavior `SpriteRenderer` / `Animator` (datos `image`, `frames`, `fps` en `toSpec()`) manteniendo `ShapeRenderer` para prototipos.
- [ ] **Tilemap / rejilla**: formato `TilemapData` JSON y behavior `TileRenderer` + colisiones por tiles para construir niveles grandes rápidamente.
- [ ] **Serialización de Prefabs y niveles a archivos JSON**: exportar/importar `LevelData` (guardar en disco desde el editor, cargar con `fetch`) y registro de prefabs definidos en JSON.
- [ ] **Inspector visual automático**: UI que lea `Behavior.schema` (`number`, `boolean`, `string`, `color`, `min`, `max`, `step`) y escriba sobre instancias vivas, guardando cambios con `toSpec()` / `behaviorOverrides`.
- [ ] **Editor de escena (drag & drop)**: paleta de prefabs del `PrefabRegistry`, clic para colocar instancias en un `World`, mover/redimensionar arrastrando con snap a `tileSize`, seleccionar y borrar; serializar `instances` de `LevelData`.
- [ ] **Modo Play / Pausa en caliente dentro del IDE**: alternar entre editar la escena y simular con `engine.step(dt)` sin perder el estado del editor al detener.
- [ ] **Debug overlay visual** (`7.1 Depurar visualmente`): dibujar cajas AABB de `Collider`, vectores de velocidad (`velX`, `velY`) y estado `onGround` opcionalmente activable (`?debug=1`).
- [ ] **Enemigos, daño y sonido** en la librería de behaviors reutilizables (daño al solaparse por capas, gestor de audio sin acoplar al motor base).
