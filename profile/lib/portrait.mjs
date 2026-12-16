import path from 'node:path';
import sharp from 'sharp';

/**
 * Reads the user's ENTIRE photo with sharp (no head-only crop),
 * applies sharpening + contrast normalization for crisp facial & t-shirt detail,
 * segments out roof / sky / foliage background into empty squares,
 * and quantizes foreground into 7 luminance shades (0 = darkest, 6 = brightest).
 */
export async function buildPortraitGrid(repoRoot, config) {
  const photoPath = path.resolve(repoRoot, config.photo || 'profile.jpg');
  const image = sharp(photoPath).rotate();
  const meta = await image.metadata();
  const w = meta.width;
  const h = meta.height;

  // Full photo preserving exact aspect ratio (~3:4 -> 68x90 dotted squares)
  const COLS = 68;
  const ROWS = Math.max(40, Math.round((COLS * h) / w));

  // Unsharpened color buffer for clean sky/foliage/skin segmentation
  const { data: colorRaw } = await image
    .clone()
    .resize(COLS, ROWS, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Sharpened + contrast-enhanced grayscale buffer for crisp dotted-square detail
  const { data: grayRaw } = await image
    .clone()
    .grayscale()
    .normalise({ lower: 2, upper: 98 })
    .sharpen({ sigma: 1.1, m1: 1.6, m2: 0.7 })
    .resize(COLS, ROWS, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = [];
  const lums = new Float32Array(COLS * ROWS);
  const isBg = new Uint8Array(COLS * ROWS);

  for (let i = 0; i < COLS * ROWS; i++) {
    const r = colorRaw[i * 3];
    const g = colorRaw[i * 3 + 1];
    const b = colorRaw[i * 3 + 2];
    pixels.push([r, g, b]);
    lums[i] = grayRaw[i];
  }

  const isSkyOrLeaf = (i) => {
    const [r, g, b] = pixels[i];
    const isSky = b > r + 12 && b > 110;
    const isLeaf = g > r + 6 && g > b + 6 && g > 65;
    return isSky || isLeaf;
  };

  // Flood-fill background from top roof edge and left/right borders above shoulders
  const queue = [];
  const tryBg = (x, y) => {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
    const pos = y * COLS + x;
    if (isBg[pos]) return;

    const [r, g, b] = pixels[pos];
    const colorLum = 0.299 * r + 0.587 * g + 0.114 * b;
    const ny = y / ROWS;
    const nx = x / COLS;

    const inFaceBox = ny >= 0.25 && ny <= 0.68 && nx >= 0.16 && nx <= 0.78;
    const isWarmSkin = r > b + 15 && r > g + 4 && inFaceBox;
    const isDarkHairOrShirt = colorLum < 62 && !isSkyOrLeaf(pos) && ny >= 0.15;
    const isShoulderShirt = ny >= 0.66 && !isSkyOrLeaf(pos) && colorLum < 78;

    if (ny <= 0.13 || isSkyOrLeaf(pos) || (!isWarmSkin && !isDarkHairOrShirt && !isShoulderShirt)) {
      isBg[pos] = 1;
      queue.push(pos);
    }
  };

  for (let x = 0; x < COLS; x++) tryBg(x, 0);
  for (let y = 0; y < Math.floor(ROWS * 0.78); y++) {
    tryBg(0, y);
    tryBg(COLS - 1, y);
  }

  let head = 0;
  while (head < queue.length) {
    const pos = queue[head++];
    const x = pos % COLS;
    const y = Math.floor(pos / COLS);
    tryBg(x + 1, y);
    tryBg(x - 1, y);
    tryBg(x, y + 1);
    tryBg(x, y - 1);
  }

  // Strip isolated sky/foliage pockets
  for (let i = 0; i < COLS * ROWS; i++) {
    if (isSkyOrLeaf(i)) isBg[i] = 1;
  }

  // Keep largest connected foreground component
  const visited = new Uint8Array(COLS * ROWS);
  let bestComp = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    if (isBg[i] || visited[i]) continue;
    const comp = [];
    const stack = [i];
    visited[i] = 1;
    while (stack.length > 0) {
      const cur = stack.pop();
      comp.push(cur);
      const cx = cur % COLS;
      const cy = Math.floor(cur / COLS);
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < COLS - 1 ? cur + 1 : -1,
        cy > 0 ? cur - COLS : -1,
        cy < ROWS - 1 ? cur + COLS : -1,
      ];
      for (const nb of neighbors) {
        if (nb >= 0 && !isBg[nb] && !visited[nb]) {
          visited[nb] = 1;
          stack.push(nb);
        }
      }
    }
    if (comp.length > bestComp.length) bestComp = comp;
  }

  const fgSet = new Set(bestComp);
  const fgLums = bestComp.map((i) => lums[i]).sort((a, b) => a - b);
  const lo = fgLums[Math.floor(fgLums.length * 0.03)] ?? 0;
  const hi = fgLums[Math.floor(fgLums.length * 0.97)] ?? 255;
  const span = Math.max(1, hi - lo);

  const cells = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      if (!fgSet.has(i)) {
        cells.push({ x, y, bg: true, shade: 0 });
      } else {
        const norm = Math.max(0, Math.min(1, (lums[i] - lo) / span));
        const shade = Math.min(6, Math.floor(norm * 7));
        cells.push({ x, y, bg: false, shade });
      }
    }
  }

  return { cols: COLS, rows: ROWS, cells };
}
