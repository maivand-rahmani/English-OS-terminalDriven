/**
 * Post-install patch for es-toolkit.
 *
 * Ink 7.0.2 imports { throttle } from 'es-toolkit/compat'.
 * es-toolkit v1.46.1 ships broken ESM modules under dist/compat/ —
 * individual .mjs files are missing or have unresolvable internal imports.
 *
 * This script writes a minimal throttle shim so Ink's import resolves.
 */
const fs = require('fs');
const path = require('path');

const indexPath = path.join(
  __dirname, '..', 'node_modules', 'es-toolkit', 'dist', 'compat', 'index.mjs',
);

const dir = path.dirname(indexPath);
if (!fs.existsSync(dir)) {
  console.log('[patch-es-toolkit] compat dir not found, skipping');
  process.exit(0);
}

const shim = `// Minimal shim — Ink 7.0.2 imports { throttle } from 'es-toolkit/compat'
export function throttle(func, wait = 0) {
  let lastTime = 0;
  let timer = null;
  return function(...args) {
    const now = Date.now();
    const remaining = wait - (now - lastTime);
    if (remaining <= 0) {
      if (timer) { clearTimeout(timer); timer = null; }
      lastTime = now;
      func.apply(this, args);
    } else if (!timer) {
      timer = setTimeout(() => {
        lastTime = Date.now();
        timer = null;
        func.apply(this, args);
      }, remaining);
    }
  };
}
`;

try {
  const existing = fs.readFileSync(indexPath, 'utf-8');
  if (existing === shim) {
    // Already patched, nothing to do
    process.exit(0);
  }
} catch { /* file doesn't exist, will create */ }

fs.writeFileSync(indexPath, shim, 'utf-8');
console.log('[patch-es-toolkit] throttle shim written');
