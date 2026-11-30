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
console.log('Target Output Directory: ./out');

const outDir = path.join(process.cwd(), 'out');
const openNextDir = path.join(process.cwd(), '.open-next');

// Clean and recreate out/
if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true, force: true });
}
fs.mkdirSync(outDir, { recursive: true });

try {
  console.log('Running OpenNext Cloudflare builder...');
  execSync('npx @opennextjs/cloudflare build', {
    stdio: 'inherit',
    env: { ...process.env, OPEN_NEXT_BUILD: 'true' },
  });

  const openNextAssets = path.join(openNextDir, 'assets');

  // 1. Copy static assets to out/ root
  if (fs.existsSync(openNextAssets)) {
    console.log('Copying static assets into ./out ...');
    fs.cpSync(openNextAssets, outDir, { recursive: true });
  }

  // 2. Copy all OpenNext runtime bundles (cloudflare, middleware, server-functions, .build, worker.js)
  // so Cloudflare Pages Wrangler bundler can resolve all relative imports in worker.js
  if (fs.existsSync(openNextDir)) {
    const entries = fs.readdirSync(openNextDir);
    for (const entry of entries) {
      if (entry === 'assets') continue; // already copied
      const srcPath = path.join(openNextDir, entry);
      const destPath = path.join(outDir, entry);

      console.log(`Copying ${entry} into ./out ...`);
      fs.cpSync(srcPath, destPath, { recursive: true });
    }
  }

  // 3. Create out/_worker.js:
  // - Polyfill DurableObject global to eliminate Class extends undefined boot crashes in Pages
  // - ZERO static imports of worker.js at top level
  // - Serves static pages/assets directly through env.ASSETS (instant 200 OK for /, /_next, etc.)
  // - Dynamically imports worker.js ONLY when /api/ routes are requested
  const workerBridgeContent = `// Polyfill DurableObject in Cloudflare Pages environment
if (typeof globalThis.DurableObject === 'undefined') {
  globalThis.DurableObject = class {};
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 1. Static asset handling for non-API routes
    if (env && env.ASSETS && !url.pathname.startsWith('/api/')) {
      try {
        const assetResponse = await env.ASSETS.fetch(request.clone());
        if (assetResponse && assetResponse.status < 400) {
          return assetResponse;
        }
      } catch (e) {
        // Fall through
      }

      // Handle clean URL routing (e.g. /institutional -> /institutional.html)
      if (!url.pathname.includes('.')) {
        try {
          const cleanPath = url.pathname.replace(/\\/+$/, '');
          const htmlUrl = new URL(cleanPath ? cleanPath + '.html' : '/index.html', request.url);
          const htmlResponse = await env.ASSETS.fetch(new Request(htmlUrl, request));
          if (htmlResponse && htmlResponse.status < 400) {
            return htmlResponse;
          }
        } catch (e) {
          // Fall through
        }
      }
    }

    // 2. Dynamic API routes: lazy-load OpenNext handler
    try {
      const openNextModule = await import('./worker.js');
      const handler = openNextModule.default;
      if (handler && typeof handler.fetch === 'function') {
        return await handler.fetch(request, env, ctx);
      }
      throw new Error('OpenNext worker did not export a default fetch handler');
    } catch (err) {
      console.error('OpenNext API Handler Error:', err);
      return new Response(
        JSON.stringify(
          {
            error: 'API Handler Exception',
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

  fs.writeFileSync(path.join(outDir, '_worker.js'), workerBridgeContent, 'utf-8');
  console.log('✓ Installed DO-polyfilled, lazy-loading _worker.js bridge for Cloudflare Pages');
  console.log('✓ Cloudflare Pages output successfully prepared in ./out');
} catch (err) {
  console.error('Error during OpenNext build:', err.message);
  process.exit(1);
}
