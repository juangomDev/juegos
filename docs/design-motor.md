# Diseño: Motor 2D reutilizable (`engine/`) + Juego de ejemplo (`games/plataformas/`)

> Documento de diseño aprobado por el usuario. Sirve como referencia para la migración por fases (Fases 0, A, B, C, D y E).

## 1. Intención y por qué
Convertir el código actual en una **librería de motor de videojuegos 2D** escrita en **TypeScript** y compilada a **módulos ES nativos sin bundler**, de modo que:
1. Tu juego de plataformas actual deje de estar mezclado con el motor y pase a ser **un juego construido con la librería**, con todas sus mecánicas actuales intactas.
2. La arquitectura (**Entidades + Behaviors + Prefabs**, niveles serializables en JSON) deje preparado el camino para construir en el futuro **un IDE visual** encima del motor sin reescribirlo.

## 2. Objetivos, no-objetivos y anti-objetivos
**Objetivos de esta etapa**
- Librería 2D general: gravedad configurable por nivel (incluido `0` para juegos sin gravedad), cámara con scroll, colisiones sólidas y *triggers* por capas, prefabs y niveles cargados desde datos puros (JSON).
- Tu plataformas con **paridad total**: 2 niveles, plataformas y hueco de suelo, monedas, 3 vidas (conserva monedas al perder una vida; las reinicia al reiniciar partida), meta "dentro + saltar", menú, selector con niveles bloqueados/desbloqueados, pausa, victoria, game over y reinicio.
- Incluir en esta migración los pendientes ya acordados del juego: **progreso guardado en `localStorage`**, mensaje de cierre al ganar el último nivel, hitbox de moneda ajustado a su dibujo y texto en pantalla indicando que hay que saltar en la meta.
- **Prueba de fuego de reutilización**: un segundo mini-juego mínimo (de gravedad `0` y cámara con scroll) creado **usando solo la API pública de `engine/`**, accesible desde su propia página HTML (`example-zero-g.html`).

**Fuera del alcance de esta v1 (no-objetivos)**
- Nada de interfaz visual de IDE todavía (ni arrastrar objetos ni paneles HTML). Solo dejamos metadatos (`schema`) preparados.
- Nada de sprites/imágenes ni animaciones de sprites (se dibuja con formas, colores y texto, como ahora).
- Nada de sonido, física de cuerpos dinámicos apilados (cajas empujando cajas), ni bundler.
- No cambiar la calibración de salto/gravedad que ya se siente bien (`GRAVITY=2160`, `JUMP_VELOCITY=-720`, `SPEED=240`).

**Anti-objetivos (fracaso aunque el juego arranque)**
- Que cualquier archivo dentro de `src/engine/` importe algo de `src/games/` o de `config` del juego.
- Que el motor tenga quemados conceptos como `coins`, `lives`, `goal` o `gameOver`.
- Que los niveles o prefabs guarden instancias con métodos (`JSON.stringify` los rompería) en lugar de datos puros.
- Que escenas o behaviors muten el estado del teclado (`keyboard.jumpPressed = false`).
- Ningún *side-effect* de DOM (`window`, `document`) en el *top-level* de un módulo: solo dentro de constructores, `attach()` o `start()`, de modo que importar `dist/engine/index.js` en Node no reviente.

## 3. Restricciones técnicas
- **TypeScript con `tsc` puro (sin bundler)**. `package.json` con `"type": "module"`, `typescript` en `devDependencies` y scripts: `build`, `watch`, `typecheck` (`tsc --noEmit`), `dev` y `test`.
- `tsconfig.json`: `strict: true`, `target: ES2022`, `module: NodeNext`, `moduleResolution: NodeNext`, `lib: ["ES2022", "DOM"]`, `rootDir: src`, `outDir: dist`, `declaration: true`, `noEmitOnError: true`.
- Todos los imports relativos dentro de `.ts` terminan en **`.js`** (`import { Scene } from './scene.js'`).
- `index.html` carga `./dist/games/plataformas/main.js` y `example-zero-g.html` carga `./dist/examples/zero-g/main.js`. `dist/` y `node_modules/` en `.gitignore`.
- **Requiere servidor local** (`npx serve .` o `npm run dev`).
- **Un solo comando de desarrollo**: `scripts/dev.mjs` (Node nativo con `child_process.spawn`, llamando al binario JS de `tsc` y `serve` con `process.execPath` para evitar problemas de `.cmd` en Windows) lanza `tsc --watch` y `serve` juntos y apaga ambos con `Ctrl+C`.

## 4. Enfoques considerados y decisión
- **Lenguaje/build**: (A) TS + `tsc` sin bundler ✅, (B) TS + Vite (descartado por ahora; ideal para la futura UI del IDE), (C) JS + JSDoc (descartado por verbosidad).
- **Arquitectura**: (1) Clases y herencia pura (descartada), (2) ECS puro (descartado), (3) **Entidades + Behaviors + Prefabs** ✅.
- **Alcance v1**: **Motor 2D general reutilizable** ✅ (gravedad por nivel, cámara, capas/triggers; sin sprites aún).

## 5. Estructura de carpetas final

```text
src/
  engine/
    index.ts                    # API pública (único punto que importa un juego)
    core/
      engine.ts                 # Engine (fachada + start/stop/step)
      loop.ts                   # requestAnimationFrame + dt capado a 0.05s
      sceneManager.ts           # pila de escenas (snapshot update, blocking)
      events.ts                 # EventBus (on, off, emit)
    input/
      input.ts                  # Input por acciones (isDown, wasPressed, endFrame)
    render/
      renderer.ts               # canvas, resize, HiDPI, escala lógica (sin h1/.hint)
      camera.ts                 # Camera2D (x, y, follow, bounds)
      layers.ts                 # drawLayers
    physics/
      gravity.ts                # applyGravity, jump (funciones puras)
    collisions/
      aabb.ts                   # aabb(a, b)
      resolve.ts                # resolveHorizontal/Vertical genéricos + clampToBounds
    scene/
      scene.ts                  # Scene base (capas screen/world + hooks)
      entity.ts                 # Entity (id, x, y, w, h, tags, behaviors, zIndex...)
      behavior.ts               # Behavior, BehaviorContext, BehaviorSchemaField
      behaviorRegistry.ts       # registro type -> factory
      prefabRegistry.ts         # registro nombre -> PrefabDef
      world.ts                  # World (entidades, física, triggers, niveles)
      levelTypes.ts             # LevelData, InstanceSpec, PrefabDef, BehaviorSpec
    behaviors/
      shapeRenderer.ts          # type 'shape' (rect | circle, color, stroke, etc.)
      body2D.ts                 # type 'body' (velX, velY, gravityScale, onGround, jump)
      collider.ts               # type 'collider' (layer, collidesWith, solid)
      platformerController.ts   # type 'platformer' (speed, jumpVelocity, acciones)
      patrol.ts                 # type 'patrol' (speed, range)
  games/
    plataformas/
      main.ts
      config.ts                 # TILE, COLS, ROWS, WIDTH, HEIGHT, PHYSICS, PLAYER, GAME, FONT (del usuario), TEMPLATES, INPUT_BINDINGS
      prefabs.ts                # player, ground, platform, coin, goal
      gameState.ts              # vidas, monedas, mode, loseLife
      storage.ts                # localStorage (loadProgress, saveProgress)
      levelBuilder.ts           # de formato compacto {col,rowOffset} a LevelData
      levelData.ts              # LEVELS (Pradera, Cumbres)
      behaviors/
        collectible.ts          # type 'collectible'
        goalDoor.ts             # type 'goalDoor' (priority -10)
      scenes/
        menuScene.ts, levelSelectScene.ts, gameScene.ts,
        pauseScene.ts, winScene.ts, gameOverScene.ts
  examples/
    zero-g/
      main.ts                   # mini-juego sin gravedad + cámara usando solo engine/index.ts
tests/                          # .mjs con node:test sobre dist/ compilado
scripts/
  dev.mjs
```

## 6. Diseño detallado de los módulos del motor

### 6.1 `Engine` y `Loop`
- `new Engine(options)` crea `renderer`, `input`, `scenes`, `events`, `behaviors` y `prefabs`.
  - Opciones: `{ canvasId?: string, canvas?: HTMLCanvasElement, width: number, height: number, gravity?: number }`. Aceptar `canvas` inyectado permite tests en Node sin `document`.
  - `width`/`height` son el tamaño lógico del viewport: `engine.viewportWidth`, `engine.viewportHeight`.
  - Registra por defecto los behaviors estándar del motor en `engine.behaviors`.
- **Separación reloj / simulación**:
  - `engine.step(dt)`: `scenes.update(dt)` → `input.endFrame()` → dibujar (`beginFrame` + `scenes.draw(ctx)`).
  - `engine.start()`: arranca `Loop` con `requestAnimationFrame` (dt en segundos capado a `0.05`; primer frame `dt = 0`).
  - `engine.stop()`: cancela `requestAnimationFrame`.

### 6.2 `Input`
- `input.bind({ left: ['ArrowLeft', 'KeyA'], ... })` (y `input.attach(target?)` / `input.detach()` para listeners; sin side-effects al importar el módulo).
- API de **solo lectura**:
  - `isDown(action)`: true si cualquiera de sus teclas está pulsada.
  - `wasPressed(action)`: true si está pulsada ahora y no lo estaba al final del frame anterior (snapshot `prevDown` actualizado en `endFrame()`). Dos teclas de la misma acción no duplican el flanco; `event.repeat` se ignora para flancos nuevos al mantenerse `isDown` ya en true.
- `input.endFrame()`: se llama **solo** desde `Engine.step`.
- `window.blur` limpia las teclas pulsadas. `preventDefault()` solo en códigos registrados.

### 6.3 `Scene` y `SceneManager`
- `Scene`:
  - `blocking: boolean` (default `false`).
  - `engine: Engine` (inyectado por `SceneManager` antes de `onEnter`).
  - Hooks: `onEnter()`, `onExit()`, `onPause()`, `onResume()`, `update(dt)` y `draw(ctx)`.
  - Capas explícitas: `addScreenLayer(fn)` (fijas a la vista) y `addWorldLayer(fn)` (dibujadas con `ctx.translate(-camera.x, -camera.y)` de la cámara activa de la escena/world).
  - `Scene.camera: Camera2D` propia o tomada de `world.camera` cuando la escena tiene world (`scene.getCamera()` devuelve `this.camera ?? this.world?.camera`).
- `SceneManager`:
  - `push`, `pop`, `replace`, `current`.
  - Actualización: si `top.blocking`, solo `top.update(dt)`; si no, recorre **copia** de la pila deteniéndose si cambia la referencia en `this.stack[i]` (preserva el fix de que una escena apilada no recibe `update` el mismo frame).
  - Dibujado: siempre se dibujan todas en orden de pila.
  - Ciclo de vida: al `push` de escena bloqueante llama `onPause` a la anterior (si no es bloqueante); al `pop` llama `onExit` a la saliente y `onResume` a la nueva cima; en `replace` llama `onExit` a las anteriores y `onEnter` a la nueva.

### 6.4 `Renderer` y `Camera2D`
- `Renderer`:
  - Sin `querySelector('h1')` ni `.hint`. Espacio disponible calculado desde `canvas.parentElement` / `window.innerHeight` menos el offset superior del canvas y un margen configurable (`margin = 24`).
  - Mantiene proporción `(width/height)` del viewport lógico, usa `devicePixelRatio`, redondea estilo CSS en px enteros y `canvas.width/height` en píxeles reales. Además aplica `margin` CSS de borde si aplica.
- `Camera2D`:
  - `x = 0`, `y = 0`, `viewportWidth`, `viewportHeight`, `bounds?: { minX, minY, maxX, maxY }` (el rectángulo del mundo visible: `maxX`/`maxY` son borde derecho/inferior del mundo, no tamaño).
  - `follow(target, offsetX = 0, offsetY = 0)`: guarda objetivo y offsets; `update()` centra en el objetivo y aplica `clamp` a `bounds` (`minX <= x <= maxX - viewportWidth`, si el mundo es menor que el viewport se fija en `minX`).
  - Por defecto (sin follow ni bounds) la cámara queda en `(0,0)`: render idéntico al mundo fijo actual.

### 6.5 `Entity`, `Behavior` y registros

- `Behavior` (clase abstracta o interfaz base):
  - `type: string`, `priority = 0` (menor prioridad numérica se ejecuta antes en `onUpdate`).
  - Hooks opcionales: `onAttach(entity, world)`, `onUpdate(entity, ctx)`, `onDraw(entity, ctx)`, `onOverlap(entity, other, ctx)`.
  - `toSpec()`: devuelve `{ type, ...opciones }` puro para JSON.
  - `static schema?: BehaviorSchemaField[]` (`{ key, label, kind: 'number'|'boolean'|'string'|'color', min?, max?, step? }`) como metadatos para el futuro inspector del IDE.
- `BehaviorContext`: `{ dt: number, world: World, input: Input, events: EventBus }`.
- `Entity`:
  - `id` (autoincremental global), `x`, `y`, `w`, `h`, `zIndex = 0`, `active = true`, `color?`, `tags: Set<string>`, `behaviors: Behavior[]`, `spawnX`, `spawnY`, `world?: World`.
  - `addBehavior(b)`: lo añade, llama `b.onAttach?.(this, world)` y reordena `behaviors` de forma estable por `priority` (orden de inserción en caso de empate). Para que un prefab pueda ordenar behaviors de igual prioridad simplemente se listan en el orden deseado.
  - `getBehavior<T>(cls: abstract new (...args: any[]) => T): T | undefined` por `instanceof` y `getBehaviorByType(type: string): Behavior | undefined` por `b.type`.
  - `hasTag(tag)`, `addTag(tag)`.

- **Regla de unicidad**: un prefab no repite `type` de behavior, para poder sobrescribir opciones por `behaviorOverrides[type]` y mostrar un inspector sin ambigüedad.
- `BehaviorSpec = { type: string } & Record<string, unknown>` (100% serializable a JSON).
- `PrefabDef`: `{ w?, h?, wTiles?, hTiles?, color?, zIndex?, tags?, behaviors: BehaviorSpec[] }`.

### 6.6 `World`
- Opciones de construcción: `new World(engine, { gravity = engine.gravity, tileSize?, bounds? })`. También acepta `gameContext` opcional (bolsa de datos del juego, ej. estado, para no pasar referencias circulares sucias) — mejor: el juego se comunica con sus behaviors mediante `world.events` (EventBus del `engine.events`, compartido y también expuesto como `world.events`). Decisión: `world.events` apunta a `engine.events` para que cualquier escena pueda suscribirse (`world.events.on('coin:collected', ...)`). En `GameScene` nos aseguramos de limpiar suscripciones en `onExit()` o usar handlers vinculados a la escena. **Más limpio para evitar fugas entre niveles**: cada `World` tiene su propio `events = new EventBus()` local del nivel (así al destruir el world desaparecen sus listeners sin fugas), y las escenas también usan `this.world.events`. Decisión tomada: **`World` posee un `EventBus` propio por instancia** (`world.events`), pasado a los behaviors en `BehaviorContext.events`. El `engine.events` global queda disponible para eventos globales si hicieran falta.
- `world.spawn(prefabName, instanceOverrides?)`:
  - Busca `PrefabDef` en `engine.prefabs`.
  - Resuelve `w`/`h`: override `w` > `wTiles * tileSize` > prefab `w` > prefab `wTiles * tileSize`.
  - Posición: override `x/y` si vienen; si vienen `col/row`, `x = col * tileSize`, `y = row * tileSize`. `spawnX = x`, `spawnY = y`.
  - Construye behaviors desde `prefab.behaviors`, aplicando `behaviorOverrides[type]` con spread `{ ...options, ...overrideOptions }` sobre cada spec.
  - Encola en `pendingAdd` si el world está en medio de `update`; si no, la añade directamente.
- `world.loadLevel(levelData)`:
  - `clear()`, aplica `gravity` (si viene en levelData; si no conserva la default del world), `tileSize` y `bounds`/`cameraBounds` y hace `spawn` de todas las `instances` (inmediato, fuera de update).
- `LevelData`:
  ```ts
  interface InstanceSpec {
    prefab: string;
    x?: number; y?: number;
    col?: number; row?: number;
    w?: number; h?: number;
    wTiles?: number; hTiles?: number;
    color?: string; zIndex?: number;
    behaviorOverrides?: Record<string, Record<string, unknown>>;
  }
  interface LevelData {
    gravity?: number;
    tileSize?: number;
    bounds?: WorldBounds;
    cameraBounds?: { minX: number; minY: number; maxX: number; maxY: number };
    instances: InstanceSpec[];
  }
  ```
- **Orden de `world.update(dt)`**:
  1. `pendingAdd` de antes del frame se incorporan. Marcar `isUpdating = true`.
  2. **Fase `onUpdate`** de behaviors (por entidad activa, en orden de `behaviors` ya ordenados por `priority`).
  3. **Fase de física sólida**:
     - Para cada entidad con `Body2D` activa:
       - Aplicar gravedad: `body.velY += gravity * body.gravityScale * dt`, salvo que `body.consumeJumpFlag()` sea true (si acaba de saltar este frame, `velY` ya fue fijado por `jumpVelocity`, igual que en el `GameScene` original donde `jump` iba tras `applyGravity` — esto preserva exactamente la altura de salto original).
       - Aplicar `maxFallSpeed` si está definido.
       - Integrar `x += velX * dt` y resolver horizontal contra sólidos de `collidesWith` (sólidos = entidades activas con `Collider` `solid: true` cuyo `layer` esté en el `collidesWith` del cuerpo que se mueve).
       - `onGround = false`, integrar `y += velY * dt` y resolver vertical (devuelve flags `{ onGround, hitCeiling }`).
       - Aplicar `world.bounds` (clamp en `minX`/`maxX`/`minY`/`maxY` definidos, poniendo a 0 la velocidad correspondiente al chocar).
  4. **Fase de solapamientos (`onOverlap`)**:
     - Pares únicos `i < j` de entidades activas con `Collider`. Cumple capa si `a.collidesWith.includes(b.layer) || b.collidesWith.includes(a.layer)` y `aabb(a, b)` es true.
     - Llamar `onOverlap` a los behaviors de ambos con `(entity, otherEntity, ctx)`.
  5. **Fase de limpieza**: procesar `pendingRemove` (`entity.active = false` y sacar de `entities`), incorporar `pendingAdd`, actualizar `camera.update()`, `isUpdating = false`.
- `world.draw(ctx)`: ordena copia de entidades activas por `zIndex` (y `id` como desempate estable) y llama `onDraw` de sus behaviors (que sean visuales). Las entidades destruidas (`active === false`) no se dibujan en cuanto se marcan.

### 6.7 Funciones puras de física y colisiones
- `gravity.ts`: `applyGravity(body, gravity, dt)` y `jump(body, jumpVelocity)` sin cambios de firma (compatibles con `{ velY, onGround }`).
- `aabb.ts`: `aabb(a: Rect, b: Rect): boolean` sobre `{ x, y, w, h }`.
- `resolve.ts`:
  - `resolveHorizontal(body, solids: Rect[]): boolean` (corrige `body.x` según `body.velX` y pone `body.velX = 0`, devuelve si hubo choque).
  - `resolveVertical(body, solids: Rect[]): { onGround: boolean, hitCeiling: boolean }` (corrige `body.y` según `velY`, pone `velY = 0`, devuelve flags; `Body2D` actualiza su `onGround` con `onGround`).
  - `clampToBounds(body, bounds): void` (nueva función genérica sobre `minX/maxX/minY/maxY` opcionales).

## 7. `games/plataformas/`: paridad + extras acordados
- `config.ts`: `TILE`, `COLS`, `ROWS`, `WIDTH`, `HEIGHT`, `PHYSICS`, `PLAYER`, `GAME`, `FONT` **exactamente con los valores editados por el usuario** (`title: 'bold 60px system-ui, sans-serif'`, `body: '36px system-ui, sans-serif'`, `winTitle: 'bold 100px system-ui, sans-serif'`, `winBody: '30px system-ui, sans-serif'`, `hud: 'bold 28px system-ui, sans-serif'`) más `hint: 'bold 22px system-ui, sans-serif'` para el texto sobre la meta. `TEMPLATES` conserva colores y tamaños base. Añade `INPUT_BINDINGS` del juego.
- `levelBuilder.ts`: `buildLevelData(def, opts)` produce `LevelData`:
  - Hueco de 3 celdas en suelo (idéntico cálculo a `level.js` actual).
  - `groundLeft`/`groundRight` con `wTiles` correspondiente; plataformas desde `definition.platforms`.
  - Monedas de `COIN_TILES = 0.6` celdas de ancho/alto, centradas horizontalmente en la celda y apoyadas en la superficie de la fila inferior de su celda (`x = (col + (1 - COIN_TILES)/2) * TILE`, `y = (groundRow - rowOffset + 1) * TILE - coinSize`).
  - Meta en `col`, `row: groundRow - rowOffset`.
  - `gravity: PHYSICS.GRAVITY`, `tileSize: TILE`, `bounds: { minX: 0, maxX: COLS * TILE, minY: 0 }` (sin `maxY`), `cameraBounds: { minX: 0, minY: 0, maxX: COLS * TILE, maxY: ROWS * TILE }`.
- `prefabs.ts`:
  - `ground`: `shape` rect + `collider` `{ layer: 'ground', collidesWith: [], solid: true }`, `zIndex: 1`.
  - `platform`: igual que ground, `zIndex: 1`.
  - `player`: `shape` rect + `body` + `collider` `{ layer: 'player', collidesWith: ['ground'], solid: true }` + `platformer` `{ speed, jumpVelocity }`, tag `player`, `zIndex: 10`.
  - `coin`: `shape` circle con `strokeColor: '#fff3b0'`, `lineWidth: 3` (el radio interior se calcula para que el borde quepa dentro de la caja) + `collider` `{ layer: 'coin', collidesWith: ['player'], solid: false }` + `collectible`, tag `coin`, `zIndex: 5`.
  - `goal`: `shape` rect + `collider` `{ layer: 'goal', collidesWith: ['player'], solid: false }` + `goalDoor`, tag `goal`, `zIndex: 2`.
- **Orden `onUpdate` y `onOverlap` de `GoalDoor` vs `PlatformerController`**:
  - `GoalDoor` tiene `priority = -10` y usa un `Set` de ids de jugadores solapados del frame.
  - En `World.update`: al inicio del frame guardamos `overlappingLastFrame` o simplemente `GoalDoor` calcula `isPlayerInside` directamente con `aabb` en `onUpdate` (¡más simple y sin estado entre fases!). Como `GoalDoor` ya recibe `entity` y `ctx.world`, puede comprobar en `onUpdate`: `const player = ctx.world.findByTag('player')[0]` y `aabb(entity, player)` directamente. Así no depende para nada de la fase `onOverlap` para saber si está dentro. (`Collectible` sí usa `onOverlap` porque es puro trigger reactivo). Esto simplifica `GoalDoor` enormemente y lo hace 100% determinista.
  - Como `GoalDoor` corre con `priority = -10` antes que `PlatformerController` (`priority = 0` del jugador), al pulsar salto dentro de la meta gana y llama a `onWin` (o emite `'goal:entered'`), y `GameScene` apila `WinScene` bloqueante. Para que el jugador no ejecute salto en ese mismo frame antes de que termine el `world.update`, `GoalDoor` al activar la victoria puede llamar `ctx.world.paused = true` (un flag `world.paused` que aborta las fases restantes de `world.update` cuando una regla de juego termina el nivel de golpe). Añadimos `world.paused` (reseteado a `false` en `loadLevel`): si un behavior lo pone a `true` durante `onUpdate`, `world.update` termina inmediatamente sin ejecutar física ni overlaps en ese tick. ¡Limpio y fácil de entender!
- `gameState.ts`: `createInitialState`, `loseLife(state, respawnFn)` (conserva monedas cuando quedan vidas) y `resetGame(state, lives)` para el reinicio completo (junto con `world.loadLevel` desde la escena).
- Escenas con `this.engine.input.wasPressed(...)` e `isDown(...)`, sin mutar input. Textos y `FONT` conservados. `WinScene` muestra `"¡Juego completado!"` cuando `!hasNextLevel` (título o línea destacada) y mantiene opciones de repetir o volver a niveles.
- `storage.ts`: `loadProgress(storage = globalThis.localStorage)` con `try/catch` (acepta inyectar un storage en tests) y `saveProgress(data, storage?)`. Clave `'plataformas.progress.v1'`. Valida que `highestUnlockedLevel` sea un entero >= 0 y `< LEVELS.length` al usarlo.

## 8. Ejemplo `examples/zero-g/`
- `src/examples/zero-g/main.ts` importa SOLO de `../../engine/index.js` (`Engine`, `Scene`, `Behavior`...).
- Registra desde el ejemplo un behavior `'topDown'` (`speed`, acciones `up/down/left/right`) que mueve `Body2D.velX` y `Body2D.velY` sin gravedad, y un behavior `'pickup'` simple (puede usar `onOverlap` con `world.destroy`).
- Mundo de nivel `2400×1600` (mayor que viewport `1600×672`) con `gravity: 0`, plataformas/obstáculos sólidos para estrellarse/rodear, un jugador que sigue la cámara (`world.camera.follow(player)` con `cameraBounds` del nivel) y objetos coleccionables. HUD de puntos en `addScreenLayer`.
- Página `example-zero-g.html` en la raíz cargando `./dist/examples/zero-g/main.js`.

## 9. Verificación (`node:test` sobre `dist/`)
- Sin side-effects de DOM en top-level. `Engine` acepta `canvas` inyectado (mock mínimo con `getContext`, `style`, `width`, `height`, `getBoundingClientRect`) e `Input` permite simular teclas llamando a métodos públicos de prueba realistas (`handleKeyDown(code, repeat)` / `handleKeyUp(code)` usados internamente por los listeners reales del DOM — ¡así los tests prueban el MISMO código que el navegador!).
  - Decisión: `Input` expone `keyDown(code: string, repeat?: boolean)` y `keyUp(code: string)` como métodos públicos de su lógica, y los listeners del DOM simplemente llaman a `this.keyDown(e.code, e.repeat)` / `this.keyUp(e.code)`. Los tests llaman a `input.keyDown('Space')` directamente y prueban exactamente la lógica real de teclado sin necesitar DOM. También `releaseAll()` para blur.
- Suite de tests en `tests/`:
  1. `engine-input-scenes.test.mjs`: input (`wasPressed`, 2 teclas, repeat, endFrame automático), SceneManager (snapshot, blocking congela pero dibuja, hooks `onPause`/`onResume`), regresión muerte + `R` en mismo frame.
  2. `engine-world.test.mjs`: física pura vs `World` (altura de salto equivalente), round-trip JSON de `LevelData`, `world.destroy` de 2 monedas en el mismo frame (colas diferidas), triggers por capas, `world.bounds`, `world.paused`.
  3. `platformer-game.test.mjs`: flujo completo headless con `engine.step(1/60)` (menú → selector → bloqueo nivel 2 → nivel 1 → moneda → perder 1 vida conserva monedas → perder 3 vidas Game Over → reintentar → pausa/reanudar → ganar nivel 1 desbloquea y guarda en storage → nivel 2 → ganar último nivel muestra `¡Juego completado!`), alcanzabilidad de saltos en ambos niveles, persistencia `localStorage` con mock.
  4. `example-zero-g.test.mjs`: el mini-juego ejemplo arranca headless, gravedad 0, se mueve en 4 direcciones, cámara sigue y se limita a `cameraBounds`, recoge objetos.

## 10. Fases de ejecución
- **Fase 0**: commit de los 4 archivos corregidos pendientes + guardar este documento.
- **Fase A**: `package.json`, `tsconfig.json`, `.gitignore`, `scripts/dev.mjs`, `npm install`; renombrar `src/**/*.js` a `.ts` tipando con `strict: true`; `index.html` a `./dist/main.js`. Verificar build y smoke test del flujo completo contra `dist/`. Commit.
- **Fase B**: mover piezas genéricas a `src/engine/` y específicas a `src/games/plataformas/` manteniendo el modelo OOP; `Engine` fachada + `Input` por acciones sin mutación; escenas con `engine.viewportWidth/Height`. Tests básicos y smoke completo. Commit.
- **Fase C**: implementar en `engine/` `Entity`, `Behavior`, registros, `World`, `Camera2D`, capas `screen`/`world` y los 5 behaviors estándar. Tests unitarios del motor antes/conforme a TDD (rojo → verde). Commit.
- **Fase D**: migrar `games/plataformas` al nuevo modelo + extras (`localStorage`, `"¡Juego completado!"`, hitbox y posición de moneda, aviso `"Salta ↑"`). Tests completos del juego. Commit.
- **Fase E**: ejemplo `zero-g` + `example-zero-g.html`, prueba real en navegador de ambos (con herramientas de navegador), actualizar `TODO.md` (marcar conceptos ya dominados y roadmap del motor), commit final.
