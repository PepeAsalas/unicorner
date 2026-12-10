#!/usr/bin/env python3
"""Turn a "pixel-art looking" picture (ChatGPT, a resized sprite) into real pixel art.

AI pictures only look pixelated: the "pixels" are uneven, their edges are blurred, and every flat area is
dozens of slightly different colours. This finds the grid the picture is pretending to have, takes one clean colour
per cell (from the middle of the cell, away from the blurry edges), cuts the palette down, and removes stray pixels.
Out come the true tiny sprite and a crisp upscale.

usage: python3 scripts/pixelize.py in.png out.png [--cell N] [--colors 16] [--palette site] [--scale N] [--small out-small.png]
  --cell     the size of one "pixel" in the input; found automatically when left out
  --colors   how many colours to keep (default 16)
  --palette  'site' snaps every colour to the nearest of the site's colours (PALETTE.md) instead of choosing its own
  --scale    upscale of the output (default: back to about the input's size)
  --small    also save the true-size sprite
  --redraw   the picture has no real grid (smooth lines drawn to look like pixels): redraw it on a grid of --cell
"""
import argparse, sys
import numpy as np
from PIL import Image

SITE = ['#1d1a2b', '#14204a', '#1d4486', '#2f9a62', '#1f5e39', '#f2c230', '#fbf6e8', '#c8473b', '#7fe0a8', '#b48cff',
        '#ff7ac8', '#ffd23f', '#ffffff', '#000000', '#5b6a8f', '#8a6a52', '#cfd8e6', '#c99a10']


def _spectrum(img):
    a = np.asarray(img.convert('RGB'), dtype=np.float32)
    al = np.asarray(img.convert('RGBA'))[..., 3].astype(np.float32)
    out = []
    for axis in (1, 0):   # x then y
        d = np.abs(np.diff(a, axis=axis)).sum(axis=2) + np.abs(np.diff(al, axis=axis)) * 0.5
        prof = d.sum(axis=0 if axis == 1 else 1)
        out.append(prof - prof.mean())
    return out


def _phase(prof, p):
    t = np.arange(len(prof))
    ph = np.angle((prof * np.exp(-2j * np.pi * t / p)).sum())
    return ((-ph / (2 * np.pi) * p) + 1) % p   # a jump at diff index i is the boundary before pixel i+1


def _rebuild_error(img, p, ox, oy):
    small = sample(img, p, ox, p, oy)
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    H, W = a.shape[:2]
    xs = np.clip(((np.arange(W) - (ox - p * np.floor(ox / p))) // p).astype(int), 0, small.width - 1)
    ys = np.clip(((np.arange(H) - (oy - p * np.floor(oy / p))) // p).astype(int), 0, small.height - 1)
    b = np.asarray(small).astype(np.float32)[ys][:, xs]
    m = (a[..., 3] > 127) | (b[..., 3] > 127)
    return float(np.abs(a[..., :3] - b[..., :3]).sum(-1)[m].mean()) if m.any() else 0.0


def grid_period(img):
    """The cell size and offset. Cell edges are where the colour jumps and they repeat every cell, so the edge profile
    has a rhythm whose peaks are the cell size and its fractions (half, a third…). Each peak is tried by rebuilding the
    picture from its grid; the biggest cell that still rebuilds it about as well as the finest one is the real one."""
    px_, py_ = _spectrum(img)
    n = len(px_)
    cand = np.arange(2.5, min(80, n / 3), 0.05)
    t = np.arange(n)
    mags = np.array([abs((px_ * np.exp(-2j * np.pi * t / p)).sum()) for p in cand])
    M = mags.max()
    peaks = [cand[i] for i in range(1, len(cand) - 1) if mags[i] >= mags[i - 1] and mags[i] >= mags[i + 1] and mags[i] >= 0.3 * M]
    if not peaks:
        peaks = [cand[int(mags.argmax())]]
    tried = []
    for p in sorted(peaks):
        ox, oy = _phase(px_, p), _phase(py_, p)
        tried.append((p, ox, oy, _rebuild_error(img, p, ox, oy)))
    best = min(e for *_, e in tried)
    p, ox, oy, err = max((x for x in tried if x[3] <= best * 1.25 + 2), key=lambda x: x[0])
    # fine-tune where the grid starts: half-pixel steps around the estimate, x then y
    for _ in range(2):
        ox = min(((_rebuild_error(img, p, o % p, oy), o % p) for o in np.arange(ox - 1.5, ox + 1.6, 0.5)))[1]
        oy = min(((_rebuild_error(img, p, ox, o % p), o % p) for o in np.arange(oy - 1.5, oy + 1.6, 0.5)))[1]
    return p, ox, p, oy


def sample(img, px, ox, py, oy):
    """One colour per cell: the median of the cell's middle half."""
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    H, W = a.shape[:2]
    xs = np.arange(ox - px * np.floor(ox / px), W + 0.01, px)
    ys = np.arange(oy - py * np.floor(oy / py), H + 0.01, py)
    if xs[0] > 0.5: xs = np.r_[max(0.0, xs[0] - px), xs]   # a part cell at the edges still counts
    if W - xs[-1] > 0.5: xs = np.r_[xs, min(W, xs[-1] + px)]
    if ys[0] > 0.5: ys = np.r_[max(0.0, ys[0] - py), ys]
    if H - ys[-1] > 0.5: ys = np.r_[ys, min(H, ys[-1] + py)]
    out = np.zeros((len(ys) - 1, len(xs) - 1, 4), np.uint8)
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            x0, x1, y0, y1 = xs[i], xs[i + 1], ys[j], ys[j + 1]
            mx, my = (x1 - x0) * 0.25, (y1 - y0) * 0.25
            c = a[int(round(y0 + my)):max(int(round(y0 + my)) + 1, int(round(y1 - my))), int(round(x0 + mx)):max(int(round(x0 + mx)) + 1, int(round(x1 - mx)))]
            c = c.reshape(-1, 4)
            if not len(c):
                continue
            alpha = np.median(c[:, 3])
            solid = c[c[:, 3] > 127]
            col = np.median(solid[:, :3], axis=0) if len(solid) else np.median(c[:, :3], axis=0)
            out[j, i, :3] = col
            out[j, i, 3] = 255 if alpha > 127 else 0
    return Image.fromarray(out, 'RGBA')


def kmeans_colours(pts, k, iters=25):
    """Each pixel's colour replaced by one of k colours. The distinct colours are clustered with the square root of
    their counts as weight, so a small but different area (an eye, a horn) keeps its own colour rather than being
    swallowed by the big flat areas. Starts from the most different colours (farthest-point), so nothing is random."""
    uniq, inv, cnt = np.unique(pts.round(), axis=0, return_inverse=True, return_counts=True)
    w = np.sqrt(cnt)
    k = min(k, len(uniq))
    cent = [uniq[int(cnt.argmax())]]
    d = ((uniq - cent[0]) ** 2).sum(1)
    for _ in range(k - 1):
        i = int((d * w).argmax()); cent.append(uniq[i]); d = np.minimum(d, ((uniq - uniq[i]) ** 2).sum(1))
    cent = np.array(cent)
    for _ in range(iters):
        lab = ((uniq[:, None] - cent[None]) ** 2).sum(-1).argmin(1)
        for j in range(k):
            m = lab == j
            if m.any():
                cent[j] = (uniq[m] * w[m, None]).sum(0) / w[m].sum()
    lab = ((uniq[:, None] - cent[None]) ** 2).sum(-1).argmin(1)
    return cent[lab][inv.ravel()].round()


def reduce_palette(small, colors, palette=None):
    a = np.asarray(small).copy()
    solid = a[..., 3] > 0
    rgb = Image.fromarray(a[..., :3])
    if palette:
        pal = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in palette], np.float32)
        flat = a[..., :3].reshape(-1, 3).astype(np.float32)
        idx = ((flat[:, None, :] - pal[None]) ** 2).sum(-1).argmin(1)
        a[..., :3] = pal[idx].reshape(a.shape[:2] + (3,)).astype(np.uint8)
    else:
        # quantise only the visible pixels, so the transparent background doesn't take up colours
        pts = a[..., :3][solid].astype(np.float32)
        if len(pts):
            a[..., :3][solid] = kmeans_colours(pts, colors).astype(np.uint8)
    a[..., :3][~solid] = 0
    return Image.fromarray(a, 'RGBA')


def redraw(img, cell, colors):
    """For pictures with no real grid (smooth curves drawn to look like pixels): pick the colours first, on the full
    picture, then give each cell the colour covering most of it. A dark outline colour wins its cell when it covers a
    third of it, so outlines stay unbroken instead of melting into the fill."""
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    H, W = a.shape[:2]
    solid = a[..., 3] > 127
    pts = a[..., :3][solid]
    lab = np.full((H, W), -1, int)
    sub = pts[:: max(1, len(pts) // 60000)]
    cent_pts = kmeans_colours(sub, colors)
    cent = np.unique(cent_pts, axis=0)
    lab[solid] = ((pts[:, None] - cent[None]) ** 2).sum(-1).argmin(1)
    lum = cent @ np.array([.299, .587, .114])
    dark = set(np.where(lum < max(60, lum.min() + 25))[0])
    gw, gh = int(np.ceil(W / cell)), int(np.ceil(H / cell))
    out = np.zeros((gh, gw, 4), np.uint8)
    for j in range(gh):
        for i in range(gw):
            c = lab[int(j * cell):int((j + 1) * cell), int(i * cell):int((i + 1) * cell)].ravel()
            if not len(c) or (c < 0).mean() > 0.5:
                continue
            c = c[c >= 0]
            vals, cnt = np.unique(c, return_counts=True)
            pick = vals[cnt.argmax()]
            for v, n in zip(vals, cnt):
                if v in dark and n >= len(c) / 3 and v != pick:
                    pick = v
            out[j, i, :3] = cent[pick]
            out[j, i, 3] = 255
    return Image.fromarray(out, 'RGBA')


def tidy(small, passes=1):
    """Remove lone stray pixels: a pixel that matches none of its 4 neighbours, while 6+ of its 8 neighbours agree,
    takes that colour (single-pixel highlights inside an outline survive: they rarely have 6 matching neighbours)."""
    a = np.asarray(small).copy()
    H, W = a.shape[:2]
    for _ in range(passes):
        b = a.copy()
        key = lambda y, x: tuple(a[y, x]) if a[y, x, 3] else (0, 0, 0, 0)
        for y in range(1, H - 1):
            for x in range(1, W - 1):
                me = key(y, x)
                n4 = [key(y - 1, x), key(y + 1, x), key(y, x - 1), key(y, x + 1)]
                if me in n4:
                    continue
                n8 = n4 + [key(y - 1, x - 1), key(y - 1, x + 1), key(y + 1, x - 1), key(y + 1, x + 1)]
                top = max(set(n8), key=n8.count)
                if n8.count(top) >= 6:
                    b[y, x] = top
        a = b
    return Image.fromarray(a, 'RGBA')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('inp'); ap.add_argument('out')
    ap.add_argument('--cell', type=float); ap.add_argument('--colors', type=int, default=16)
    ap.add_argument('--palette'); ap.add_argument('--scale', type=int); ap.add_argument('--small')
    ap.add_argument('--redraw', action='store_true', help='the picture has no real grid: redraw it on one (use with --cell)')
    a = ap.parse_args()
    img = Image.open(a.inp).convert('RGBA')
    mode = 'grid'
    if a.cell and a.redraw:
        px = py = a.cell; mode = 'redraw'
    elif a.cell:
        px = py = a.cell; ox = oy = 0.0
    else:
        px, ox, py, oy = grid_period(img)
        err = _rebuild_error(img, px, ox, oy)
        if err > 18 or a.redraw:   # no real grid: the picture only imitates pixels
            mode = 'redraw'; px = py = max(2.0, round(px)) if err <= 40 else 3.0
    if mode == 'redraw':
        small = redraw(img, px, a.colors)
        if a.palette == 'site':
            small = reduce_palette(small, a.colors, SITE)
    else:
        small = sample(img, px, ox, py, oy)
        small = reduce_palette(small, a.colors, SITE if a.palette == 'site' else None)
    small = tidy(small)
    if a.small:
        small.save(a.small)
    k = a.scale or max(1, round((img.width / small.width)))
    small.resize((small.width * k, small.height * k), Image.NEAREST).save(a.out)
    n = len({c for c in small.get_flattened_data() if c[3]})
    print(f'{mode}: cell {px:.2f}x{py:.2f} -> {small.width}x{small.height} px, {n} colours, saved x{k}', file=sys.stderr)


if __name__ == '__main__':
    main()
