const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Break recursive loop if OpenNext ever executes this script
if (process.env.OPEN_NEXT_BUILD === 'true') {
  console.log('Inside OpenNext: running next build directly...');
  execSync('npx next build', { stdio: 'inherit' });
  process.exit(0);
}

console.log('=== Cloudflare Pages Build Pipeline ===');
console.log('Target Output Directory: ./.open-next (and ./out mirror)');

const openNextDir = path.join(process.cwd(), '.open-next');
const outDir = path.join(process.cwd(), 'out');

try {
  console.log('Running OpenNext Cloudflare builder...');
  execSync('npx @opennextjs/cloudflare build', {
    stdio: 'inherit',
    env: { ...process.env, OPEN_NEXT_BUILD: 'true' },
  });

  // 1. Patch OpenNext server handler for Cloudflare Pages (Wrangler 3 / workerd) compatibility
  const handlerPath = path.join(openNextDir, 'server-functions', 'default', 'handler.mjs');
  if (fs.existsSync(handlerPath)) {
    let code = fs.readFileSync(handlerPath, 'utf8');
    let patchCount = 0;

    // 1a. Guard fast-set-immediate install() against read-only ESM node:timers namespace
    const fastSetImmediateRe =
      /let (\w+)=require\("node:timers"\);globalThis\.setImmediate=\1\.setImmediate=(\w+),globalThis\.clearImmediate=\1\.clearImmediate=(\w+);let (\w+)=require\("node:timers\/promises"\);\4\.setImmediate=(\w+),process\.nextTick=(\w+)/;
    if (fastSetImmediateRe.test(code)) {
      code = code.replace(
        fastSetImmediateRe,
        'let $1=require("node:timers");globalThis.setImmediate=$2;try{$1.setImmediate=$2}catch{}globalThis.clearImmediate=$3;try{$1.clearImmediate=$3}catch{}let $4=require("node:timers/promises");try{$4.setImmediate=$5}catch{}try{process.nextTick=$6}catch{}'
      );
      patchCount++;
      console.log('✓ Patched fast-set-immediate for read-only node:timers namespace');
    }

    // 1b. Guard Next.js require-hook against undefined Module.prototype in workerd
    const modHookReadRe =
      /(\w+)=require\("module"\),(\w+)=\1\.prototype\.require,(\w+)=\1\._resolveFilename/;
    if (modHookReadRe.test(code)) {
      code = code.replace(
        modHookReadRe,
        '$1=require("module"),$2=$1?.prototype?.require||require,$3=$1?._resolveFilename||((r)=>r)'
      );
      patchCount++;
      console.log('✓ Patched require("module").prototype.require read');
    }

    const modHookWriteRe = /([a-zA-Z_$][\w$]*)\.prototype\.require=function/g;
    if (modHookWriteRe.test(code)) {
      modHookWriteRe.lastIndex = 0;
      code = code.replace(modHookWriteRe, 'if($1&&$1.prototype)$1.prototype.require=function');
      patchCount++;
      console.log('✓ Patched require("module").prototype.require override');
    }

    if (patchCount > 0) {
      fs.writeFileSync(handlerPath, code, 'utf8');
    }
  }

  // 2. Copy static assets (/_next/*, favicon.ico, etc.) into .open-next root for Pages CDN
  const openNextAssets = path.join(openNextDir, 'assets');
  if (fs.existsSync(openNextAssets)) {
    console.log('Copying static assets into ./.open-next root ...');
    fs.cpSync(openNextAssets, openNextDir, { recursive: true });
  }

  // 3. Create .open-next/_worker.js for Cloudflare Pages Advanced Mode:
  // - Polyfills globalThis.DurableObject so Pages boot never crashes
  // - Serves static assets via env.ASSETS
  // - Lazy-loads ./worker.js for SSR and /api/* routes
  const workerBridgeContent = `// Polyfill DurableObject in Cloudflare Pages environment
if (typeof globalThis.DurableObject === 'undefined') {
  globalThis.DurableObject = class {};
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Expose Cloudflare runtime bindings directly for server handlers even across chunk boundaries
    if (env && typeof env === 'object') {
      globalThis.__CF_RUNTIME_ENV__ = env;
    }

    // 1. Static asset handling for non-API routes
    if (env && env.ASSETS && !url.pathname.startsWith('/api/')) {
      try {
        const assetResponse = await env.ASSETS.fetch(request.clone());
        if (assetResponse && assetResponse.status < 400) {
          return assetResponse;
        }
      } catch (e) {
        // Fall through to OpenNext SSR
      }
    }

    // 2. Dynamic SSR & API routes: lazy-load OpenNext handler
    try {
      const openNextModule = await import('./worker.js');
      const handler = openNextModule.default;
      if (handler && typeof handler.fetch === 'function') {
        return await handler.fetch(request, env, ctx);
      }
      throw new Error('OpenNext worker did not export a default fetch handler');
    } catch (err) {
      console.error('OpenNext Handler Error:', err);
      return new Response(
        JSON.stringify(
          {
            error: 'Handler Exception',
            message: err?.message || String(err),
            stack: err?.stack || 'No stack trace available',
            pathname: url.pathname,
          },
          null,
          2
        ),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
  },
};
`;

  fs.writeFileSync(path.join(openNextDir, '_worker.js'), workerBridgeContent, 'utf8');
  console.log('✓ Installed ./.open-next/_worker.js for Cloudflare Pages');

  // 4. Mirror .open-next into ./out as well so either output directory setting works
  if (fs.existsSync(outDir)) {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
  fs.cpSync(openNextDir, outDir, { recursive: true });
  console.log('✓ Cloudflare Pages output ready in ./.open-next (and mirrored to ./out)');
} catch (err) {
  console.error('Error during OpenNext build:', err.message);
  process.exit(1);
}
