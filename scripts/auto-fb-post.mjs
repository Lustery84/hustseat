import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'fb-config.json');
const CAPTURES_DIR = path.join(ROOT_DIR, 'captures');
const PROFILE_DIR = path.join(ROOT_DIR, '.fb-chrome-profile');

function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch {
    return {
      defaultCaption: 'Check-in tự động 📸',
      cameraName: '',
      autoSubmit: true,
      waitAfterPostMs: 6000,
    };
  }
}

function parseArgs(argv) {
  const args = {
    login: false,
    dryRun: false,
    prompt: false,
    caption: undefined,
    camera: undefined,
    image: undefined,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--login') args.login = true;
    else if (token === '--dry-run') args.dryRun = true;
    else if (token === '--prompt') args.prompt = true;
    else if (token === '--help' || token === '-h') args.help = true;
    else if (token === '--caption' && argv[i + 1]) args.caption = argv[++i];
    else if (token.startsWith('--caption=')) args.caption = token.slice('--caption='.length);
    else if (token === '--camera' && argv[i + 1]) args.camera = argv[++i];
    else if (token.startsWith('--camera=')) args.camera = token.slice('--camera='.length);
    else if (token === '--image' && argv[i + 1]) args.image = argv[++i];
    else if (token.startsWith('--image=')) args.image = token.slice('--image='.length);
  }
  return args;
}

function printHelp() {
  console.log(`
Auto Facebook Post (Webcam + Chrome Playwright)

Usage:
  node scripts/auto-fb-post.mjs [options]

Options:
  --login               Mở Chrome để đăng nhập Facebook và lưu phiên
  --caption "text"      Caption cho bài viết (mặc định lấy từ scripts/fb-config.json)
  --prompt              Hỏi nhập caption trực tiếp trong terminal
  --camera "name"       Tên thiết bị webcam (mặc định tự dò bằng ffmpeg)
  --image "path"        Dùng ảnh có sẵn thay vì chụp từ webcam
  --dry-run             Chụp ảnh, điền caption & ảnh nhưng KHÔNG bấm nút Đăng
  -h, --help            Hiển thị hướng dẫn
`);
}

function askQuestion(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function detectWebcamDevice() {
  const res = spawnSync('ffmpeg', ['-list_devices', 'true', '-f', 'dshow', '-i', 'dummy'], {
    encoding: 'utf8',
  });
  const output = `${res.stdout || ''}\n${res.stderr || ''}`;
  const lines = output.split(/\r?\n/);
  for (const line of lines) {
    if (line.includes('(video)')) {
      const match = line.match(/"([^"]+)"/);
      if (match?.[1]) return match[1];
    }
  }
  return null;
}

function captureWebcamPhoto(cameraName) {
  fs.mkdirSync(CAPTURES_DIR, { recursive: true });
  const device = cameraName || detectWebcamDevice();
  if (!device) {
    throw new Error('Không tìm thấy webcam nào qua ffmpeg DirectShow.');
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outPath = path.join(CAPTURES_DIR, `fb-capture-${timestamp}.jpg`);

  console.log(`[Webcam] Đang chụp từ thiết bị: "${device}"...`);
  // Skip first 15 frames so camera exposure/white-balance settles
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

async function launchChromeContext() {
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  return chromium.launchPersistentContext(PROFILE_DIR, {
    channel: 'chrome',
    headless: false,
    viewport: null,
    args: ['--start-maximized', '--disable-notifications'],
  });
}

async function ensureLoggedIn(page) {
  await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2500);

  const loginInput = page.locator('input[name="email"]');
  if ((await loginInput.count()) > 0 && (await loginInput.first().isVisible())) {
    console.log('[Facebook] Chưa đăng nhập. Hãy đăng nhập trên cửa sổ Chrome vừa mở (tối đa 120s)...');
    await page.waitForFunction(
      () => !document.querySelector('input[name="email"]'),
      null,
      { timeout: 120000 },
    );
    await page.waitForTimeout(2500);
    console.log('[Facebook] Đã phát hiện đăng nhập thành công!');
  }
}

async function openComposer(page) {
  const triggerSelectors = [
    '[role="button"]:has-text("Bạn đang nghĩ gì")',
    '[role="button"]:has-text("What\'s on your mind")',
    '[aria-label*="Tạo bài viết" i]',
    '[aria-label*="Create a post" i]',
  ];

  for (const selector of triggerSelectors) {
    const loc = page.locator(selector).first();
    if ((await loc.count()) > 0 && (await loc.isVisible())) {
      await loc.click();
      const dialog = page.locator('div[role="dialog"]').first();
      await dialog.waitFor({ state: 'visible', timeout: 15000 });
      return dialog;
    }
  }

  throw new Error('Không tìm thấy ô "Tạo bài viết / What\'s on your mind" trên trang chủ Facebook.');
}

async function uploadPhotoToComposer(page, dialog, imagePath) {
  // Check if file input is already present inside dialog
  let fileInput = dialog.locator('input[type="file"][accept*="image"]').first();
  if ((await fileInput.count()) === 0) {
    const photoBtnSelectors = [
      '[aria-label="Ảnh/video"]',
      '[aria-label="Photo/video"]',
      '[aria-label*="Ảnh" i]',
      '[aria-label*="Photo" i]',
    ];

    let clicked = false;
    for (const sel of photoBtnSelectors) {
      const btn = dialog.locator(sel).first();
      if ((await btn.count()) > 0 && (await btn.isVisible())) {
        const [chooser] = await Promise.all([
          page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null),
          btn.click(),
        ]);
        if (chooser) {
          await chooser.setFiles(imagePath);
          console.log('[Facebook] Đã chọn ảnh qua filechooser.');
          return;
        }
        clicked = true;
        break;
      }
    }

    if (!clicked) {
      throw new Error('Không tìm thấy nút "Ảnh/video" trong hộp thoại đăng bài.');
    }

    await page.waitForTimeout(1000);
    fileInput = dialog.locator('input[type="file"]').first();
  }

  if ((await fileInput.count()) === 0) {
    throw new Error('Không tìm thấy input[type="file"] để upload ảnh.');
  }

  await fileInput.setInputFiles(imagePath);
  console.log('[Facebook] Đã tải ảnh lên khung bài viết.');
}

async function fillCaption(dialog, caption) {
  const textbox = dialog.locator('div[role="textbox"][contenteditable="true"]').first();
  await textbox.waitFor({ state: 'visible', timeout: 10000 });
  await textbox.click();
  await textbox.fill(caption);
  console.log(`[Facebook] Đã điền caption: "${caption}"`);
}

async function submitPost(page, dialog, waitAfterPostMs) {
  const postBtnSelectors = [
    'div[role="button"][aria-label="Đăng"]',
    'div[role="button"][aria-label="Post"]',
    'div[role="button"]:has-text("Đăng")',
    'div[role="button"]:has-text("Post")',
  ];

  for (const sel of postBtnSelectors) {
    const btn = dialog.locator(sel).last();
    if ((await btn.count()) > 0 && (await btn.isVisible())) {
      await page.waitForTimeout(1500);
      await btn.click();
      console.log('[Facebook] Đã bấm nút Đăng!');
      await page.waitForTimeout(waitAfterPostMs);
      return;
    }
  }

  throw new Error('Không tìm thấy nút Đăng / Post trong hộp thoại.');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const config = loadConfig();

  if (args.login) {
    console.log('[Facebook] Mở Chrome để đăng nhập...');
    const context = await launchChromeContext();
    try {
      const page = context.pages()[0] || (await context.newPage());
      await page.goto('https://www.facebook.com/', { waitUntil: 'domcontentloaded' });
      console.log('>>> Hãy đăng nhập Facebook trên Chrome, sau đó quay lại đây bấm Enter để lưu & đóng.');
      await askQuestion('');
    } finally {
      await context.close();
    }
    return;
  }

  let caption = args.caption ?? process.env.FB_CAPTION;
  if (!caption && args.prompt) {
    caption = await askQuestion('Nhập caption cho bài viết: ');
  }
  if (!caption) {
    caption = config.defaultCaption || 'Check-in tự động 📸';
  }

  const imagePath = args.image
    ? path.resolve(args.image)
    : captureWebcamPhoto(args.camera || config.cameraName);

  if (!fs.existsSync(imagePath)) {
    throw new Error(`Không tìm thấy file ảnh: ${imagePath}`);
  }

  const context = await launchChromeContext();
  try {
    const page = context.pages()[0] || (await context.newPage());
    await ensureLoggedIn(page);

    const dialog = await openComposer(page);
    await uploadPhotoToComposer(page, dialog, imagePath);
    await page.waitForTimeout(2000);
    await fillCaption(dialog, caption);

    if (args.dryRun || config.autoSubmit === false) {
      console.log('[Dry Run] Đã điền ảnh + caption xong. Bấm Enter trong terminal để đóng Chrome...');
      await askQuestion('');
      return;
    }

    await submitPost(page, dialog, config.waitAfterPostMs ?? 6000);
    console.log('[Done] Hoàn tất tự động đăng bài Facebook!');
  } finally {
    await context.close();
  }
}

main().catch((err) => {
  console.error('[auto-fb-post] Lỗi:', err.message || err);
  process.exitCode = 1;
});
