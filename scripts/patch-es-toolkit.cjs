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
export function throttle(func, wait = 0, options = {}) {
  let timer = null;
  let lastArgs = null;
  let lastThis = null;
  let lastInvoked = 0;
  const { leading = true, trailing = true } = options;

  function invoke() {
    lastInvoked = Date.now();
    if (lastArgs) {
      func.apply(lastThis, lastArgs);
      lastArgs = null;
      lastThis = null;
    }
    timer = null;
  }

  function throttled(...args) {
    const now = Date.now();

    if (!lastInvoked && leading) {
      lastInvoked = now;
      func.apply(this, args);
      return;
    }

    lastArgs = args;
    lastThis = this;

    if (!timer && trailing) {
      const elapsed = now - (lastInvoked || now);
      const remaining = Math.max(wait - elapsed, 0);
      timer = setTimeout(invoke, remaining);
    }
  }

  throttled.flush = function () {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (lastArgs) {
      func.apply(lastThis, lastArgs);
      lastArgs = null;
      lastThis = null;
    }
    lastInvoked = Date.now();
  };

  throttled.cancel = function () {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    lastArgs = null;
    lastThis = null;
  };

  return throttled;
}
`;

try {
  const existing = fs.readFileSync(indexPath, 'utf-8');
  if (existing === shim) {
    process.exit(0);
  }
} catch { /* file does not exist, will create */ }

fs.writeFileSync(indexPath, shim, 'utf-8');
console.log('[patch-es-toolkit] throttle shim updated with flush/cancel/leading-trailing');
