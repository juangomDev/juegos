// Responsabilidad: bus de eventos por nombre (publicar/suscribirse sin acoplar emisor y receptor).

export type EventHandler<T = unknown> = (payload: T) => void;

export class EventBus {
  private readonly listeners = new Map<string, Set<EventHandler<never>>>();

  on<T = unknown>(event: string, handler: EventHandler<T>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as EventHandler<never>);
    // Devuelve una función de desuscripción cómoda para limpiar en onExit()
    return () => this.off(event, handler);
  }

  off<T = unknown>(event: string, handler: EventHandler<T>): void {
    this.listeners.get(event)?.delete(handler as EventHandler<never>);
  }

  emit<T = unknown>(event: string, payload?: T): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const handler of Array.from(set)) {
      (handler as EventHandler<T | undefined>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
