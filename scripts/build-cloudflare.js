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

      // In Cloudflare Pages Advanced Mode, the entry worker must be named _worker.js
      if (entry === 'worker.js') {
        console.log('Installing ./out/_worker.js for Cloudflare Pages edge functions...');
        fs.copyFileSync(srcPath, path.join(outDir, '_worker.js'));
      }
    }
  }

  console.log('✓ Cloudflare Pages output successfully prepared in ./out');
} catch (err) {
  console.error('Error during OpenNext build:', err.message);
  process.exit(1);
}
