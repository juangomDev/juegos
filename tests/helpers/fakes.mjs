// Utilidades para probar el motor y los juegos en Node sin navegador.
// Simula un canvas 2D y (opcionalmente) rAF/localStorage, sin tocar módulos del motor.

export function createFakeCanvas() {
  const texts = [];
  const fills = [];
  const calls = { setTransform: 0, clearRect: 0, translate: 0 };
  let currentTransform = [1, 0, 0, 1, 0, 0];
  const stack = [];

  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    font: '10px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    setTransform(a, b, c, d, e, f) {
      currentTransform = [a, b, c, d, e, f];
      calls.setTransform += 1;
      // beginFrame empieza cada frame reseteando a identidad: ahí limpiamos el registro
      if (a === 1 && b === 0 && c === 0 && d === 1 && e === 0 && f === 0) {
        texts.length = 0;
        fills.length = 0;
      }
    },
    save() {
      stack.push([...currentTransform]);
    },
    restore() {
      const prev = stack.pop();
      if (prev) currentTransform = prev;
    },
    translate(x, y) {
      calls.translate += 1;
      currentTransform = [currentTransform[0], 0, 0, currentTransform[3], currentTransform[4] + x, currentTransform[5] + y];
    },
    rotate() {},
    clearRect() {
      calls.clearRect += 1;
    },
    fillRect(x, y, w, h) {
      fills.push({ x, y, w, h, color: ctx.fillStyle });
    },
    strokeRect() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
    stroke() {},
    fillText(text, x, y) {
      texts.push({ text: String(text), x, y, font: ctx.font, color: ctx.fillStyle });
    },
    measureText(text) {
      return { width: String(text).length * 10 };
    },
  };

  const canvas = {
    width: 800,
    height: 450,
    style: {},
    parentElement: null,
    getContext(kind) {
      return kind === '2d' ? ctx : null;
    },
    getBoundingClientRect() {
      return { top: 80, left: 0, width: canvas.width, height: canvas.height };
    },
  };

  return {
    canvas,
    ctx,
    texts,
    fills,
    calls,
    textStrings: () => texts.map((t) => t.text),
    hasText: (fragment) => texts.some((t) => t.text.includes(fragment)),
  };
}

export function createMemoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    },
    dump: () => ({ ...data }),
  };
}
