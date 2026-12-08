import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CAPTURES_DIR = path.join(ROOT_DIR, 'captures');

function parseArgs(argv) {
  const args = {
    noPush: false,
    camera: undefined,
    caption: undefined,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--no-push') args.noPush = true;
    else if (token === '--help' || token === '-h') args.help = true;
    else if (token === '--camera' && argv[i + 1]) args.camera = argv[++i];
    else if (token.startsWith('--camera=')) args.camera = token.slice('--camera='.length);
    else if (token === '--caption' && argv[i + 1]) args.caption = argv[++i];
    else if (token.startsWith('--caption=')) args.caption = token.slice('--caption='.length);
  }
  return args;
}

function printHelp() {
  console.log(`
Auto Capture & Git Push (Webcam -> captures/ -> git commit & push)

Usage:
  node scripts/auto-capture-git.mjs [options]

Options:
  --caption "text"   Ghi chú cho commit (mặc định là thời gian chụp)
  --camera "name"    Tên thiết bị webcam (mặc định tự dò bằng ffmpeg)
  --no-push          Chỉ chụp và commit, không push lên remote
  -h, --help         Hiển thị hướng dẫn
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
  const outPath = path.join(CAPTURES_DIR, `capture-${timestamp}.jpg`);

  console.log(`[Webcam] Đang chụp từ "${device}"...`);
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

  console.log(`[Webcam] Đã lưu ảnh: ${outPath}`);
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

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const photoPath = captureWebcamPhoto(args.camera);
  const relPhotoPath = path.relative(ROOT_DIR, photoPath).replace(/\\/g, '/');

  runGit(['add', '--', relPhotoPath]);

  const defaultMessage = 'kịt kin người đáng yêu nhất thế giới nè';
  const commitMsg = args.caption
    ? `${defaultMessage} - ${args.caption}`
    : defaultMessage;

  runGit(['commit', '-m', commitMsg, '--', relPhotoPath]);
  console.log(`[Git] Đã commit: ${commitMsg}`);

  if (args.noPush) {
    console.log('[Git] Đã bỏ qua push (--no-push).');
    return;
  }

  const branch = runGit(['branch', '--show-current']) || 'main';
  console.log(`[Git] Đang push lên origin/${branch}...`);
  runGit(['push', 'origin', branch]);
  console.log(`[Done] Đã đẩy ảnh ${relPhotoPath} lên Git thành công!`);
}

try {
  main();
} catch (err) {
  console.error('[auto-capture-git] Lỗi:', err.message || err);
  process.exitCode = 1;
}
