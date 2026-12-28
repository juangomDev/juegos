// Responsabilidad: plataforma flotante (rectángulo sólido).
// Hereda constructor (x, y, w, h, color), draw() y cloneAt() de GameObject.
// El tamaño/color vienen de la plantilla en config.js vía entityFactory.js.

import { GameObject } from './gameObject.js';

export class Platform extends GameObject {}
