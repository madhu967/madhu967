const DEFAULT_LIGHT = {
  card: '#F6F8FA',
  border: '#D0D7DE',
  text: '#1F2328',
  secondary: '#656D76',
  squares: ['#EAEFF5', '#B8B8E6', '#5252A8', '#1A1A6B', '#020224'],
};

const DEFAULT_DARK = {
  card: '#000000',
  border: '#262626',
  text: '#FBF3EC',
  secondary: '#A98F8B',
  squares: ['#111111', '#020224', '#0D0D52', '#1C1C8C', '#3333BD'],
};

function parseHex(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex([r, g, b]) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function mixHex(hexA, hexB, t) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  return toHex([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]);
}

/**
 * Builds 7 shades from the theme's 4 active accent levels (squares[1..4]).
 * Returns shades ordered from darkest feature (index 0: hair/eyes/shadows)
 * to brightest feature (index 6: bright skin highlights).
 * Between light and dark modes, the ramp direction flips relative to the card
 * background so the portrait always reads naturally as a face.
 */
function buildPortraitShades(squares, mode) {
  const stops =
    mode === 'dark'
      ? [
          mixHex(squares[1], squares[2], 0.35),
          squares[2],
          squares[3],
          mixHex(squares[4], '#FFFFFF', 0.16),
        ]
      : [
          mixHex(squares[1], '#FFFFFF', 0.12),
          squares[2],
          squares[3],
          mixHex(squares[4], '#000000', 0.08),
        ];
  const ramp = [];
  for (let i = 0; i < 7; i++) {
    const pos = (i / 6) * (stops.length - 1);
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const next = Math.min(stops.length - 1, idx + 1);
    ramp.push(mixHex(stops[idx], stops[next], frac));
  }
  return mode === 'light' ? ramp.reverse() : ramp;
}

export function getTheme(config, mode) {
  const fallback = mode === 'dark' ? DEFAULT_DARK : DEFAULT_LIGHT;
  const custom = config?.colors?.[mode] ?? {};
  const squares =
    Array.isArray(custom.squares) && custom.squares.length === 5
      ? custom.squares
      : fallback.squares;

  return {
    mode,
    card: custom.card ?? fallback.card,
    border: custom.border ?? fallback.border,
    text: custom.text ?? fallback.text,
    secondary: custom.secondary ?? fallback.secondary,
    squares,
    accent: mode === 'dark' ? squares[4] : squares[3],
    accentStrong: mode === 'dark' ? squares[4] : squares[4],
    portraitShades: buildPortraitShades(squares, mode),
  };
}

export function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates delay classes (.d0 .. .dN) and calm, non-flashing entrance animations.
 * Elements are visible from frame 0 (no opacity:0 blank flash, no strobing, no loop)
 * and settle smoothly into place once on load.
 */
export function buildBaseStyles({ fontCss, delaySteps = 24, maxDelaySec = 0.45 }) {
  const stepMs = Math.round((maxDelaySec * 1000) / Math.max(1, delaySteps - 1));
  const delayRules = [];
  for (let i = 0; i < delaySteps; i++) {
    delayRules.push(`.d${i}{animation-delay:${i * stepMs}ms}`);
  }

  return `${fontCss}
  *{font-family:'JetBrains Mono',monospace;box-sizing:border-box}
  text{font-family:'JetBrains Mono',monospace}
  .sq-pop{transform-box:fill-box;transform-origin:center;animation:sqPop 0.38s ease-out 1 both}
  .sq-flip{transform-box:fill-box;transform-origin:center;animation:sqFlip 0.38s ease-out 1 both}
  .sq-drop{transform-box:fill-box;transform-origin:center;animation:sqDrop 0.4s ease-out 1 both}
  .row-fade{transform-box:fill-box;transform-origin:left center;animation:rowFade 0.38s ease-out 1 both}
  @keyframes sqPop{
    0%{opacity:0.55;transform:scale(0.92)}
    100%{opacity:1;transform:scale(1)}
  }
  @keyframes sqFlip{
    0%{opacity:0.55;transform:scale(0.94)}
    100%{opacity:1;transform:scale(1)}
  }
  @keyframes sqDrop{
    0%{opacity:0.55;transform:translateY(-8px)}
    100%{opacity:1;transform:translateY(0)}
  }
  @keyframes rowFade{
    0%{opacity:0.55;transform:translateX(-6px)}
    100%{opacity:1;transform:translateX(0)}
  }
  ${delayRules.join('')}
  @media (prefers-reduced-motion:reduce){
    *{animation:none!important;transition:none!important;opacity:1!important;transform:none!important}
  }`;
}

export function delayClass(fraction, delaySteps = 24) {
  const clamped = Math.max(0, Math.min(1, fraction));
  return `d${Math.round(clamped * (delaySteps - 1))}`;
}
