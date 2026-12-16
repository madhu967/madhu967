import * as simpleIcons from 'simple-icons';

function toExportName(slug) {
  const clean = String(slug || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (!clean) return '';
  return 'si' + clean[0].toUpperCase() + clean.slice(1);
}

function hexLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

// Adjusts brand colors when pure black/white icons would blend into the tile background
function resolveBrandColor(hex, mode, fallbackColor) {
  if (!hex) return fallbackColor;
  const full = hex.startsWith('#') ? hex : `#${hex}`;
  const lum = hexLuminance(full);
  if (mode === 'dark' && lum < 55) return '#FBF3EC';
  if (mode === 'light' && lum > 225) return '#1E0B0C';
  return full;
}

const LINE_ICONS = {
  linkedin: {
    hex: '0A66C2',
    elements:
      '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>' +
      '<line x1="8" y1="11" x2="8" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>' +
      '<rect x="7" y="7" width="2" height="2" fill="currentColor"/>' +
      '<path d="M12 17v-6m0 2c0-1.6 1.2-2.5 2.6-2.5 1.5 0 2.4 1 2.4 2.7V17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>',
  },
  vscode: {
    hex: '007ACC',
    elements:
      '<path d="M17 3l4 2v14l-4 2-8-6.5L5 18l-2-1.5v-9L5 6l4 3.5L17 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<line x1="17" y1="3" x2="17" y2="21" stroke="currentColor" stroke-width="1.8"/>',
  },
  terminal: {
    hex: null,
    elements:
      '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>' +
      '<polyline points="7,9 11,12 7,15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>' +
      '<line x1="13" y1="15" x2="17" y2="15" stroke="currentColor" stroke-width="2" stroke-linecap="square"/>',
  },
};

export function renderIcon(slug, { x = 0, y = 0, size = 24, color = '#FFFFFF', mode = 'dark', useBrandColor = true } = {}) {
  const key = toExportName(slug);
  const si = simpleIcons[key];
  const scale = size / 24;

  if (si && si.path) {
    const fill = useBrandColor ? resolveBrandColor(si.hex, mode, color) : color;
    return `<g transform="translate(${x},${y}) scale(${scale.toFixed(4)})"><path d="${si.path}" fill="${fill}"/></g>`;
  }

  const line = LINE_ICONS[String(slug || '').toLowerCase()] ?? LINE_ICONS.terminal;
  const strokeColor = useBrandColor && line.hex ? resolveBrandColor(line.hex, mode, color) : color;
  return `<g transform="translate(${x},${y}) scale(${scale.toFixed(4)})" color="${strokeColor}">${line.elements}</g>`;
}
