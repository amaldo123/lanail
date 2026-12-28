"""Builds the real-photo hand cut-outs (light / medium / dark) and the switch hand.
Source photo: 'Hand female 1.jpg' by Sciencia58, Wikimedia Commons, CC BY-SA 4.0.
Run: python scripts/build_hands.py  (needs Pillow, numpy, scipy, rembg)
"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'img')
os.makedirs(OUT, exist_ok=True)
W = 900

def cutout_hand():
    from rembg import remove, new_session
    src = Image.open(os.path.join(ROOT, 'assets', 'hands', 'src_Hand_female_1.jpg')).convert('RGB')
    src.thumbnail((1200, 1300))
    cut = remove(src, session=new_session('u2net'))
    box = cut.getbbox()
    cut = cut.crop(box)
    cut = cut.resize((W, round(cut.height * W / cut.width)), Image.LANCZOS)
    a = np.asarray(cut.split()[3]).astype(np.float32) / 255
    # clean the matte: keep the biggest piece, fill holes, soften the edge a touch
    m = a > 0.5
    lab, n = ndi.label(m)
    if n > 1:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        m = lab == (1 + int(np.argmax(sizes)))
    m = ndi.binary_fill_holes(m)
    m = ndi.binary_erosion(m, iterations=1)
    alpha = ndi.gaussian_filter(m.astype(np.float32), 1.1)
    # fade the cropped wrist into nothing
    h = alpha.shape[0]
    fade = np.clip((h - np.arange(h)) / (h * 0.16), 0, 1)[:, None] ** 1.5
    alpha *= fade
    rgb = np.asarray(cut.convert('RGB')).astype(np.float32)
    return rgb, alpha

def ramp(stops, t):
    xs = [s[0] for s in stops]
    return np.stack([np.interp(t, xs, [s[1][c] for s in stops]) for c in range(3)], -1)

TONES = {
    'light': [(0, (126, 82, 72)), (.35, (206, 150, 132)), (.62, (241, 203, 184)), (.85, (252, 228, 212)), (1, (255, 244, 234))],
    'medium': [(0, (84, 48, 30)), (.35, (156, 98, 62)), (.62, (200, 142, 98)), (.85, (226, 174, 130)), (1, (246, 206, 164))],
    'dark': [(0, (22, 11, 8)), (.3, (58, 30, 20)), (.58, (104, 62, 40)), (.82, (146, 92, 62)), (1, (196, 138, 102))],
}

def tone(rgb, alpha, stops):
    y = (rgb[..., 0] * .299 + rgb[..., 1] * .587 + rgb[..., 2] * .114) / 255
    inside = alpha > .6
    lo, hi = np.percentile(y[inside], [1.5, 99])
    t = np.clip((y - lo) / (hi - lo), 0, 1)
    # keep fine skin texture crisp
    blur = ndi.gaussian_filter(t, 6)
    t = np.clip(blur + (t - blur) * 1.35, 0, 1)
    return ramp(stops, t)

def save(rgb, alpha, name, q=88):
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    im.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
    im.save(os.path.join(OUT, name), quality=q, method=6)
    return im.size

rgb, alpha = cutout_hand()
for k, stops in TONES.items():
    print(k, save(tone(rgb, alpha, stops), alpha, f'hand-{k}.webp'))
