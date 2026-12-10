#!/usr/bin/env python3
"""
Phase 1 Banner Generator for madhu967 (Ijji Madhu Venkat)
Generates dark.svg and light.svg + intermediate .npy truth data and verification metrics.
"""

import json
import math
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps
from scipy import ndimage
from scipy.optimize import linear_sum_assignment

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
PHOTO_PATH = Path(
    r"C:/Users/ijjij/.gemini/antigravity/brain/b54a2636-aace-478d-99cf-17ed15f2a640/.user_uploaded/media_1796904154394_9cd4565f.jpg"
)
OUT_DIR = Path(__file__).resolve().parent
ASSETS_DIR = OUT_DIR / "assets"
DATA_DIR = OUT_DIR / "data"

GRID_W, GRID_H = 300, 340
CANVAS_W, CANVAS_H = 1180, 610

# Portrait frame placement inside the 1180x610 terminal window
# Left ~38% = 448px. Inner frame x=24..436 (w=412), header at y=58..82, grid fits below.
FRAME_X, FRAME_Y = 24, 54
FRAME_W, FRAME_H = 414, 530
DOT_SCALE = 1.30
PORTRAIT_W = GRID_W * DOT_SCALE  # 390.0
PORTRAIT_H = GRID_H * DOT_SCALE  # 442.0
PORTRAIT_X = FRAME_X + (FRAME_W - PORTRAIT_W) / 2.0  # 36.0
PORTRAIT_Y = FRAME_Y + 62  # 116.0 (leaves clean room for VISUAL.MAP header)

# Timing constants
INTRO_END = 3.2
LOOP_DUR = 14.2
# Phases: Portrait 3.0s, T1 1.3s, Logo1 2.0s, T2 1.3s, Logo2 2.0s, T3 1.3s, Logo3 2.0s, T4 1.3s
T_TIMES = [0.0, 3.0, 4.3, 6.3, 7.6, 9.6, 10.9, 12.9, 14.2]
KEY_TIMES = [round(t / LOOP_DUR, 4) for t in T_TIMES]
# Exact normalized points: [0.0, 0.2113, 0.3028, 0.4437, 0.5352, 0.6761, 0.7676, 0.9085, 1.0]

N_INTRO_GROUPS = 60
N_DRIFT_BANDS = 94
N_TRAVELLERS = 900
SEED = 42

THEMES = {
    "dark": {
        "bg": "#0A101F",
        "panel_bg": "#0D1528",
        "titlebar_bg": "#0F172A",
        "border": "#1E293B",
        "chrome": "#22D3EE",
        "portrait": "#A78BFA",
        "accent": "#10B981",
        "text_primary": "#E2E8F0",
        "text_label": "#94A3B8",
        "text_leader": "#334155",
        "pill_bg": "#10B981",
        "pill_text": "#06121A",
        "live_red": "#EF4444",
    },
    "light": {
        "bg": "#F8FAFC",
        "panel_bg": "#FFFFFF",
        "titlebar_bg": "#F1F5F9",
        "border": "#CBD5E1",
        "chrome": "#0891B2",
        "portrait": "#7C3AED",
        "accent": "#10B981",
        "text_primary": "#0F172A",
        "text_label": "#475569",
        "text_leader": "#CBD5E1",
        "pill_bg": "#10B981",
        "pill_text": "#FFFFFF",
        "live_red": "#DC2626",
    },
}

INFO_ROWS = [
    ("Subject", "Ijji Madhu Venkat", False),
    ("Role", "Full Stack Developer | Aspiring AI Engineer", False),
    ("Origin", "Vijayawada, AP, India (Vuyyuru)", False),
    ("Education", "B.Tech CSE, Vishnu Inst. of Tech (2023-2027)", False),
    ("Status", "Building Projects + Learning AI + Exploring", True),
    ("ToolChain", "VS Code, Git, GitHub, Postman, Jupyter, Colab", False),
    None,  # spacer
    ("Core.Lang", "Java, JavaScript, TypeScript, Python", False),
    ("Core.Frontend", "React.js, Next.js, Tailwind, Bootstrap, Streamlit", False),
    ("Core.Backend", "Node.js, Express.js, FastAPI, REST APIs, Gemini", False),
    ("Core.Database", "MongoDB, PostgreSQL, MySQL, Firebase", False),
    ("Core.Infra", "Vercel, Cloudinary, ImageKit, Git, GitHub", False),
    None,  # spacer
    ("Grid.Mail", "ijjimadhu@gmail.com", False),
    ("Grid.Portfolio", "portfolio-ashen-rho-52.vercel.app", False),
    ("Grid.LinkedIn", "linkedin.com/in/[your-linkedin-username]", False),
    ("Grid.GitHub", "github.com/madhu967", False),
    ("Grid.Facebook", "Not provided", False),
]


# ---------------------------------------------------------------------------
# Portrait Cropping, Segmentation & Floyd-Steinberg Dithering
# ---------------------------------------------------------------------------
def crop_head_and_shoulders(img: Image.Image) -> Image.Image:
    """
    Crop photo to head + shoulders at 300:340 aspect ratio (0.8824),
    avoiding tight face crop while removing excess ceiling/sky.
    """
    w, h = img.size
    target_ar = GRID_W / GRID_H  # 0.88235
    # Photo is ~3:4 (0.75). Taking full width or slight trim gives generous head+shoulders.
    crop_w = int(round(w * 0.96))
    crop_h = int(round(crop_w / target_ar))
    if crop_h > h:
        crop_h = h
        crop_w = int(round(crop_h * target_ar))

    # Center horizontally (subject is slightly right of center? Actually centered nicely)
    left = max(0, (w - crop_w) // 2)
    # Keep headroom above hair, include shoulders/chest at bottom
    top = int(round(h * 0.08))
    if top + crop_h > h:
        top = max(0, h - crop_h)
    cropped = img.crop((left, top, left + crop_w, top + crop_h))
    return cropped.resize((GRID_W, GRID_H), Image.Resampling.LANCZOS)


def segment_subject_mask(rgb_img: Image.Image) -> np.ndarray:
    """
    Segment background out for dark mode:
    threshold on colour distance from border/background regions + luminance/color cues,
    binary closing, fill holes, keep largest connected component.
    """
    arr = np.asarray(rgb_img, dtype=np.float32)  # (H, W, 3)
    h, w, _ = arr.shape

    # Sample background pixels from top roof band & upper right sky/foliage borders
    top_strip = arr[: int(h * 0.14), :, :].reshape(-1, 3)
    right_sky = arr[int(h * 0.30) : int(h * 0.68), int(w * 0.78) :, :].reshape(-1, 3)
    left_edge = arr[int(h * 0.25) : int(h * 0.60), : int(w * 0.14), :].reshape(-1, 3)

    # Cluster-like prototypes using quantiles/medians of background patches
    bg_samples = np.vstack([
        np.median(top_strip, axis=0),
        np.percentile(top_strip, 25, axis=0),
        np.percentile(top_strip, 75, axis=0),
        np.median(right_sky, axis=0),
        np.percentile(right_sky, 20, axis=0),
        np.percentile(right_sky, 80, axis=0),
        np.median(left_edge, axis=0),
        np.percentile(left_edge, 75, axis=0),
    ])

    # Minimum Euclidean color distance to background prototypes
    diff = arr[:, :, None, :] - bg_samples[None, None, :, :]
    dist = np.sqrt(np.sum(diff ** 2, axis=3)).min(axis=2)

    # Also detect bright blue sky (B > R + 15 and brightness > 130) & green leaves (G > R + 8 and G > B + 8)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    is_sky = (b > r + 15) & (b > 125)
    is_foliage = (g > r + 10) & (g > b + 10) & (g > 75)

    # Foreground seed: color distance > 34 and not sky/foliage
    fg = (dist > 34.0) & (~is_sky) & (~is_foliage)

    # Exclude bright neutral/cool background elements (roof trim bar, bright clouds/wall)
    # outside the head/neck skin-tone area. Warm skin has r > b + 18 inside head/neck box.
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    yy, xx = np.mgrid[0:h, 0:w]
    in_face_box = (yy < h * 0.74) & (xx > w * 0.18) & (xx < w * 0.76)
    is_warm_skin = (r > b + 18) & (r > g + 6) & in_face_box
    is_bright_bg = (lum > 148) & (~is_warm_skin)
    fg = fg & (~is_bright_bg)

    # Exclude top 12% (corrugated roof above head)
    fg[: int(h * 0.12), :] = False

    # Keep dark hair/shirt reliably (low luminance in subject area, not foliage/sky)
    in_head_band = (yy > h * 0.14) & (yy < h * 0.65) & (xx > w * 0.16) & (xx < w * 0.78)
    fg = fg | ((lum < 58) & in_head_band & (~is_foliage) & (~is_sky))
    # Shirt spans lower body (below neck, exclude side wall wedges above shoulder slope)
    shoulder_y = h * 0.65 + np.abs(xx - w * 0.48) * 0.15
    fg = fg | ((lum < 72) & (yy > shoulder_y) & (~is_foliage) & (~is_sky))

    # Morphological opening first to sever thin roof-beam protrusions, then closing + largest component
    struct = ndimage.generate_binary_structure(2, 2)
    fg = ndimage.binary_opening(fg, structure=struct, iterations=4)
    fg = ndimage.binary_closing(fg, structure=struct, iterations=4)
    fg = ndimage.binary_fill_holes(fg)

    labeled, n_comp = ndimage.label(fg)
    if n_comp > 0:
        sizes = ndimage.sum(fg, labeled, range(1, n_comp + 1))
        largest_label = int(np.argmax(sizes)) + 1
        fg = labeled == largest_label

    # Smooth edges slightly then fill holes once more
    fg = ndimage.binary_closing(fg, structure=struct, iterations=2)
    fg = ndimage.binary_fill_holes(fg)
    return fg.astype(bool)


def preprocess_gray(rgb_img: Image.Image) -> np.ndarray:
    """
    Apply exact pipeline from spec:
    autocontrast(cutoff=1) + Contrast 1.3x + UnsharpMask(radius=3, percent=140).
    Returns float32 luminance in [0, 1].
    """
    gray = rgb_img.convert("L")
    gray = ImageOps.autocontrast(gray, cutoff=1)
    gray = ImageEnhance.Contrast(gray).enhance(1.3)
    gray = gray.filter(ImageFilter.UnsharpMask(radius=3, percent=140, threshold=3))
    return np.asarray(gray, dtype=np.float32) / 255.0


def floyd_steinberg_serpentine(
    tone: np.ndarray, mask: np.ndarray | None = None
) -> np.ndarray:
    """
    1-bit Floyd-Steinberg dither in serpentine order.
    tone in [0, 1] represents target dot probability (1 = dot, 0 = empty).
    If mask is provided, hard-clear error-diffusion bleed at the mask edge.
    """
    h, w = tone.shape
    buf = tone.copy()
    out = np.zeros((h, w), dtype=np.uint8)

    for y in range(h):
        xs = range(w) if (y % 2 == 0) else range(w - 1, -1, -1)
        direction = 1 if (y % 2 == 0) else -1
        for x in xs:
            if mask is not None and not mask[y, x]:
                buf[y, x] = 0.0
                continue
            old = buf[y, x]
            new = 1.0 if old >= 0.5 else 0.0
            out[y, x] = int(new)
            err = old - new

            # Serpentine Floyd-Steinberg weights:
            # forward: 7/16, next row: (-dir, 3/16), (0, 5/16), (+dir, 1/16)
            nx = x + direction
            if 0 <= nx < w and (mask is None or mask[y, nx]):
                buf[y, nx] += err * (7.0 / 16.0)
            if y + 1 < h:
                px = x - direction
                if 0 <= px < w and (mask is None or mask[y + 1, px]):
                    buf[y + 1, px] += err * (3.0 / 16.0)
                if mask is None or mask[y + 1, x]:
                    buf[y + 1, x] += err * (5.0 / 16.0)
                if 0 <= nx < w and (mask is None or mask[y + 1, nx]):
                    buf[y + 1, nx] += err * (1.0 / 16.0)

    if mask is not None:
        out[~mask] = 0
    return out


# ---------------------------------------------------------------------------
# Logo Tracing & Traveller Optimal Transport
# ---------------------------------------------------------------------------
def build_traced_logo_masks() -> list[tuple[str, np.ndarray]]:
    """
    Rasterize 3 high-precision traced developer logos on 300x340 at 4x supersampling:
    1) </> Code Glyph (Full Stack)
    2) React Atom (Frontend / UI)
    3) Vercel Triangle (Cloud & Deployment)
    """
    ss = 4
    W, H = GRID_W * ss, GRID_H * ss
    cx, cy = W // 2, H // 2
    masks = []

    # --- Logo 1: </> Code Glyph (exact geometric trace) ---
    im1 = Image.new("L", (W, H), 0)
    d1 = ImageDraw.Draw(im1)
    sw = int(round(22 * ss))
    # Left chevron '<'
    d1.line(
        [(cx - 58 * ss, cy - 58 * ss), (cx - 112 * ss, cy), (cx - 58 * ss, cy + 58 * ss)],
        fill=255,
        width=sw,
        joint="curve",
    )
    # Right chevron '>'
    d1.line(
        [(cx + 58 * ss, cy - 58 * ss), (cx + 112 * ss, cy), (cx + 58 * ss, cy + 58 * ss)],
        fill=255,
        width=sw,
        joint="curve",
    )
    # Center slash '/'
    d1.line(
        [(cx + 26 * ss, cy - 76 * ss), (cx - 26 * ss, cy + 76 * ss)],
        fill=255,
        width=sw,
    )
    im1 = im1.resize((GRID_W, GRID_H), Image.Resampling.BILINEAR)
    masks.append(("code_glyph", np.asarray(im1) > 127))

    # --- Logo 2: React Atom (3 rotated ellipses + nucleus) ---
    im2 = Image.new("L", (W, H), 0)
    rx, ry = 114 * ss, 44 * ss
    ring_w = int(round(13 * ss))
    for angle in (0, 60, -60):
        layer = Image.new("L", (W, H), 0)
        dl = ImageDraw.Draw(layer)
        dl.ellipse(
            [cx - rx, cy - ry, cx + rx, cy + ry], outline=255, width=ring_w
        )
        rot = layer.rotate(angle, resample=Image.Resampling.BILINEAR)
        im2 = Image.fromarray(np.maximum(np.asarray(im2), np.asarray(rot)))
    d2 = ImageDraw.Draw(im2)
    r_core = 21 * ss
    d2.ellipse([cx - r_core, cy - r_core, cx + r_core, cy + r_core], fill=255)
    im2 = im2.resize((GRID_W, GRID_H), Image.Resampling.BILINEAR)
    masks.append(("react_atom", np.asarray(im2) > 127))

    # --- Logo 3: Vercel Triangle (Simple Icons exact proportions: M12 1L24 22H0Z) ---
    im3 = Image.new("L", (W, H), 0)
    d3 = ImageDraw.Draw(im3)
    tri_w = 224 * ss
    tri_h = int(round(tri_w * (21.0 / 24.0)))
    top_y = cy - tri_h // 2 - 4 * ss
    bot_y = top_y + tri_h
    d3.polygon(
        [(cx, top_y), (cx + tri_w // 2, bot_y), (cx - tri_w // 2, bot_y)],
        fill=255,
    )
    im3 = im3.resize((GRID_W, GRID_H), Image.Resampling.BILINEAR)
    masks.append(("vercel_triangle", np.asarray(im3) > 127))

    return masks


def sample_points_from_mask(
    mask: np.ndarray, n_pts: int, rng: np.random.Generator
) -> np.ndarray:
    """
    Sample n_pts (x, y) coordinates uniformly across a binary mask using
    stratified spatial ordering so dots cover the silhouette evenly.
    """
    ys, xs = np.where(mask)
    pts = np.column_stack([xs, ys]).astype(np.float32)
    if len(pts) < n_pts:
        idx = rng.choice(len(pts), size=n_pts, replace=True)
        return pts[idx]

    # Spatial jittered sort + uniform stride gives blue-noise-like even coverage
    # Sort by quantized Hilbert-like / serpentine block order to sample evenly
    order = np.lexsort((pts[:, 0] // 4 + rng.uniform(-0.4, 0.4, len(pts)), pts[:, 1] // 4))
    sel = np.linspace(0, len(order) - 1, n_pts, dtype=int)
    chosen = pts[order[sel]]
    return chosen


def match_optimal_transport(src: np.ndarray, dst: np.ndarray) -> np.ndarray:
    """Reorder dst to minimize total squared Euclidean travel distance from src."""
    diff = src[:, None, :] - dst[None, :, :]
    cost = np.sum(diff * diff, axis=2)
    _, col_ind = linear_sum_assignment(cost)
    return dst[col_ind]


# ---------------------------------------------------------------------------
# Grouping, Metrics & SVG Path Encoding
# ---------------------------------------------------------------------------
def build_intro_groups(
    dots_xy: np.ndarray, n_groups: int, rng: np.random.Generator
) -> tuple[np.ndarray, float]:
    """
    Assign each portrait dot randomly to one of ~60 interleaved groups.
    Returns (group_ids, evenness_metric).
    """
    gids = rng.integers(0, n_groups, size=len(dots_xy))
    # Evenness metric: mean std/mean of spatial cell density across groups (0.05 good, ~0.7 patchy)
    bx = np.clip((dots_xy[:, 0] // (GRID_W / 4)).astype(int), 0, 3)
    by = np.clip((dots_xy[:, 1] // (GRID_H / 4)).astype(int), 0, 3)
    quad = by * 4 + bx
    global_counts = np.bincount(quad, minlength=16).astype(np.float64)
    global_dist = global_counts / np.maximum(global_counts.sum(), 1.0)

    tv_dists = []
    for g in range(n_groups):
        c = np.bincount(quad[gids == g], minlength=16).astype(np.float64)
        if c.sum() > 0:
            p = c / c.sum()
            tv_dists.append(0.5 * np.abs(p - global_dist).sum())
    evenness = float(np.mean(tv_dists))
    return gids, evenness


def build_drift_bands(
    dots_xy: np.ndarray,
    centroid: np.ndarray,
    n_bands: int,
    rng: np.random.Generator,
) -> tuple[np.ndarray, np.ndarray, float]:
    """
    Group dots into ~94 drift bands by adding per-dot Gaussian noise (sigma ~4 in drift space,
    equivalent to ~9.5px in spatial coords) BEFORE quantizing drift vectors so boundaries
    are organic rather than a square grid.
    Returns (band_ids, band_translations_in_grid_units, straight_boundary_metric).
    """
    # Drift vector toward first logo's centroid (~42%) + per-dot noise sigma=4.0 in drift space
    drift_vec = 0.42 * (centroid[None, :] - dots_xy.astype(np.float32))
    noisy_drift = drift_vec + rng.normal(0.0, 4.0, size=drift_vec.shape).astype(np.float32)

    # Quantize noisy_drift into ~94 organic clusters via k-means
    idx = np.linspace(0, len(noisy_drift) - 1, n_bands, dtype=int)
    centers = noisy_drift[idx].copy()
    for _ in range(12):
        d2 = np.sum((noisy_drift[:, None, :] - centers[None, :, :]) ** 2, axis=2)
        labels = np.argmin(d2, axis=1)
        for k in range(n_bands):
            m = labels == k
            if np.any(m):
                centers[k] = noisy_drift[m].mean(axis=0)

    # Compute each band's translation (~42% toward first logo's centroid)
    band_shifts = np.zeros((n_bands, 2), dtype=np.float32)
    for k in range(n_bands):
        m = labels == k
        if np.any(m):
            band_center = dots_xy[m].mean(axis=0)
            band_shifts[k] = 0.42 * (centroid - band_center)

    # Straight-boundary metric:
    # Measure fraction of boundary edges that form coherent axis-aligned straight cuts
    # (same band on side A and same other band on side B across consecutive pixels)
    grid_lbl = np.full((GRID_H, GRID_W), -1, dtype=np.int32)
    grid_lbl[dots_xy[:, 1], dots_xy[:, 0]] = labels

    h_diff = (grid_lbl[:, :-1] != grid_lbl[:, 1:]) & (grid_lbl[:, :-1] >= 0) & (grid_lbl[:, 1:] >= 0)
    v_diff = (grid_lbl[:-1, :] != grid_lbl[1:, :]) & (grid_lbl[:-1, :] >= 0) & (grid_lbl[1:, :] >= 0)

    h_aligned = (
        h_diff[:-1, :]
        & h_diff[1:, :]
        & (grid_lbl[:-1, :-1] == grid_lbl[1:, :-1])
        & (grid_lbl[:-1, 1:] == grid_lbl[1:, 1:])
    )
    v_aligned = (
        v_diff[:, :-1]
        & v_diff[:, 1:]
        & (grid_lbl[:-1, :-1] == grid_lbl[:-1, 1:])
        & (grid_lbl[1:, :-1] == grid_lbl[1:, 1:])
    )

    total_edges = int(h_diff.sum() + v_diff.sum())
    straight_metric = float((h_aligned.sum() + v_aligned.sum()) / total_edges) if total_edges > 0 else 0.0

    return labels, band_shifts, straight_metric


def encode_runs_path(dots_xy: np.ndarray) -> str:
    """
    Encode a set of (x, y) integer grid pixels as compact horizontal <path> runs.
    """
    if len(dots_xy) == 0:
        return ""
    # Sort by y then x
    order = np.lexsort((dots_xy[:, 0], dots_xy[:, 1]))
    pts = dots_xy[order]
    parts = []
    cur_y = int(pts[0, 1])
    run_x = int(pts[0, 0])
    run_len = 1

    for i in range(1, len(pts)):
        x, y = int(pts[i, 0]), int(pts[i, 1])
        if y == cur_y and x == run_x + run_len:
            run_len += 1
        else:
            parts.append(f"M{run_x} {cur_y}h{run_len}v1h-{run_len}z")
            cur_y = y
            run_x = x
            run_len = 1
    parts.append(f"M{run_x} {cur_y}h{run_len}v1h-{run_len}z")
    return "".join(parts)


# ---------------------------------------------------------------------------
# Info Panel with Dotted Leaders & textLength Locking
# ---------------------------------------------------------------------------
def build_info_panel_svg(theme: dict) -> str:
    panel_x = FRAME_X + FRAME_W + 18  # 456
    panel_y = FRAME_Y                 # 54
    panel_w = CANVAS_W - panel_x - 24 # 700
    panel_h = FRAME_H                 # 530

    pad_x = 24
    inner_x = panel_x + pad_x         # 480
    inner_w = panel_w - 2 * pad_x     # 652
    row_char_budget = 77              # inner_w (652) / ~8.47px per char at font-size 14 monospace

    lines = []
    # Panel container
    lines.append(
        f'<rect x="{panel_x}" y="{panel_y}" width="{panel_w}" height="{panel_h}" rx="8" '
        f'fill="{theme["panel_bg"]}" stroke="{theme["border"]}" stroke-width="1.2"/>'
    )
    # Header divider
    hdr_y = panel_y + 38
    lines.append(
        f'<line x1="{panel_x}" y1="{hdr_y}" x2="{panel_x + panel_w}" y2="{hdr_y}" '
        f'stroke="{theme["border"]}" stroke-width="1"/>'
    )
    # SYSTEM.INFO header (font-size 13)
    lines.append(
        f'<text x="{inner_x}" y="{panel_y + 24}" font-size="13" font-weight="700" '
        f'letter-spacing="1.5" fill="{theme["chrome"]}">SYSTEM.INFO</text>'
    )

    # Pulsing red LIVE badge (font-size 12) + handle pill (font-size 14) on right of header
    pill_w = 104
    pill_h = 24
    pill_x = panel_x + panel_w - pad_x - pill_w
    pill_y = panel_y + 7
    lines.append(
        f'<rect x="{pill_x}" y="{pill_y}" width="{pill_w}" height="{pill_h}" rx="12" fill="{theme["pill_bg"]}"/>'
    )
    lines.append(
        f'<text x="{pill_x + pill_w / 2}" y="{pill_y + 17}" font-size="14" font-weight="700" '
        f'text-anchor="middle" fill="{theme["pill_text"]}">@madhu967</text>'
    )

    live_x = pill_x - 74
    live_y = panel_y + 7
    lines.append(
        f'<rect x="{live_x}" y="{live_y}" width="62" height="24" rx="4" '
        f'fill="{theme["live_red"]}" fill-opacity="0.14" stroke="{theme["live_red"]}" stroke-width="1"/>'
    )
    lines.append(
        f'<circle cx="{live_x + 14}" cy="{live_y + 12}" r="4" fill="{theme["live_red"]}">'
        f'<animate attributeName="opacity" values="1;0.25;1" dur="1.4s" repeatCount="indefinite"/>'
        f'</circle>'
    )
    lines.append(
        f'<text x="{live_x + 24}" y="{live_y + 16}" font-size="12" font-weight="700" '
        f'letter-spacing="1" fill="{theme["live_red"]}">LIVE</text>'
    )

    # Rows at font-size 14, spacing 23px
    y = hdr_y + 30
    for item in INFO_ROWS:
        if item is None:
            y += 12
            continue
        label, value, is_accent = item
        dots_count = max(3, row_char_budget - len(label) - len(value) - 2)
        leader = " " + ("." * dots_count) + " "
        val_fill = theme["accent"] if is_accent else theme["text_primary"]

        # Lock every row with textLength + lengthAdjust="spacingAndGlyphs"
        lines.append(
            f'<text x="{inner_x}" y="{y}" font-size="14" textLength="{inner_w}" '
            f'lengthAdjust="spacingAndGlyphs" xml:space="preserve">'
            f'<tspan fill="{theme["text_label"]}">{escape_xml(label)}</tspan>'
            f'<tspan fill="{theme["text_leader"]}">{leader}</tspan>'
            f'<tspan fill="{val_fill}" font-weight="600">{escape_xml(value)}</tspan>'
            f'</text>'
        )
        y += 23

    return "\n  ".join(lines)


def escape_xml(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


# ---------------------------------------------------------------------------
# Full SVG Assembly
# ---------------------------------------------------------------------------
def build_svg(
    mode: str,
    dots_xy: np.ndarray,
    intro_gids: np.ndarray,
    drift_bids: np.ndarray,
    band_shifts: np.ndarray,
    paths_seq: np.ndarray,
) -> str:
    theme = THEMES[mode]
    kt_str = ";".join(str(k) for k in KEY_TIMES)
    # Traveller opacity: hidden (0) during portrait hold, visible (1) across logos, back to 0
    trav_kt = f"0;{KEY_TIMES[1]};{round(KEY_TIMES[1] + 0.015, 4)};{KEY_TIMES[2]};{KEY_TIMES[7]};1"
    trav_op = "0;0;0;1;1;0"

    # Build Intro Layer (~60 interleaved random groups, staggered over 0..2.0s, fade to 0 at 3.2s)
    intro_groups_svg = []
    for g in range(N_INTRO_GROUPS):
        mask_g = intro_gids == g
        d_path = encode_runs_path(dots_xy[mask_g])
        if not d_path:
            continue
        begin_t = round((g / max(1, N_INTRO_GROUPS - 1)) * 1.95, 3)
        intro_groups_svg.append(
            f'<g opacity="0">'
            f'<animate attributeName="opacity" from="0" to="1" begin="{begin_t}s" dur="0.55s" fill="freeze"/>'
            f'<path d="{d_path}"/>'
            f'</g>'
        )

    # Build Loop Portrait Drift Layer (~94 drift bands)
    drift_groups_svg = []
    # Drift keyTimes: hold portrait [0 .. t1], drift out [t1 .. t2], stay faded [t2 .. t7], return [t7 .. 1]
    drift_kt = f"0;{KEY_TIMES[1]};{KEY_TIMES[2]};{KEY_TIMES[7]};1"
    for b in range(N_DRIFT_BANDS):
        mask_b = drift_bids == b
        d_path = encode_runs_path(dots_xy[mask_b])
        if not d_path:
            continue
        sx, sy = round(float(band_shifts[b, 0]), 2), round(float(band_shifts[b, 1]), 2)
        drift_groups_svg.append(
            f'<g>'
            f'<animateTransform attributeName="transform" type="translate" '
            f'values="0 0;0 0;{sx} {sy};{sx} {sy};0 0" '
            f'keyTimes="{drift_kt}" begin="{INTRO_END}s" dur="{LOOP_DUR}s" repeatCount="indefinite"/>'
            f'<animate attributeName="opacity" values="1;1;0;0;1" '
            f'keyTimes="{drift_kt}" begin="{INTRO_END}s" dur="{LOOP_DUR}s" repeatCount="indefinite"/>'
            f'<path d="{d_path}"/>'
            f'</g>'
        )

    # Build Travellers Layer (~900 dots morphing between portrait-start -> logo1 -> logo2 -> logo3 -> portrait-start)
    # paths_seq shape: (5, N_TRAVELLERS, 2) for [P_start, L1, L2, L3, P_start]
    # Keyframes align with:
    # 0(P) -> t1(P) -> t2(L1) -> t3(L1) -> t4(L2) -> t5(L2) -> t6(L3) -> t7(L3) -> 1(P)
    trav_svg = []
    for i in range(N_TRAVELLERS):
        pts = paths_seq[:, i, :]
        # pts indices: 0=P, 1=L1, 2=L2, 3=L3, 4=P
        coords = [
            f"{pts[0,0]:.1f} {pts[0,1]:.1f}",
            f"{pts[0,0]:.1f} {pts[0,1]:.1f}",
            f"{pts[1,0]:.1f} {pts[1,1]:.1f}",
            f"{pts[1,0]:.1f} {pts[1,1]:.1f}",
            f"{pts[2,0]:.1f} {pts[2,1]:.1f}",
            f"{pts[2,0]:.1f} {pts[2,1]:.1f}",
            f"{pts[3,0]:.1f} {pts[3,1]:.1f}",
            f"{pts[3,0]:.1f} {pts[3,1]:.1f}",
            f"{pts[4,0]:.1f} {pts[4,1]:.1f}",
        ]
        vals = ";".join(coords)
        trav_svg.append(
            f'<rect x="-0.9" y="-0.9" width="1.8" height="1.8" transform="translate({coords[0]})">'
            f'<animateTransform attributeName="transform" type="translate" values="{vals}" '
            f'keyTimes="{kt_str}" begin="{INTRO_END}s" dur="{LOOP_DUR}s" repeatCount="indefinite"/>'
            f'</rect>'
        )

    info_panel_svg = build_info_panel_svg(theme)

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CANVAS_W} {CANVAS_H}" width="{CANVAS_W}" height="{CANVAS_H}" role="img" aria-label="Ijji Madhu Venkat animated terminal profile banner ({mode} mode)">
  <style>
    text {{ font-family: ui-monospace, "Cascadia Mono", "Fira Code", "JetBrains Mono", Consolas, monospace; }}
  </style>

  <!-- Outer Terminal Window -->
  <rect x="1" y="1" width="{CANVAS_W - 2}" height="{CANVAS_H - 2}" rx="12" fill="{theme["bg"]}" stroke="{theme["border"]}" stroke-width="1.5"/>

  <!-- Titlebar -->
  <path d="M1 13a12 12 0 0 1 12-12h{CANVAS_W - 26}a12 12 0 0 1 12 12v29H1Z" fill="{theme["titlebar_bg"]}"/>
  <line x1="1" y1="42" x2="{CANVAS_W - 1}" y2="42" stroke="{theme["border"]}" stroke-width="1"/>
  <circle cx="24" cy="21" r="6" fill="#EF4444"/>
  <circle cx="44" cy="21" r="6" fill="#F59E0B"/>
  <circle cx="64" cy="21" r="6" fill="#10B981"/>
  <text x="{CANVAS_W / 2}" y="26" font-size="13" font-weight="600" text-anchor="middle" fill="{theme["text_label"]}">profile.sh --live</text>

  <!-- Left Panel: VISUAL.MAP -->
  <rect x="{FRAME_X}" y="{FRAME_Y}" width="{FRAME_W}" height="{FRAME_H}" rx="8" fill="{theme["panel_bg"]}" stroke="{theme["border"]}" stroke-width="1.2"/>
  <line x1="{FRAME_X}" y1="{FRAME_Y + 38}" x2="{FRAME_X + FRAME_W}" y2="{FRAME_Y + 38}" stroke="{theme["border"]}" stroke-width="1"/>
  <text x="{FRAME_X + 18}" y="{FRAME_Y + 24}" font-size="13" font-weight="700" letter-spacing="1.5" fill="{theme["chrome"]}">VISUAL.MAP</text>
  <text x="{FRAME_X + FRAME_W - 18}" y="{FRAME_Y + 24}" font-size="12" text-anchor="end" fill="{theme["text_label"]}">300x340 · 1-bit FS</text>

  <!-- Portrait & Morphing Canvas -->
  <g transform="translate({PORTRAIT_X:.1f}, {PORTRAIT_Y:.1f}) scale({DOT_SCALE:.2f})" fill="{theme["portrait"]}" shape-rendering="crispEdges">
    <!-- Layer A: Intro (~60 interleaved random groups, fades out when loop starts at {INTRO_END}s) -->
    <g id="intro-layer" opacity="1">
      <set attributeName="opacity" to="0" begin="{INTRO_END}s" fill="freeze"/>
      {"".join(intro_groups_svg)}
    </g>

    <!-- Layer B: Loop Portrait Drift (~94 organic drift bands, hidden until {INTRO_END}s) -->
    <g id="drift-layer" opacity="0">
      <set attributeName="opacity" to="1" begin="{INTRO_END}s" fill="freeze"/>
      {"".join(drift_groups_svg)}
    </g>

    <!-- Layer C: Travellers (~900 optimal-transport morphing dots, hidden during portrait hold) -->
    <g id="travellers-layer" opacity="0">
      <animate attributeName="opacity" values="{trav_op}" keyTimes="{trav_kt}" begin="{INTRO_END}s" dur="{LOOP_DUR}s" repeatCount="indefinite"/>
      {"".join(trav_svg)}
    </g>
  </g>

  <!-- Right Panel: SYSTEM.INFO -->
  {info_panel_svg}
</svg>
'''
    return svg


# ---------------------------------------------------------------------------
# Main Pipeline
# ---------------------------------------------------------------------------
def main() -> None:
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(SEED)

    raw = ImageOps.exif_transpose(Image.open(PHOTO_PATH)).convert("RGB")
    cropped = crop_head_and_shoulders(raw)
    cropped.save(DATA_DIR / "cropped_300x340.png")

    fg_mask = segment_subject_mask(cropped)
    lum = preprocess_gray(cropped)

    # Save diagnostic mask preview
    mask_vis = Image.fromarray((fg_mask.astype(np.uint8) * 255))
    mask_vis.save(DATA_DIR / "fg_mask.png")

    # Dark mode: dots draw lit subject on dark panel, background masked out
    # Slight lift on darkest tones? Keep linear lum masked to fg so facial highlights & glasses shine!
    dark_tone = np.where(fg_mask, lum, 0.0)
    dark_bitmap = floyd_steinberg_serpentine(dark_tone, mask=fg_mask)

    # Light mode: keep background, dots draw dark parts of photo (gamma + scale keeps ~1MB & crisp texture)
    light_tone = ((1.0 - lum) ** 1.18) * 0.62
    light_bitmap = floyd_steinberg_serpentine(light_tone, mask=None)

    # Save bitmaps & .npy source of truth
    np.save(DATA_DIR / "fg_mask.npy", fg_mask)
    np.save(DATA_DIR / "dark_bitmap.npy", dark_bitmap)
    np.save(DATA_DIR / "light_bitmap.npy", light_bitmap)

    # Also save 1-bit PNG previews for fast visual/correlation inspection
    Image.fromarray((dark_bitmap * 255).astype(np.uint8)).save(DATA_DIR / "dark_dither_preview.png")
    Image.fromarray(((1 - light_bitmap) * 255).astype(np.uint8)).save(DATA_DIR / "light_dither_preview.png")

    # Build traced logos
    logo_masks = build_traced_logo_masks()
    logo_pts = []
    for name, lmask in logo_masks:
        pts = sample_points_from_mask(lmask, N_TRAVELLERS, rng)
        logo_pts.append((name, pts, lmask))
        Image.fromarray((lmask.astype(np.uint8) * 255)).save(DATA_DIR / f"logo_{name}.png")

    logo1_centroid = logo_pts[0][1].mean(axis=0)

    metrics = {}
    for mode, bitmap in [("dark", dark_bitmap), ("light", light_bitmap)]:
        ys, xs = np.where(bitmap > 0)
        dots_xy = np.column_stack([xs, ys]).astype(np.int32)

        intro_gids, evenness = build_intro_groups(dots_xy, N_INTRO_GROUPS, rng)
        drift_bids, band_shifts, straight_metric = build_drift_bands(
            dots_xy, logo1_centroid, N_DRIFT_BANDS, rng
        )

        # Sample N_TRAVELLERS starting points from this portrait's dots, then OT-match chain
        p_start = sample_points_from_mask(bitmap > 0, N_TRAVELLERS, rng)
        l1 = match_optimal_transport(p_start, logo_pts[0][1])
        l2 = match_optimal_transport(l1, logo_pts[1][1])
        l3 = match_optimal_transport(l2, logo_pts[2][1])
        paths_seq = np.stack([p_start, l1, l2, l3, p_start], axis=0)

        np.save(DATA_DIR / f"{mode}_dots_xy.npy", dots_xy)
        np.save(DATA_DIR / f"{mode}_intro_gids.npy", intro_gids)
        np.save(DATA_DIR / f"{mode}_drift_bids.npy", drift_bids)
        np.save(DATA_DIR / f"{mode}_band_shifts.npy", band_shifts)
        np.save(DATA_DIR / f"{mode}_travellers.npy", paths_seq)

        svg_str = build_svg(mode, dots_xy, intro_gids, drift_bids, band_shifts, paths_seq)
        out_path = ASSETS_DIR / f"{mode}.svg"
        out_path.write_text(svg_str, encoding="utf-8")

        # Measurements
        ink_cov = float(bitmap.mean())
        fg_ink_cov = float(bitmap[fg_mask].mean()) if mode == "dark" else ink_cov
        ot_dists = [
            float(np.linalg.norm(l1 - p_start, axis=1).mean()),
            float(np.linalg.norm(l2 - l1, axis=1).mean()),
            float(np.linalg.norm(l3 - l2, axis=1).mean()),
            float(np.linalg.norm(p_start - l3, axis=1).mean()),
        ]
        metrics[mode] = {
            "dot_count": int(len(dots_xy)),
            "ink_coverage": round(ink_cov, 4),
            "fg_ink_coverage": round(fg_ink_cov, 4),
            "intro_evenness": round(evenness, 4),
            "drift_straight_boundary": round(straight_metric, 4),
            "ot_mean_step_px": [round(d, 2) for d in ot_dists],
            "svg_bytes": out_path.stat().st_size,
            "svg_kb": round(out_path.stat().st_size / 1024.0, 1),
        }

    (DATA_DIR / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
