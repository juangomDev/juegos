// Responsabilidad: entrada por ACCIONES (no por teclas sueltas).
// Los consumidores (escenas, behaviors) SOLO LEEN: isDown(action) y wasPressed(action).
// Nadie fuera de Input modifica flags: Engine llama a input.endFrame() una vez por frame.
// Sin side-effects al importar: los listeners del navegador solo se añaden en attach().

export type InputBindings = Record<string, readonly string[]>;

export class Input {
  private readonly codesByAction = new Map<string, string[]>();
  private readonly actionsByCode = new Map<string, Set<string>>();
  private readonly downCodes = new Set<string>();
  private readonly prevActionsDown = new Set<string>();
  private attachedTarget: Window | HTMLElement | null = null;

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.keyDown(event.code, event.repeat)) {
      event.preventDefault();
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (this.keyUp(event.code)) {
      event.preventDefault();
    }
  };

  private readonly onBlur = (): void => {
    this.releaseAll();
  };

  bind(map: InputBindings): void {
    for (const [action, codes] of Object.entries(map)) {
      this.codesByAction.set(action, [...codes]);
    }
    this.rebuildCodeIndex();
  }

  private rebuildCodeIndex(): void {
    this.actionsByCode.clear();
    for (const [action, codes] of this.codesByAction) {
      for (const code of codes) {
        let set = this.actionsByCode.get(code);
        if (!set) {
          set = new Set();
          this.actionsByCode.set(code, set);
        }
        set.add(action);
      }
    }
  }

  isDown(action: string): boolean {
    const codes = this.codesByAction.get(action);
    if (!codes) return false;
    for (const code of codes) {
      if (this.downCodes.has(code)) return true;
    }
    return false;
  }

  wasPressed(action: string): boolean {
    return this.isDown(action) && !this.prevActionsDown.has(action);
  }

  // Se llama UNA vez por frame desde Engine.step(). Devuelve false si no cambió nada relevante.
  endFrame(): void {
    this.prevActionsDown.clear();
    for (const action of this.codesByAction.keys()) {
      if (this.isDown(action)) this.prevActionsDown.add(action);
    }
  }

  // Lógica de pulsación separada del DOM: los tests llaman a estos métodos directamente
  // y ejercitan exactamente el mismo código que el navegador. Devuelven true si la tecla está mapeada.
  keyDown(code: string, _repeat = false): boolean {
    if (!this.actionsByCode.has(code)) return false;
    this.downCodes.add(code);
    return true;
  }

  keyUp(code: string): boolean {
    const actions = this.actionsByCode.get(code);
    if (!actions) return false;
    this.downCodes.delete(code);
    // Si la acción quedó completamente suelta, también deja de constar como "ya pulsada"
    // (permite soltar y volver a pulsar entre frames; pulsar una 2ª tecla manteniendo la 1ª NO repite).
    for (const action of actions) {
      if (!this.isDown(action)) this.prevActionsDown.delete(action);
    }
    return true;
  }

  releaseAll(): void {
    this.downCodes.clear();
    this.prevActionsDown.clear();
  }

  attach(target?: Window | HTMLElement): void {
    if (this.attachedTarget) return;
    const resolved =
      target ?? (typeof window !== 'undefined' ? (window as Window) : undefined);
    if (!resolved) return;
    this.attachedTarget = resolved;
    resolved.addEventListener('keydown', this.onKeyDown as EventListener);
    resolved.addEventListener('keyup', this.onKeyUp as EventListener);
    resolved.addEventListener('blur', this.onBlur);
  }

  detach(): void {
    if (!this.attachedTarget) return;
    this.attachedTarget.removeEventListener('keydown', this.onKeyDown as EventListener);
    this.attachedTarget.removeEventListener('keyup', this.onKeyUp as EventListener);
    this.attachedTarget.removeEventListener('blur', this.onBlur);
    this.attachedTarget = null;
    this.releaseAll();
  }
}
