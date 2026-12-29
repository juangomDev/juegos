# Motor 2D en TypeScript + Juego de Plataformas

Motor 2D reutilizable escrito en **TypeScript sin bundler** (compilado con `tsc` a ES modules nativos), basado en **Entidades + Behaviors + Prefabs** y niveles serializables a JSON.

Incluye dos consumidores independientes del motor:
1. **Plataformas** (`index.html`): juego tipo Mario con 2 niveles, monedas, vidas, meta, pausa, selector de niveles y progreso guardado en `localStorage`.
2. **Zero-G** (`example-zero-g.html`): ejemplo de reusabilidad sin plataformas ni gravedad (`gravity: 0`), movimiento en 4 direcciones, cámara con scroll en un mundo más grande que la pantalla y HUD fijo en pantalla.

El diseño aprobado del motor está en [`docs/design-motor.md`](docs/design-motor.md) y el roadmap en [`TODO.md`](TODO.md).

---

## Requisitos

- Node.js 18+ (desarrollado con Node 22).
- Navegador moderno con soporte de ES modules.

## Instalación y comandos

```bash
npm install
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Compila en modo watch (`tsc --watch`) y sirve el proyecto en `http://localhost:3000`. |
| `npm run build` | Borra `dist/` y compila TypeScript a `dist/` (con `.js` y `.d.ts`). |
| `npm run typecheck` | Comprueba tipos sin emitir archivos (`tsc --noEmit`). |
| `npm test` | Ejecuta `npm run build` y luego los tests de Node (`node --test` sobre `dist/`). |

### Ejecutar los juegos

1. Arranca el servidor local:
   ```bash
   npm run dev
   ```
2. Abre en el navegador (no uses `file://`, los ES modules lo bloquean):
   - Plataformas: <http://localhost:3000/>
   - Zero-G: <http://localhost:3000/example-zero-g.html>

> Los navegadores descargan `./dist/.../*.js`, así que si cambias código TypeScript, deja `npm run dev` abierto o ejecuta `npm run build` antes de recargar.

---

## Controles

### Plataformas (`index.html`)
| Acción | Teclas |
| --- | --- |
| Empezar / confirmar | `Enter` |
| Mover izquierda / derecha | `←` `→` o `A` `D` |
| Saltar | `Space`, `↑` o `W` |
| Entrar en la meta | Estar dentro del recuadro dorado y pulsar saltar (`Salta ↑`) |
| Pausa / reanudar | `Escape` o `P` |
| Reiniciar nivel | `R` |

### Zero-G (`example-zero-g.html`)
| Acción | Teclas |
| --- | --- |
| Mover en 4 direcciones | Flechas o `WASD` |
| Reiniciar sector | `R` |

---

## Estructura del proyecto

```text
src/
  engine/                  # Librería reutilizable. NO importa nada de games/ ni examples/.
    core/                  # Engine (fachada, start/stop, step(dt)), Loop, SceneManager, EventBus
    input/                 # Input por acciones (isDown, wasPressed) de solo lectura para consumers
    render/                # Renderer (HiDPI/escalado), Camera2D (follow + bounds), capas
    scene/                 # Scene, World, Entity, Behavior, BehaviorRegistry, PrefabRegistry, LevelData
    behaviors/             # ShapeRenderer, Body2D, Collider, PlatformerController, Patrol
    collisions/            # Detección AABB y resolución por ejes / límites
    physics/               # Integración de gravedad
    index.ts               # Punto de entrada público del motor
  games/
    plataformas/           # Juego 1: consume el motor mediante prefabs, behaviors propios y LevelData
      behaviors/           # Collectible, GoalDoor
      scenes/              # Menu, LevelSelect, Game, Pause, Win, GameOver
      levelBuilder.ts      # Convierte definiciones del juego a LevelData JSON
      levelData.ts         # Definición de niveles (Pradera, Cumbres)
      prefabs.ts           # Prefabs JSON del juego + registro de behaviors propios
      gameState.ts         # Vidas, monedas, reinicio y pérdida de vida
      storage.ts           # Persistencia del nivel desbloqueado en localStorage
      config.ts            # Constantes (física, tamaños, fuentes, INPUT_BINDINGS)
      main.ts              # Punto de entrada (auto-boot en navegador, inyectable en tests)
  examples/
    zero-g/                # Juego 2: importa SOLO de engine/index.js; define behaviors topDown y pickup
tests/                     # Tests con node:test ejecutados contra dist/ (headless, canvas mock)
scripts/
  build.mjs                # Build limpio (elimina dist/ antes de tsc)
  dev.mjs                  # Lanza tsc --watch y serve en paralelo (puerto 3000)
docs/design-motor.md       # Documento de diseño aprobado del motor
index.html                 # Página del juego de plataformas (carga ./dist/games/plataformas/main.js)
example-zero-g.html        # Página del ejemplo zero-g (carga ./dist/examples/zero-g/main.js)
style.css                  # Estilos compartidos de la página y el canvas
```

`dist/` y `node_modules/` están ignorados por git (se generan al compilar/instalar).

---

## Conceptos clave de la arquitectura

- **Separación estricta**: `src/engine/` es una librería genérica; no conoce monedas, vidas ni niveles. Los juegos aportan sus propios behaviors y prefabs.
- **Entidades + Behaviors + Prefabs**: una entidad es un contenedor de datos (`x`, `y`, `w`, `h`, tags) al que se le acoplan behaviors (`body`, `collider`, `platformer`, `shape`, `patrol`, etc.) con `schema` y `toSpec()` (preparado para un futuro editor visual).
- **Niveles como datos (`LevelData`)**: niveles, prefabs y configuraciones de behaviors son JSON puro (`JSON.parse(JSON.stringify(...))` sin pérdidas). `World.loadLevel` instancia el nivel a partir de un `PrefabRegistry` y un `BehaviorRegistry`.
- **Colisiones por capas**: `Collider` define `layer`, `collidesWith` y `solid`. Las capas sólidas se resuelven por ejes; los triggers (`solid: false`) disparan `onOverlap`.
- **Input de solo lectura**: los juegos consultan `input.isDown('jump')` y `input.wasPressed('jump')`. `Engine.step(dt)` llama automáticamente a `input.endFrame()` al terminar cada frame.
- **Headless y testeable**: `Engine` acepta un `canvas` inyectado y se simula frame a frame con `engine.step(1/60)` e `input.keyDown(code)` / `input.keyUp(code)` sin abrir navegador.
- **Escenas y capas de dibujo**: pila de escenas con overlays bloqueantes (pausa, victoria, game over). Orden de dibujo en `Scene`: `addLayer` (fondo fijo a pantalla) → `addWorldLayer` (donde se llama a `world.draw(ctx)`, con la cámara aplicada) → `addScreenLayer` (HUD fijo encima).
