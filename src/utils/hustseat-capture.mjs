import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const CAPTURES_DIR = path.join(ROOT_DIR, 'captures');

function parseArgs(argv) {
  const args = {
    noPush: false,
    watch: false,
    intervalSec: 60,
    camera: undefined,
    caption: undefined,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--no-push') args.noPush = true;
    else if (token === '--watch' || token === '-w') args.watch = true;
    else if (token === '--help' || token === '-h') args.help = true;
    else if (token === '--interval' && argv[i + 1]) {
      args.intervalSec = Math.max(5, Number(argv[++i]) || 60);
      args.watch = true;
    } else if (token.startsWith('--interval=')) {
      args.intervalSec = Math.max(5, Number(token.slice('--interval='.length)) || 60);
      args.watch = true;
    } else if (token === '--camera' && argv[i + 1]) args.camera = argv[++i];
    else if (token.startsWith('--camera=')) args.camera = token.slice('--camera='.length);
    else if (token === '--caption' && argv[i + 1]) args.caption = argv[++i];
    else if (token.startsWith('--caption=')) args.caption = token.slice('--caption='.length);
  }
  return args;
}

function printHelp() {
  console.log(`
HustSeat Capture & Git Sync

Usage:
  node src/utils/hustseat-capture.mjs [options]

Options:
  -w, --watch            Chụp và đẩy lên Git định kỳ (mặc định mỗi 60 giây)
  --interval <seconds>   Chu kỳ chụp theo giây (tối thiểu 5s, mặc định 60s)
  --caption "text"       Ghi chú thêm cho commit
  --camera "name"        Tên thiết bị webcam
  --no-push              Chỉ chụp và commit local, không push
  -h, --help             Hiển thị hướng dẫn
`);
}

function detectWebcamDevice() {
  const res = spawnSync('ffmpeg', ['-list_devices', 'true', '-f', 'dshow', '-i', 'dummy'], {
    encoding: 'utf8',
  });
  const output = `${res.stdout || ''}\n${res.stderr || ''}`;
  for (const line of output.split(/\r?\n/)) {
    if (line.includes('(video)')) {
      const match = line.match(/"([^"]+)"/);
      if (match?.[1]) return match[1];
    }
  }
  return null;
}

function captureWebcamPhoto(cameraName) {
  fs.mkdirSync(CAPTURES_DIR, { recursive: true });
  const device = cameraName || process.env.CAMERA_NAME || detectWebcamDevice();
  if (!device) {
    throw new Error('Không tìm thấy webcam nào qua ffmpeg DirectShow.');
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outPath = path.join(CAPTURES_DIR, `hustseat-${timestamp}.jpg`);

  console.log(`[HustSeat Capture] Đang chụp từ "${device}"...`);
  const res = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'dshow',
      '-i',
      `video=${device}`,
      '-vf',
      'select=gte(n\\,15)',
      '-vframes',
      '1',
      '-update',
      '1',
      '-q:v',
      '2',
      outPath,
    ],
    { encoding: 'utf8' },
  );

  if (res.status !== 0 || !fs.existsSync(outPath)) {
    throw new Error(`Chụp ảnh thất bại:\n${res.stderr || res.stdout}`);
  }

  console.log(`[HustSeat Capture] Đã lưu ảnh: ${outPath}`);
  return outPath;
}

function runGit(args) {
  const res = spawnSync('git', args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
  });
  if (res.status !== 0) {
    throw new Error(`git ${args.join(' ')} thất bại:\n${res.stderr || res.stdout}`);
  }
  return (res.stdout || '').trim();
}

function runOnce(args) {
  const photoPath = captureWebcamPhoto(args.camera);
  const relPhotoPath = path.relative(ROOT_DIR, photoPath).replace(/\\/g, '/');

  runGit(['add', '--', relPhotoPath]);

  const defaultMessage = 'kịt kin người đáng yêu nhất thế giới nè';
  const commitMsg = args.caption
    ? `${defaultMessage} - ${args.caption}`
    : defaultMessage;

  runGit(['commit', '-m', commitMsg, '--', relPhotoPath]);
  console.log(`[HustSeat Git] Đã commit: ${commitMsg}`);

  if (args.noPush) {
    console.log('[HustSeat Git] Đã bỏ qua push (--no-push).');
    return;
  }

  const branch = runGit(['branch', '--show-current']) || 'main';
  console.log(`[HustSeat Git] Đang push lên origin/${branch}...`);
  runGit(['push', 'origin', branch]);
  console.log(`[HustSeat Git] Đã đẩy ${relPhotoPath} lên Git thành công!`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  if (!args.watch) {
    runOnce(args);
    return;
  }

  let running = false;
  const tick = () => {
    if (running) return;
    running = true;
    try {
      runOnce(args);
    } catch (err) {
      console.error('[HustSeat Capture] Lỗi chu kỳ:', err.message || err);
    } finally {
      running = false;
    }
  };

  console.log(`[HustSeat Capture] Bật chế độ tự động mỗi ${args.intervalSec} giây.`);
  tick();
  setInterval(tick, args.intervalSec * 1000);
}

try {
  main();
} catch (err) {
  console.error('[HustSeat Capture] Lỗi:', err.message || err);
  process.exitCode = 1;
}
