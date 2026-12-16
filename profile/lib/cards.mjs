import crypto from 'node:crypto';
import { buildSubsetFontCss, collectSvgTextChars } from './font.mjs';
import { renderIcon } from './icons.mjs';
import { rasterizePixelLines } from './pixel-font.mjs';
import { buildBaseStyles, delayClass, escapeXml, mixHex } from './theme.mjs';

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let cur = '';
  let idx = 0;

  while (idx < words.length) {
    const w = words[idx];
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
      idx++;
    } else if (!cur) {
      lines.push(w.slice(0, maxChars - 1) + '…');
      idx++;
      if (lines.length === maxLines) break;
    } else {
      lines.push(cur);
      cur = '';
      if (lines.length === maxLines - 1) {
        let rest = words.slice(idx).join(' ');
        if (rest.length > maxChars) {
          rest = rest.slice(0, maxChars - 1).replace(/\s+\S*$/, '') + '…';
        }
        lines.push(rest);
        cur = '';
        break;
      }
    }
  }
  if (cur && lines.length < maxLines) {
    lines.push(cur);
  }
  return lines;
}

function fmtDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[(m || 1) - 1]} ${d}, ${y}`;
}

function sampleBadge(theme, x, y, isSample, altLabel = '') {
  if (!isSample) {
    return altLabel
      ? `<text x="${x}" y="${y}" text-anchor="end" font-size="14" fill="${theme.secondary}">${escapeXml(altLabel)}</text>`
      : '';
  }
  const w = 112;
  return (
    `<g transform="translate(${x - w},${y - 16})">` +
    `<rect width="${w}" height="24" rx="5" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>` +
    `<rect x="8" y="8" width="8" height="8" rx="2" fill="${theme.accent}"/>` +
    `<text x="22" y="16" font-size="12" font-weight="700" fill="${theme.secondary}">Sample data</text>` +
    `</g>`
  );
}

async function wrapSvg({ width, height, title, theme, defs = '', extraCss = '', body }) {
  const chars = collectSvgTextChars(body);
  const fontCss = await buildSubsetFontCss(chars);
  const styles = buildBaseStyles({ fontCss }) + extraCss;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(title)}">` +
    `<title>${escapeXml(title)}</title>` +
    (defs ? `<defs>${defs}</defs>` : '') +
    `<style>${styles}</style>` +
    `<rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="16" fill="${theme.card}" stroke="${theme.border}" stroke-width="1.5"/>` +
    body +
    `</svg>`
  );
}

export async function renderHeaderCard(config, theme, portrait) {
  const W = 1280;
  const H = 440;

  // Left: full-frame portrait in 68x91 crisp dotted squares
  const maxBoxW = 304;
  const maxBoxH = 392;
  const pPitch = Math.min(maxBoxW / portrait.cols, maxBoxH / portrait.rows);
  const pSq = pPitch * 0.78;
  const gridW = portrait.cols * pPitch;
  const gridH = portrait.rows * pPitch;
  const px0 = 32 + (maxBoxW - gridW) / 2;
  const py0 = Math.round((H - gridH) / 2);

  const patId = `hdr-bg-dots-${theme.mode}`;
  const portraitFg = [];
  const maxDiag = portrait.cols + portrait.rows - 2;

  for (const cell of portrait.cells) {
    if (!cell.bg) {
      const cx = (px0 + cell.x * pPitch).toFixed(2);
      const cy = (py0 + cell.y * pPitch).toFixed(2);
      const d = delayClass((cell.x + cell.y) / maxDiag);
      const fill = theme.portraitShades[cell.shade];
      portraitFg.push(
        `<rect class="sq-pop ${d}" x="${cx}" y="${cy}" width="${pSq.toFixed(2)}" height="${pSq.toFixed(2)}" rx="0.9" fill="${fill}"/>`,
      );
    }
  }

  // Right: 74x20 grid with subtle background dots + crisp halo around 5x7 pixel name
  const gx0 = 372;
  const gy0 = 44;
  const cols = 74;
  const rows = 20;
  const gPitch = 11.7;
  const gSq = 9.0;

  const pixelLines = config.pixelName?.length ? config.pixelName : [config.name];
  const nameCells = rasterizePixelLines(pixelLines, { startCol: 4, startRow: 2, lineGap: 2 });

  const haloCells = new Set();
  for (const key of nameCells) {
    const [nc, nr] = key.split(',').map(Number);
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        haloCells.add(`${nc + dc},${nr + dr}`);
      }
    }
  }

  const bgGrid = [];
  const nameRects = [];
  const nameClipRects = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rx = (gx0 + c * gPitch).toFixed(1);
      const ry = (gy0 + r * gPitch).toFixed(1);
      const key = `${c},${r}`;
      const hash = ((c * 73856093) ^ (r * 19349663) ^ 967) >>> 0;
      const isHalo = haloCells.has(key);
      const isSubtleDot = !isHalo && hash % 6 === 0;

      bgGrid.push(
        `<rect x="${rx}" y="${ry}" width="${gSq}" height="${gSq}" rx="2" fill="${theme.squares[0]}"/>`,
      );
      if (isSubtleDot) {
        bgGrid.push(
          `<rect x="${rx}" y="${ry}" width="${gSq}" height="${gSq}" rx="2" fill="${theme.squares[1]}" opacity="0.45"/>`,
        );
      }

      if (nameCells.has(key)) {
        const dc = delayClass(c / (cols - 1));
        nameRects.push(
          `<rect class="sq-pop ${dc}" x="${rx}" y="${ry}" width="${gSq}" height="${gSq}" rx="2" fill="${theme.accentStrong}"/>`,
        );
        nameClipRects.push(
          `<rect x="${rx}" y="${ry}" width="${gSq}" height="${gSq}" rx="2"/>`,
        );
      }
    }
  }

  const sweepClipId = `hdr-name-clip-${theme.mode}`;
  const sweepGradId = `hdr-sweep-${theme.mode}`;
  const defs =
    `<pattern id="${patId}" x="${px0.toFixed(2)}" y="${py0.toFixed(2)}" width="${pPitch.toFixed(3)}" height="${pPitch.toFixed(3)}" patternUnits="userSpaceOnUse">` +
    `<rect x="0" y="0" width="${pSq.toFixed(2)}" height="${pSq.toFixed(2)}" rx="0.9" fill="${theme.squares[0]}"/>` +
    `</pattern>` +
    `<clipPath id="${sweepClipId}">${nameClipRects.join('')}</clipPath>` +
    `<linearGradient id="${sweepGradId}" x1="0%" y1="0%" x2="100%" y2="0%">` +
    `<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>` +
    `<stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.72"/>` +
    `<stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>` +
    `</linearGradient>`;

  const extraCss =
    `.light-sweep{animation:lightSweep 1.6s ease-in-out 0.9s 1 both}` +
    `@keyframes lightSweep{` +
    `0%{transform:translateX(-260px);opacity:0}` +
    `20%,75%{opacity:0.85}` +
    `100%{transform:translateX(960px);opacity:0}` +
    `}`;

  const legendSquares = theme.squares
    .map(
      (col, idx) =>
        `<rect class="sq-pop ${delayClass(idx / 4)}" x="${1154 + idx * 18}" y="370" width="14" height="14" rx="3" fill="${col}"/>`,
    )
    .join('');

  const body =
    `<rect x="${px0.toFixed(2)}" y="${py0.toFixed(2)}" width="${gridW.toFixed(2)}" height="${gridH.toFixed(2)}" fill="url(#${patId})"/>` +
    `<g>${portraitFg.join('')}</g>` +
    `<g>${bgGrid.join('')}</g>` +
    `<g>${nameRects.join('')}</g>` +
    `<g clip-path="url(#${sweepClipId})">` +
    `<rect class="light-sweep" x="${gx0 - 120}" y="${gy0 - 20}" width="180" height="270" transform="skewX(-18)" fill="url(#${sweepGradId})"/>` +
    `</g>` +
    `<line x1="372" y1="306" x2="1244" y2="306" stroke="${theme.border}" stroke-width="1"/>` +
    `<text x="372" y="346" font-size="25" font-weight="700" fill="${theme.text}">${escapeXml(config.role)}</text>` +
    `<text x="372" y="382" font-size="18" fill="${theme.secondary}">${escapeXml(config.location)}  ·  @${escapeXml(config.username)}</text>` +
    `<text x="1144" y="382" text-anchor="end" font-size="13" fill="${theme.secondary}">Less</text>` +
    legendSquares;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — Header`,
    theme,
    defs,
    extraCss,
    body,
  });
}

export async function renderAboutCard(config, theme) {
  const W = 1280;
  const H = 408;
  const items = (config.about ?? []).slice(0, 6);

  const startY = 108;
  const rowStep = 50;
  const lineLen = Math.max(10, (items.length - 1) * rowStep);
  const endY = startY + lineLen;

  const extraCss =
    `.branch-line{stroke-dasharray:${lineLen};stroke-dashoffset:0;animation:drawBranch 1.1s ease-out 1 both}` +
    `@keyframes drawBranch{0%{stroke-dashoffset:${lineLen}}100%{stroke-dashoffset:0}}`;

  const rowsMarkup = items
    .map((item, idx) => {
      const y = startY + idx * rowStep;
      const d = delayClass(idx / Math.max(1, items.length - 1));
      const hash = crypto
        .createHash('sha256')
        .update(`${item.message}|${item.date}`)
        .digest('hex')
        .slice(0, 7);
      const isHead = idx === 0;
      const headTag = '(HEAD -> main)';
      const msgX = isHead ? 332 : 178;
      const msgText =
        item.message.length > (isHead ? 68 : 82)
          ? item.message.slice(0, isHead ? 67 : 81) + '…'
          : item.message;

      return (
        `<g>` +
        `<rect class="sq-pop ${d}" x="52" y="${y - 7}" width="14" height="14" rx="3" fill="${isHead ? theme.accentStrong : theme.squares[2]}" stroke="${theme.card}" stroke-width="2"/>` +
        `<g class="row-fade ${d}">` +
        `<text x="84" y="${y + 5}" font-size="16.5" font-weight="700" fill="${theme.accent}">${hash}</text>` +
        (isHead
          ? `<text x="174" y="${y + 5}" font-size="15.5" font-weight="700" fill="${theme.squares[3]}">${escapeXml(headTag)}</text>`
          : '') +
        `<text x="${msgX}" y="${y + 5}" font-size="16.5" fill="${theme.text}">${escapeXml(msgText)}</text>` +
        `<text x="1244" y="${y + 5}" text-anchor="end" font-size="14.5" fill="${theme.secondary}">${escapeXml(item.date)}</text>` +
        `</g>` +
        `</g>`
      );
    })
    .join('');

  const body =
    `<rect x="36" y="28" width="14" height="14" rx="3" fill="${theme.squares[4]}"/>` +
    `<rect x="56" y="28" width="14" height="14" rx="3" fill="${theme.squares[2]}"/>` +
    `<rect x="76" y="28" width="14" height="14" rx="3" fill="${theme.squares[1]}"/>` +
    `<text x="104" y="41" font-size="19" font-weight="700" fill="${theme.text}">$ git log --graph --oneline</text>` +
    `<text x="1244" y="41" text-anchor="end" font-size="14.5" fill="${theme.secondary}">${items.length} commits · main</text>` +
    `<line x1="36" y1="62" x2="1244" y2="62" stroke="${theme.border}" stroke-width="1"/>` +
    `<line class="branch-line" x1="59" y1="${startY}" x2="59" y2="${endY}" stroke="${theme.accent}" stroke-width="3" stroke-linecap="square"/>` +
    rowsMarkup;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — About (git log)`,
    theme,
    extraCss,
    body,
  });
}

export async function renderExperienceCard(config, theme) {
  const W = 1280;
  const items = config.experience ?? [];
  const panelX = 36;
  const panelW = W - 72;
  const bulletMaxChars = 114;
  const bulletLineH = 22;

  let curY = 82;
  const panelsMarkup = items
    .map((exp, idx) => {
      const wrappedBullets = (exp.bullets ?? []).map((b) => wrapText(b, bulletMaxChars, 3));
      const totalBulletLines = wrappedBullets.reduce((sum, lines) => sum + lines.length, 0);
      const bulletCount = wrappedBullets.length;
      const panelH = 98 + totalBulletLines * bulletLineH + Math.max(0, bulletCount - 1) * 8 + 18;
      const panelY = curY;
      curY += panelH + 18;

      const d = delayClass(idx * 0.35);
      const accentBar = idx === 0 ? theme.accentStrong : theme.squares[3];

      let bY = panelY + 98;
      const bulletsXml = wrappedBullets
        .map((lines, bi) => {
          const bd = delayClass(Math.min(1, idx * 0.35 + 0.15 + bi * 0.14));
          const dotY = bY - 10;
          const textLines = lines
            .map(
              (line, li) =>
                `<text x="${panelX + 52}" y="${bY + li * bulletLineH}" font-size="15" fill="${theme.text}">${escapeXml(line)}</text>`,
            )
            .join('');
          bY += lines.length * bulletLineH + 8;
          return (
            `<g class="row-fade ${bd}">` +
            `<rect x="${panelX + 30}" y="${dotY}" width="8" height="8" rx="2" fill="${accentBar}"/>` +
            textLines +
            `</g>`
          );
        })
        .join('');

      return (
        `<g>` +
        `<g class="row-fade ${d}">` +
        `<rect x="${panelX}" y="${panelY}" width="${panelW}" height="${panelH}" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>` +
        `<rect x="${panelX + 14}" y="${panelY + 18}" width="8" height="44" rx="2.5" fill="${accentBar}"/>` +
        `<text x="${panelX + 34}" y="${panelY + 35}" font-size="19" font-weight="700" fill="${theme.text}">${escapeXml(exp.role)}</text>` +
        `<text x="${panelX + panelW - 22}" y="${panelY + 34}" text-anchor="end" font-size="14.5" fill="${theme.secondary}">${escapeXml(exp.meta)}</text>` +
        `<text x="${panelX + 34}" y="${panelY + 60}" font-size="16" font-weight="700" fill="${theme.accent}">${escapeXml(exp.company)}</text>` +
        `<line x1="${panelX + 22}" y1="${panelY + 76}" x2="${panelX + panelW - 22}" y2="${panelY + 76}" stroke="${theme.border}" stroke-width="1"/>` +
        `</g>` +
        bulletsXml +
        `</g>`
      );
    })
    .join('');

  const H = Math.max(220, curY + 14);
  const body =
    `<rect x="36" y="28" width="14" height="14" rx="3" fill="${theme.accent}"/>` +
    `<text x="60" y="41" font-size="19" font-weight="700" fill="${theme.text}">INTERNSHIP EXPERIENCE</text>` +
    `<text x="1244" y="41" text-anchor="end" font-size="14.5" fill="${theme.secondary}">${items.length} roles · Remote</text>` +
    `<line x1="36" y1="62" x2="1244" y2="62" stroke="${theme.border}" stroke-width="1"/>` +
    panelsMarkup;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — Internship Experience`,
    theme,
    body,
  });
}

export async function renderStackCard(config, theme) {
  const W = 1280;
  const items = config.stack ?? [];
  const cols = 8;
  const tile = 110;
  const gapX = 32;
  const gapY = 20;
  const rows = Math.max(1, Math.ceil(items.length / cols));
  const H = 88 + rows * tile + (rows - 1) * gapY + 32;
  const x0 = Math.round((W - (cols * tile + (cols - 1) * gapX)) / 2);
  const y0 = 84;
  const loop = config.animation?.loopSeconds ?? 12;

  const tilesMarkup = items
    .map((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = x0 + col * (tile + gapX);
      const y = y0 + row * (tile + gapY);
      const d = delayClass(idx / Math.max(1, items.length - 1));
      const iconMarkup = renderIcon(item.icon, {
        x: Math.round((tile - 38) / 2),
        y: 20,
        size: 38,
        color: theme.text,
        mode: theme.mode,
        useBrandColor: true,
      });

      return (
        `<g transform="translate(${x},${y})">` +
        `<g class="sq-flip ${d}">` +
        `<rect width="${tile}" height="${tile}" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>` +
        `<rect x="${tile - 15}" y="9" width="6" height="6" rx="1.5" fill="${theme.squares[3]}"/>` +
        iconMarkup +
        `<text x="${tile / 2}" y="89" text-anchor="middle" font-size="13.5" font-weight="700" fill="${theme.text}">${escapeXml(item.name)}</text>` +
        `</g>` +
        `</g>`
      );
    })
    .join('');

  const body =
    `<rect x="36" y="28" width="14" height="14" rx="3" fill="${theme.accent}"/>` +
    `<text x="60" y="41" font-size="19" font-weight="700" fill="${theme.text}">TECH STACK</text>` +
    `<text x="1244" y="41" text-anchor="end" font-size="14.5" fill="${theme.secondary}">${items.length} tools · ${cols} per row</text>` +
    `<line x1="36" y1="62" x2="1244" y2="62" stroke="${theme.border}" stroke-width="1"/>` +
    tilesMarkup;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — Tech Stack`,
    theme,
    loopSeconds: loop,
    body,
  });
}

export async function renderStatsCard(config, theme, data) {
  const W = 630;
  const H = 380;
  const loop = config.animation?.loopSeconds ?? 12;

  const metrics = [
    { label: 'Commits', value: data.stats.commits ?? 0 },
    { label: 'PRs', value: data.stats.pullRequests ?? 0 },
    { label: 'Issues', value: data.stats.issues ?? 0 },
    { label: 'Stars', value: data.stats.stars ?? 0 },
    { label: 'Repos', value: data.stats.repos ?? 0 },
  ];

  const maxBlocks = 11;
  const maxVal = Math.max(...metrics.map((m) => m.value), 1);
  const refMax = Math.max(400, maxVal * 1.15);
  const colCenters = [88, 201, 315, 429, 542];
  const baseY = 308;
  const bw = 52;
  const bh = 15;
  const stepY = 19;

  const towers = metrics
    .map((m, ci) => {
      const cx = colCenters[ci];
      const blocks =
        m.value <= 0
          ? 0
          : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / Math.log10(refMax + 1)) * maxBlocks)));

      const rects = [];
      for (let b = 0; b < blocks; b++) {
        const y = baseY - (b + 1) * stepY;
        const shadeIdx = 1 + Math.min(3, Math.floor((b / Math.max(1, maxBlocks - 1)) * 4));
        const frac = (ci * 0.12 + (b / maxBlocks) * 0.65) % 1;
        rects.push(
          `<rect class="sq-drop ${delayClass(frac)}" x="${cx - bw / 2}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${theme.squares[shadeIdx]}"/>`,
        );
      }
      if (blocks === 0) {
        const y = baseY - stepY;
        rects.push(
          `<rect x="${cx - bw / 2}" y="${y}" width="${bw}" height="${bh}" rx="3" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>`,
        );
      }

      const topY = baseY - Math.max(1, blocks) * stepY - 12;
      const numDelay = delayClass(Math.min(1, ci * 0.12 + (blocks / maxBlocks) * 0.65 + 0.08));

      return (
        `<g>` +
        rects.join('') +
        `<text class="sq-drop ${numDelay}" x="${cx}" y="${topY}" text-anchor="middle" font-size="20" font-weight="700" fill="${theme.text}">${m.value}</text>` +
        `<text x="${cx}" y="344" text-anchor="middle" font-size="16" font-weight="700" fill="${theme.secondary}">${escapeXml(m.label)}</text>` +
        `</g>`
      );
    })
    .join('');

  const body =
    `<rect x="28" y="28" width="14" height="14" rx="3" fill="${theme.accent}"/>` +
    `<text x="52" y="41" font-size="18.5" font-weight="700" fill="${theme.text}">STATS</text>` +
    sampleBadge(theme, 602, 41, data.isSample, 'log scale') +
    `<line x1="28" y1="62" x2="602" y2="62" stroke="${theme.border}" stroke-width="1"/>` +
    `<line x1="44" y1="314" x2="586" y2="314" stroke="${theme.border}" stroke-width="1"/>` +
    towers;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — GitHub Stats`,
    theme,
    loopSeconds: loop,
    body,
  });
}

function allocatePercentages(languages) {
  const sorted = [...languages].filter((l) => l.size > 0).sort((a, b) => b.size - a.size);
  if (sorted.length === 0) {
    return [{ name: 'JavaScript', pct: 100 }];
  }
  const top = sorted.slice(0, 4);
  const restSize = sorted.slice(4).reduce((s, l) => s + l.size, 0);
  const buckets = restSize > 0 ? [...top, { name: 'Other', size: restSize }] : top;

  const total = buckets.reduce((s, b) => s + b.size, 0);
  const raw = buckets.map((b) => ({ name: b.name, exact: (b.size / total) * 100 }));
  const floors = raw.map((r) => ({ ...r, pct: Math.floor(r.exact), rem: r.exact - Math.floor(r.exact) }));
  let remaining = 100 - floors.reduce((s, f) => s + f.pct, 0);
  const byRem = [...floors].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < remaining; i++) {
    byRem[i % byRem.length].pct += 1;
  }
  return floors.filter((f) => f.pct > 0);
}

export async function renderLanguagesCard(config, theme, data) {
  const W = 630;
  const H = 380;
  const loop = config.animation?.loopSeconds ?? 12;

  const allocated = allocatePercentages(data.languages ?? []);
  const palette =
    theme.mode === 'dark'
      ? [
          mixHex(theme.squares[4], '#FFFFFF', 0.25),
          theme.squares[4],
          theme.squares[3],
          theme.squares[2],
          theme.squares[1],
        ]
      : [
          theme.squares[4],
          theme.squares[3],
          mixHex(theme.squares[3], theme.squares[2], 0.52),
          theme.squares[2],
          theme.squares[1],
        ];

  const cellsColors = [];
  allocated.forEach((lang, idx) => {
    const col = palette[idx % palette.length];
    lang.color = col;
    for (let k = 0; k < lang.pct; k++) cellsColors.push(col);
  });

  const gx0 = 32;
  const gy0 = 88;
  const pitch = 25.5;
  const sq = 21.5;
  const gridSquares = [];

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = (gx0 + c * pitch).toFixed(1);
    const y = (gy0 + r * pitch).toFixed(1);
    const fill = cellsColors[i] ?? theme.squares[0];
    gridSquares.push(
      `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${theme.squares[0]}"/>` +
      `<rect class="sq-pop ${delayClass(i / 99)}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${fill}"/>`,
    );
  }

  const legend = allocated
    .map((lang, idx) => {
      const y = 114 + idx * 48;
      const d = delayClass(0.25 + idx * 0.14);
      return (
        `<g class="row-fade ${d}">` +
        `<rect x="314" y="${y - 15}" width="20" height="20" rx="4" fill="${lang.color}"/>` +
        `<text x="346" y="${y + 1}" font-size="17" font-weight="700" fill="${theme.text}">${escapeXml(lang.name)}</text>` +
        `<text x="598" y="${y + 1}" text-anchor="end" font-size="17" font-weight="700" fill="${theme.secondary}">${lang.pct}%</text>` +
        `<line x1="314" y1="${y + 18}" x2="598" y2="${y + 18}" stroke="${theme.border}" stroke-width="1" opacity="0.65"/>` +
        `</g>`
      );
    })
    .join('');

  const body =
    `<rect x="28" y="28" width="14" height="14" rx="3" fill="${theme.accent}"/>` +
    `<text x="52" y="41" font-size="18.5" font-weight="700" fill="${theme.text}">LANGUAGES</text>` +
    sampleBadge(theme, 602, 41, data.isSample, '100 squares · 1% each') +
    `<line x1="28" y1="62" x2="602" y2="62" stroke="${theme.border}" stroke-width="1"/>` +
    gridSquares.join('') +
    legend;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — Languages`,
    theme,
    loopSeconds: loop,
    body,
  });
}

export async function renderStreakCard(config, theme, data) {
  const W = 1280;
  const H = 396;
  const loop = config.animation?.loopSeconds ?? 12;
  const streak = data.streak;

  const weeks = (data.calendar?.weeks ?? []).slice(-53);
  const pitch = 22.4;
  const sq = 17.6;
  const totalGridW = weeks.length * pitch - (pitch - sq);
  const gx0 = Math.round((W - totalGridW) / 2);
  const gy0 = 104;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let lastMonth = -1;
  const monthLabels = [];
  const calRects = [];
  const streakOverlay = [];

  const longestDates = [...streak.longestSet].sort();
  const longestIndexMap = new Map(longestDates.map((d, i) => [d, i]));

  weeks.forEach((week, wi) => {
    const days = week.contributionDays ?? [];
    if (days[0]?.date) {
      const m = Number(days[0].date.split('-')[1]) - 1;
      if (m !== lastMonth && wi < weeks.length - 1) {
        lastMonth = m;
        monthLabels.push(
          `<text x="${(gx0 + wi * pitch).toFixed(1)}" y="${gy0 - 13}" font-size="13.5" fill="${theme.secondary}">${months[m]}</text>`,
        );
      }
    }

    days.forEach((day, di) => {
      const x = (gx0 + wi * pitch).toFixed(1);
      const y = (gy0 + di * pitch).toFixed(1);
      const count = day.contributionCount ?? 0;
      const lvl = count <= 0 ? 0 : Math.min(4, Math.ceil((count / streak.maxCount) * 4));
      const d = delayClass((wi / Math.max(1, weeks.length - 1)) * 0.55);

      calRects.push(
        `<rect class="sq-pop ${d}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${theme.squares[lvl]}"/>`,
      );

      if (longestIndexMap.has(day.date)) {
        const sIdx = longestIndexMap.get(day.date);
        const sFrac = 0.58 + (sIdx / Math.max(1, longestDates.length - 1)) * 0.42;
        streakOverlay.push(
          `<rect class="sq-pop ${delayClass(sFrac)}" x="${(Number(x) - 0.6).toFixed(1)}" y="${(Number(y) - 0.6).toFixed(1)}" width="${sq + 1.2}" height="${sq + 1.2}" rx="3.5" fill="${theme.accentStrong}" stroke="${theme.text}" stroke-width="1.5"/>`,
        );
      }
    });
  });

  const legendX = gx0;
  const legendY = gy0 + 7 * pitch + 20;
  const legendSquares = theme.squares
    .map(
      (col, idx) =>
        `<rect x="${legendX + 48 + idx * 20}" y="${legendY - 12}" width="15" height="15" rx="3" fill="${col}"/>`,
    )
    .join('');

  const curRange =
    streak.currentStreak.count > 0
      ? `${fmtDate(streak.currentStreak.startDate)} – ${fmtDate(streak.currentStreak.endDate)}`
      : 'No active streak';
  const longRange =
    streak.longestStreak.count > 0
      ? `${fmtDate(streak.longestStreak.startDate)} – ${fmtDate(streak.longestStreak.endDate)}`
      : '—';
  const totalRange = `${fmtDate(streak.firstDate)} – ${fmtDate(streak.lastDate)}`;

  const statW = 382;
  const statGap = 24;
  const statX0 = Math.round((W - (3 * statW + 2 * statGap)) / 2);
  const statY = 300;

  const statBoxes = [
    {
      label: 'Total Contributions',
      value: String(streak.totalContributions),
      sub: totalRange,
      color: theme.squares[3],
    },
    {
      label: 'Current Streak',
      value: `${streak.currentStreak.count} days`,
      sub: curRange,
      color: theme.squares[4],
    },
    {
      label: 'Longest Streak',
      value: `${streak.longestStreak.count} days`,
      sub: longRange,
      color: theme.accentStrong,
    },
  ]
    .map((box, idx) => {
      const x = statX0 + idx * (statW + statGap);
      const d = delayClass(0.25 + idx * 0.2);
      return (
        `<g class="row-fade ${d}" transform="translate(${x},${statY})">` +
        `<rect width="${statW}" height="72" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>` +
        `<rect x="16" y="16" width="10" height="40" rx="3" fill="${box.color}"/>` +
        `<text x="38" y="31" font-size="13.5" fill="${theme.secondary}">${escapeXml(box.label)}</text>` +
        `<text x="38" y="56" font-size="22" font-weight="700" fill="${theme.text}">${escapeXml(box.value)}</text>` +
        `<text x="${statW - 16}" y="54" text-anchor="end" font-size="12" fill="${theme.secondary}">${escapeXml(box.sub)}</text>` +
        `</g>`
      );
    })
    .join('');

  const body =
    `<rect x="36" y="28" width="14" height="14" rx="3" fill="${theme.accent}"/>` +
    `<text x="60" y="41" font-size="19" font-weight="700" fill="${theme.text}">CONTRIBUTION STREAK</text>` +
    sampleBadge(theme, 1244, 41, data.isSample, `${weeks.length} weeks`) +
    `<line x1="36" y1="62" x2="1244" y2="62" stroke="${theme.border}" stroke-width="1"/>` +
    monthLabels.join('') +
    calRects.join('') +
    streakOverlay.join('') +
    `<text x="${legendX}" y="${legendY}" font-size="13.5" fill="${theme.secondary}">Less</text>` +
    legendSquares +
    `<text x="${legendX + 156}" y="${legendY}" font-size="13.5" fill="${theme.secondary}">More</text>` +
    `<rect x="${legendX + 236}" y="${legendY - 12}" width="15" height="15" rx="3" fill="${theme.accentStrong}" stroke="${theme.text}" stroke-width="1.4"/>` +
    `<text x="${legendX + 260}" y="${legendY}" font-size="13.5" fill="${theme.secondary}">Longest streak highlight</text>` +
    statBoxes;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — Contribution Streak`,
    theme,
    loopSeconds: loop,
    body,
  });
}

export async function renderProjectsHeadingCard(config, theme) {
  const W = 1280;
  const H = 76;
  const loop = config.animation?.loopSeconds ?? 12;
  const count = (config.projects ?? []).length;

  const squares = [0, 1, 2, 3]
    .map((i) => {
      const x = 36 + (i % 2) * 11;
      const y = 26 + Math.floor(i / 2) * 11;
      return `<rect class="sq-pop ${delayClass(i / 3)}" x="${x}" y="${y}" width="9" height="9" rx="2" fill="${theme.squares[i + 1]}"/>`;
    })
    .join('');

  const body =
    squares +
    `<text x="72" y="44" font-size="19" font-weight="700" fill="${theme.text}">FEATURED PROJECTS</text>` +
    `<text x="1244" y="44" text-anchor="end" font-size="15" fill="${theme.secondary}">${count} repositories · click any card to view source</text>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — Featured Projects`,
    theme,
    loopSeconds: loop,
    body,
  });
}

export async function renderProjectCard(config, theme, project, index) {
  const W = 630;
  const H = 244;
  const loop = config.animation?.loopSeconds ?? 12;

  const descLines = wrapText(project.description, 52, 2);
  const tags = (project.tags ?? []).slice(0, 4);

  let tagX = 28;
  const tagsMarkup = tags
    .map((tag, ti) => {
      const w = Math.max(66, Math.round(tag.length * 9.2 + 24));
      const d = delayClass(0.25 + ti * 0.16);
      const out =
        `<g class="sq-pop ${d}" transform="translate(${tagX},186)">` +
        `<rect width="${w}" height="30" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1"/>` +
        `<text x="${w / 2}" y="20" text-anchor="middle" font-size="13.5" font-weight="700" fill="${theme.secondary}">${escapeXml(tag)}</text>` +
        `</g>`;
      tagX += w + 10;
      return out;
    })
    .join('');

  const cornerDots = [1, 2, 3]
    .map(
      (lvl, i) =>
        `<rect class="sq-pop ${delayClass(i * 0.25)}" x="${526 + i * 15}" y="30" width="11" height="11" rx="2.5" fill="${theme.squares[lvl]}"/>`,
    )
    .join('');

  const langDotColor = project.languageColor || theme.accent;
  const titleName = project.name;
  const titleSize = titleName.length > 26 ? 19 : 22;

  const body =
    `<rect x="28" y="28" width="16" height="16" rx="4" fill="${theme.accent}"/>` +
    `<text x="54" y="43" font-size="${titleSize}" font-weight="700" fill="${theme.text}">${escapeXml(titleName)}</text>` +
    cornerDots +
    `<text x="602" y="42" text-anchor="end" font-size="18" fill="${theme.secondary}">↗</text>` +
    `<line x1="28" y1="62" x2="602" y2="62" stroke="${theme.border}" stroke-width="1"/>` +
    descLines
      .map(
        (line, li) =>
          `<text class="row-fade ${delayClass(0.1 + li * 0.15)}" x="28" y="${96 + li * 25}" font-size="16" fill="${theme.secondary}">${escapeXml(line)}</text>`,
      )
      .join('') +
    `<rect x="28" y="152" width="14" height="14" rx="3" fill="${langDotColor}" stroke="${theme.border}" stroke-width="0.8"/>` +
    `<text x="50" y="164" font-size="16" font-weight="700" fill="${theme.text}">${escapeXml(project.language || 'Code')}</text>` +
    tagsMarkup;

  return wrapSvg({
    width: W,
    height: H,
    title: `${project.name} — Project ${index + 1}`,
    theme,
    loopSeconds: loop,
    body,
  });
}

export async function renderLinkCard(config, theme, link) {
  const W = 300;
  const H = 106;
  const loop = config.animation?.loopSeconds ?? 12;

  const icon = renderIcon(link.icon, {
    x: 15,
    y: 15,
    size: 30,
    color: theme.accentStrong,
    mode: theme.mode,
    useBrandColor: true,
  });
  const dots = [0, 1, 2]
    .map(
      (i) =>
        `<rect class="sq-pop ${delayClass(0.2 + i * 0.25)}" x="274" y="${30 + i * 16}" width="8" height="8" rx="2" fill="${theme.squares[i + 2]}"/>`,
    )
    .join('');

  const sub = String(link.sublabel || '');
  const subSize = sub.length > 17 ? 12.5 : 14;

  const body =
    `<g class="sq-pop d0" transform="translate(16,23)">` +
    `<rect width="60" height="60" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>` +
    icon +
    `</g>` +
    `<text x="90" y="48" font-size="21" font-weight="700" fill="${theme.text}">${escapeXml(link.label)}</text>` +
    `<text x="90" y="74" font-size="${subSize}" fill="${theme.secondary}">${escapeXml(sub)}</text>` +
    dots;

  return wrapSvg({
    width: W,
    height: H,
    title: `${link.label} — ${sub}`,
    theme,
    loopSeconds: loop,
    body,
  });
}

export async function renderFooterCard(config, theme) {
  const W = 1280;
  const H = 116;
  const loop = config.animation?.loopSeconds ?? 12;

  const cmd = config.footer?.command ?? 'git push origin main';
  const doneText = config.footer?.doneText ?? 'Everything up-to-date';

  const count = 28;
  const bx0 = 356;
  const by = 50;
  const pitch = 19;
  const sq = 14.5;
  const bar = [];

  for (let i = 0; i < count; i++) {
    const x = bx0 + i * pitch;
    const shade = 1 + Math.min(3, Math.floor((i / count) * 4));
    const d = delayClass((i / (count - 1)) * 0.78);
    bar.push(`<rect x="${x}" y="${by}" width="${sq}" height="${sq}" rx="3" fill="${theme.squares[0]}"/>`);
    bar.push(
      `<rect class="sq-pop ${d}" x="${x}" y="${by}" width="${sq}" height="${sq}" rx="3" fill="${theme.squares[shade]}"/>`,
    );
  }

  const body =
    `<rect x="36" y="50" width="14" height="14" rx="3" fill="${theme.accent}"/>` +
    `<text x="60" y="63" font-size="17" font-weight="700" fill="${theme.text}">$ ${escapeXml(cmd)}</text>` +
    bar.join('') +
    `<g class="row-fade ${delayClass(0.86)}" transform="translate(916,37)">` +
    `<rect width="328" height="42" rx="9" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2"/>` +
    `<rect x="16" y="15" width="12" height="12" rx="2.5" fill="${theme.accentStrong}"/>` +
    `<text x="38" y="27" font-size="16" font-weight="700" fill="${theme.text}">${escapeXml(doneText)}</text>` +
    `</g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — Footer`,
    theme,
    loopSeconds: loop,
    body,
  });
}
