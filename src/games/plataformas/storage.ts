// Persistencia del progreso desbloqueado en localStorage (con soporte para
// inyectar un StorageLike en tests y tolerancia a SecurityError / JSON corrupto).

export const STORAGE_KEY = 'plataformas.progress.v1';

export interface ProgressData {
  highestUnlockedLevel: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // navegador con localStorage bloqueado
  }
}

export function loadProgress(storage?: StorageLike | null): ProgressData {
  const store = resolveStorage(storage);
  if (!store) return { highestUnlockedLevel: 0 };

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return { highestUnlockedLevel: 0 };
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'highestUnlockedLevel' in parsed) {
      const value = (parsed as { highestUnlockedLevel: unknown }).highestUnlockedLevel;
      if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
        return { highestUnlockedLevel: value };
      }
    }
    return { highestUnlockedLevel: 0 };
  } catch {
    return { highestUnlockedLevel: 0 };
  }
}

export function saveProgress(data: ProgressData, storage?: StorageLike | null): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify({ highestUnlockedLevel: data.highestUnlockedLevel }));
  } catch {
    // Ignorar cuota llena o permisos denegados: el juego sigue funcionando en memoria.
  }
}
