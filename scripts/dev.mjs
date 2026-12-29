// Lanzador de desarrollo sin bundler:
// compila TypeScript en modo watch y sirve la carpeta por HTTP a la vez.
// Llama a los archivos .js de cada herramienta con node (process.execPath)
// para funcionar igual en Windows, macOS y Linux sin problemas con .cmd.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

const tscBin = path.join(path.dirname(require.resolve('typescript/package.json')), 'bin', 'tsc');
const servePackageDir = path.dirname(require.resolve('serve/package.json'));
const serveBin = path.join(servePackageDir, 'build', 'main.js');

if (!existsSync(tscBin) || !existsSync(serveBin)) {
  console.error('Faltan dependencias locales. Ejecuta primero: npm install');
  process.exit(1);
}

const children = [];
let shuttingDown = false;

function run(label, scriptPath, args) {
  const child = spawn(process.execPath, [scriptPath, ...args], {
    cwd: rootDir,
    stdio: 'inherit',
  });
  children.push(child);
  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.log(`[dev] ${label} se detuvo (codigo ${code}). Cerrando el resto...`);
      shutdown(code ?? 0);
    }
  });
  return child;
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

console.log('[dev] Compilando TypeScript en watch...');
run('tsc', tscBin, ['--watch', '--preserveWatchOutput', '-p', 'tsconfig.json']);

console.log('[dev] Sirviendo en http://localhost:3000 ...');
run('serve', serveBin, ['.', '--listen', '3000', '--no-clipboard']);
