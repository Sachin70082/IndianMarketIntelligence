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
  // so Cloudflare Pages Wrangler bundler can resolve all relative imports in _worker.js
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
  // - Serves static assets directly through env.ASSETS (instant 200 for /, /_next, etc.)
  // - Delegates dynamic /api/ routes to OpenNext
  // - Captures runtime exceptions and returns detailed JSON diagnostics
  const workerBridgeContent = `import openNextWorker from "./worker.js";
export * from "./worker.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 1. Fast-path: serve static assets directly if not an API route
    if (env && env.ASSETS && !url.pathname.startsWith("/api/")) {
      try {
        const assetResponse = await env.ASSETS.fetch(request.clone());
        if (assetResponse && assetResponse.status < 400) {
          return assetResponse;
        }
      } catch (assetErr) {
        // Fall through to OpenNext
      }
    }

    // 2. Delegate to OpenNext for API routes and dynamic SSR
    try {
      return await openNextWorker.fetch(request, env, ctx);
    } catch (err) {
      console.error("OpenNext Runtime Error:", err);
      return new Response(
        JSON.stringify(
          {
            error: "Cloudflare Pages Runtime Exception",
            message: err?.message || String(err),
            stack: err?.stack || "No stack trace available",
            pathname: url.pathname,
          },
          null,
          2
        ),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  },
};
`;

  fs.writeFileSync(path.join(outDir, '_worker.js'), workerBridgeContent, 'utf-8');
  console.log('✓ Installed custom resilient _worker.js bridge for Cloudflare Pages');
  console.log('✓ Cloudflare Pages output successfully prepared in ./out');
} catch (err) {
  console.error('Error during OpenNext build:', err.message);
  process.exit(1);
}
