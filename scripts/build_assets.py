"""Builds web images and the nail anchor map.
  - TikTok cover frames -> public/img/work-XX.webp (+ avatar)
  - switch hand cut-out from the studio's 'Stress off / Nails on' artwork
  - src/handmap.js: where each finger / nail sits on the hand photos
Run after scripts/build_hands.py.
"""
import os, json, math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, 'public', 'img')

# ---- TikTok frames -> webp ----
for n in range(1, 14):
    src = os.path.join(ROOT, 'assets', 'tiktok', f'video-{n:02d}.jpg')
    if not os.path.exists(src):
        continue
    im = Image.open(src).convert('RGB')
    im.thumbnail((720, 1280), Image.LANCZOS)
    im.save(os.path.join(IMG, f'work-{n:02d}.webp'), quality=84, method=6)
av = Image.open(os.path.join(ROOT, 'assets', 'tiktok', 'avatar.jpg')).convert('RGB')
av.thumbnail((640, 640), Image.LANCZOS)
av.save(os.path.join(IMG, 'la-avatar.webp'), quality=84, method=6)

# ---- switch hand: key out the white knob, pink track and background ----
src = Image.open(os.path.join(ROOT, 'assets', 'source', 'attachment-2.png')).convert('RGB')
BOX = (440, 740, 880, 1040)
crop = np.asarray(src.crop(BOX)).astype(np.int32)
r, g, b = crop[..., 0], crop[..., 1], crop[..., 2]
mx, mn = crop.max(-1), crop.min(-1)
sat = (mx - mn)
pink = (r > 215) & (b > g + 25)                     # track + pale page
white = (mn > 196) & (sat < 38)                      # knob + nail whites
bg = pink | white
skin_like = ~bg
# the hand = biggest non-background blob
lab, n = ndi.label(ndi.binary_opening(skin_like, iterations=1))
sizes = ndi.sum(skin_like, lab, range(1, n + 1))
keep = lab == (1 + int(np.argmax(sizes)))
keep = ndi.binary_closing(keep, iterations=2)
# Nail whites sit inside the hand, so fill small holes only; big ones are real gaps between fingers.
holes, hn = ndi.label(ndi.binary_fill_holes(keep) & ~keep)
for k in range(1, hn + 1):
    if (holes == k).sum() < 140:
        keep |= holes == k
alpha = ndi.gaussian_filter(keep.astype(np.float32), 0.8)
out = Image.fromarray(crop.astype(np.uint8), 'RGB').convert('RGBA')
out.putalpha(Image.fromarray((alpha * 255).astype(np.uint8)))
bb = out.getbbox()
print('switch hand bbox in crop', bb, 'abs', (bb[0] + BOX[0], bb[1] + BOX[1], bb[2] + BOX[0], bb[3] + BOX[1]))
out = out.crop(bb)
out.save(os.path.join(IMG, 'switch-hand.webp'), quality=92, method=6)
print('switch-hand', out.size)

# ---- finger anchors on the hand photo ----
hand = Image.open(os.path.join(IMG, 'hand-light.webp'))
A = np.asarray(hand.split()[3]).astype(np.float32) / 255
M = A > 0.5
H, W = M.shape
ys, xs = np.nonzero(M)
P = np.stack([xs, ys], 1).astype(np.float32)

def top_peaks():
    top = np.full(W, H, np.float32)
    for x in range(W):
        col = np.nonzero(M[:, x])[0]
        if col.size:
            top[x] = col[0]
    sm = ndi.gaussian_filter1d(top, 5)
    mins = [x for x in range(40, W - 40) if sm[x] == sm[max(0, x - 70):x + 71].min() and sm[x] < H - 5]
    # merge neighbours
    out, last = [], -999
    for x in mins:
        if x - last > 70:
            out.append(x)
        last = x
    return out, top

peaks, top = top_peaks()
print('top peaks', peaks, [int(top[x]) for x in peaks])
# thumb = right-most extreme
thumb_x = int(xs.max())
thumb_y = int(ys[xs >= thumb_x - 3].mean())

def finger(tx, ty, R):
    d = np.hypot(P[:, 0] - tx, P[:, 1] - ty)
    Q = P[d < R]
    c = Q.mean(0)
    _, _, vt = np.linalg.svd(Q - c, full_matrices=False)
    u = vt[0]
    if u @ (np.array([tx, ty]) - c) < 0:
        u = -u                                       # point toward the tip
    for _ in range(2):                               # refine: re-centre on the tip
        pr = (P - np.array([tx, ty])) @ u
        pe = (P - np.array([tx, ty])) @ np.array([-u[1], u[0]])
        sel = (pr > -R) & (pr < 40) & (np.abs(pe) < R * 0.5)
        tipproj = pr[sel].max()
        row = sel & (pr > tipproj - 14)
        tip = np.array([tx, ty]) + u * tipproj + np.array([-u[1], u[0]]) * pe[row].mean()
        tx, ty = tip
    # width 60px behind the tip
    pr = (P - tip) @ u
    pe = (P - tip) @ np.array([-u[1], u[0]])
    strip = (np.abs(pr + 62) < 3) & (np.abs(pe) < 120)
    e = np.sort(pe[strip])
    runs = np.split(e, np.where(np.diff(e) > 2)[0] + 1)
    run = min(runs, key=lambda q: abs((q[0] + q[-1]) / 2))
    w = float(run[-1] - run[0])
    mid = float((run[0] + run[-1]) / 2)
    return tip, u, w, mid

names = ['pinky', 'ring', 'middle', 'index']
fingers = []
for nm, x in zip(names, peaks[:4]):
    fingers.append((nm,) + finger(x, top[x] + 20, 105))
fingers.append(('thumb',) + finger(thumb_x - 20, thumb_y, 95))
res = []
for nm, tip, u, w, mid in fingers:
    perp = np.array([-u[1], u[0]])
    nail_w = w * (0.84 if nm != 'thumb' else 0.8)
    nail_len = nail_w * (0.98 if nm != 'thumb' else 0.8)
    cut = tip + perp * mid * 0.0 - u * (nail_len + 4) + perp * mid * 0.0
    # centre the cuticle on the finger axis 62px behind the tip
    ang = math.degrees(math.atan2(u[0], -u[1]))
    res.append({'name': nm, 'x': round(float(cut[0] + perp[0] * mid), 1), 'y': round(float(cut[1] + perp[1] * mid), 1), 'a': round(ang, 1), 's': round(nail_w / 42, 3), 'w': round(w, 1), 'tip': [round(float(tip[0]), 1), round(float(tip[1]), 1)]})
    print(nm, res[-1])

open(os.path.join(ROOT, 'src', 'handmap.js'), 'w').write(
    '// Generated by scripts/build_assets.py: nail anchors on the hand photos (x, y = cuticle centre, a = angle, s = scale).\n'
    f'export const HAND = {{ width: {W}, height: {H} }};\n'
    'export const fingers = ' + json.dumps([{k: v for k, v in f.items() if k in ('name', 'x', 'y', 'a', 's')} for f in res], indent=2) + ';\n')

# debug picture
from PIL import ImageDraw
dbg = Image.new('RGB', (W, H), (253, 232, 244)); dbg.paste(hand, mask=hand.split()[3])
d = ImageDraw.Draw(dbg)
for f in res:
    d.ellipse((f['x'] - 6, f['y'] - 6, f['x'] + 6, f['y'] + 6), fill=(0, 120, 255))
    tx, ty = f['tip']; d.ellipse((tx - 6, ty - 6, tx + 6, ty + 6), fill=(255, 0, 0)); d.line((f['x'], f['y'], tx, ty), fill=(0, 0, 0), width=2)
dbg.thumbnail((420, 530)); dbg.save(os.path.join(ROOT, 'tests', 'anchors.jpg'), quality=75)
