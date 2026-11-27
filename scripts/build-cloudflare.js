const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('=== Cloudflare Pages Build Pipeline ===');
console.log('Target Output Directory: ./out');

const outDir = path.join(process.cwd(), 'out');

// Clean and recreate out/
if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true, force: true });
}
fs.mkdirSync(outDir, { recursive: true });

try {
  console.log('Running OpenNext Cloudflare builder...');
  execSync('npx @opennextjs/cloudflare build', { stdio: 'inherit' });

  const openNextAssets = path.join(process.cwd(), '.open-next', 'assets');
  const openNextWorker = path.join(process.cwd(), '.open-next', 'worker.js');

  // Copy static assets to out/
  if (fs.existsSync(openNextAssets)) {
    console.log('Copying static assets into ./out ...');
    fs.cpSync(openNextAssets, outDir, { recursive: true });
  }

  // Copy worker to out/_worker.js for Cloudflare Pages Advanced Mode
  if (fs.existsSync(openNextWorker)) {
    console.log('Installing ./out/_worker.js for Cloudflare Pages edge functions...');
    fs.copyFileSync(openNextWorker, path.join(outDir, '_worker.js'));
  }

  console.log('✓ Cloudflare Pages output successfully prepared in ./out');
} catch (err) {
  console.error('Error during OpenNext build:', err.message);
  process.exit(1);
}
