// Compilación limpia: borra dist/ para que no sobrevivan .js de fuentes eliminadas
// y ejecuta tsc invocando su script con process.execPath (multiplataforma).

import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const tscBin = path.join(path.dirname(require.resolve('typescript/package.json')), 'bin', 'tsc');

rmSync(path.join(rootDir, 'dist'), { recursive: true, force: true });

const result = spawnSync(process.execPath, [tscBin, '-p', 'tsconfig.json'], {
  cwd: rootDir,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
