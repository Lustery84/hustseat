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

// Trigger auto Facebook post in background unless disabled
if (process.env.SKIP_FB_POST !== '1') {
  const fbScript = path.join(__dirname, 'auto-fb-post.mjs');
  const fb = spawn('node', [fbScript], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });

  fb.on('error', (err) => {
    console.error('[dev-with-fb] Không thể chạy auto-fb-post:', err.message);
  });
}
