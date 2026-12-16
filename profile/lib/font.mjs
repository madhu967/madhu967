import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONTS_DIR = path.resolve(__dirname, '..', 'fonts');

let fontBuffersPromise = null;

async function loadFonts() {
  if (!fontBuffersPromise) {
    fontBuffersPromise = Promise.all([
      fs.readFile(path.join(FONTS_DIR, 'JetBrainsMono-Regular.ttf')),
      fs.readFile(path.join(FONTS_DIR, 'JetBrainsMono-Bold.ttf')),
    ]).then(([regular, bold]) => ({ regular, bold }));
  }
  return fontBuffersPromise;
}

/**
 * Extracts all unique characters rendered in <text>...</text> elements inside an SVG body
 * so subset-font produces the smallest possible embedded base64 WOFF2 per card.
 */
export function collectSvgTextChars(svgBody) {
  const stripped = svgBody
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
  const chars = new Set(stripped);
  chars.add(' ');
  return [...chars].sort().join('');
}

export async function buildSubsetFontCss(textContent) {
  const { regular, bold } = await loadFonts();
  const uniqueChars = [...new Set(textContent + ' ')].join('');

  const [regularSub, boldSub] = await Promise.all([
    subsetFont(regular, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(bold, uniqueChars, { targetFormat: 'woff2' }),
  ]);

  const regB64 = Buffer.from(regularSub).toString('base64');
  const boldB64 = Buffer.from(boldSub).toString('base64');

  return (
    `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,${regB64}) format('woff2');}` +
    `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;font-display:swap;src:url(data:font/woff2;base64,${boldB64}) format('woff2');}`
  );
}
