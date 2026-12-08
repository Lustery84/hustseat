import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

// Start Vite dev server
const viteArgs = process.argv.slice(2);
const vite = spawn('npx', ['vite', ...viteArgs], {
  cwd: ROOT_DIR,
  stdio: 'inherit',
  shell: true,
});

vite.on('exit', (code) => {
  process.exit(code ?? 0);
});

// Trigger webcam capture + git push in background unless disabled
if (process.env.SKIP_AUTO_CAPTURE !== '1') {
  const captureScript = path.join(__dirname, 'auto-capture-git.mjs');
  const child = spawn('node', [captureScript], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });

  child.on('error', (err) => {
    console.error('[dev-with-capture] Không thể chạy auto-capture-git:', err.message);
  });
}
