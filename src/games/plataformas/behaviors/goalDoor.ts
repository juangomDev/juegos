// GoalDoor: regla de meta del juego ("dentro + apoyado + saltar -> ganar").
// - priority = -10: corre antes que behaviors de prioridad 0 en la entidad.
// - Además levelBuilder coloca la meta antes que el jugador en instances, así
//   su onUpdate se evalúa antes de PlatformerController del jugador.
// - Al activarse pone ctx.world.paused = true para abortar el salto físico en
//   ese mismo tick y emite 'goal:entered' para que GameScene abra WinScene.
// - Dibuja el texto de ayuda ("Salta ↑") en coordenadas de mundo sobre la meta.

import {
  Behavior,
  Body2D,
  aabb,
  type BehaviorContext,
  type BehaviorSchemaField,
  type BehaviorSpec,
  type Entity,
} from '../../../engine/index.js';
import { FONT } from '../config.js';

export interface GoalDoorOptions {
  targetTag?: string;
  jumpAction?: string;
  hint?: string;
}

export class GoalDoor extends Behavior {
  readonly type = 'goalDoor';
  override priority = -10;
  targetTag: string;
  jumpAction: string;
  hint: string;
  private triggered = false;

  static schema: BehaviorSchemaField[] = [
    { key: 'targetTag', label: 'Tag que activa la meta', kind: 'string' },
    { key: 'jumpAction', label: 'Acción de salto', kind: 'string' },
    { key: 'hint', label: 'Texto de ayuda', kind: 'string' },
  ];

  constructor(options: GoalDoorOptions = {}) {
    super();
    this.targetTag =
      typeof options.targetTag === 'string' && options.targetTag.length > 0
        ? options.targetTag
        : 'player';
    this.jumpAction =
      typeof options.jumpAction === 'string' && options.jumpAction.length > 0
        ? options.jumpAction
        : 'jump';
    this.hint = typeof options.hint === 'string' ? options.hint : 'Salta ↑';
  }

  onUpdate(entity: Entity, ctx: BehaviorContext): void {
    if (this.triggered || ctx.world.paused) return;

    const player = ctx.world.findByTag(this.targetTag)[0];
    if (!player || !aabb(entity, player)) return;

    const body = player.getBehavior(Body2D);
    if (body && !body.onGround) return; // exige estar apoyado (dentro + apoyado + saltar)

    if (!ctx.input.wasPressed(this.jumpAction)) return;

    this.triggered = true;
    ctx.world.paused = true; // aborta física y overlaps del tick actual
    ctx.events.emit('goal:entered', { goal: entity, player });
  }

  onDraw(entity: Entity, ctx: CanvasRenderingContext2D): void {
    if (!this.hint) return;
    ctx.save();
    ctx.font = FONT.hint;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#1a1a2e';
    ctx.fillText(this.hint, entity.x + entity.w / 2, entity.y - 10);
    ctx.restore();
  }

  toSpec(): BehaviorSpec {
    return {
      type: this.type,
      targetTag: this.targetTag,
      jumpAction: this.jumpAction,
      hint: this.hint,
    };
  }
}
