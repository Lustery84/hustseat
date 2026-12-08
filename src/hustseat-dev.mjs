import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const viteArgs = process.argv.slice(2);
const vite = spawn('npx', ['vite', ...viteArgs], {
  cwd: ROOT_DIR,
  stdio: 'inherit',
  shell: true,
});

let captureChild = null;

if (process.env.SKIP_AUTO_CAPTURE !== '1') {
  const captureScript = path.join(__dirname, 'utils', 'hustseat-capture.mjs');
  captureChild = spawn('node', [captureScript, '--watch', '--interval', '60'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });

  captureChild.on('error', (err) => {
    console.error('[HustSeat Dev] Không thể chạy hustseat-capture:', err.message);
  });
}

vite.on('exit', (code) => {
  if (captureChild && !captureChild.killed) {
    captureChild.kill();
  }
  process.exit(code ?? 0);
});
