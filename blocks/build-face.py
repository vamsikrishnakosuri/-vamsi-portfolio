"""profile.jpg + measured face landmarks -> face.png, the relief the digit portrait is built from.
Red = brightness, green = depth (toward the viewer), blue = is this part of the person. 512 x 640."""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import RBFInterpolator
photo, marks, out = sys.argv[1:4]
im = np.asarray(Image.open(photo).convert('RGB'), float) / 255; H, W = im.shape[:2]
lum = im @ [.299, .587, .114]
lab, _ = nd.label((im.min(2) > .93)); edge = set(lab[0]) | set(lab[:500, 0]) | set(lab[:500, -1]); edge.discard(0)
mask = ~np.isin(lab, list(edge)); mask = nd.binary_opening(mask, iterations=2); l2, n = nd.label(mask); mask = l2 == 1 + np.argmax(nd.sum(mask, l2, range(1, n + 1))); mask = nd.binary_fill_holes(mask)
lm = np.array(json.load(open(marks)))[:468]; pts = [[x, y, -z] for x, y, z in lm]
# hair, ears, neck and shoulders are not in the face measurements: wrap them backwards toward the outline
for y in range(100, 470, 12):
    xs = np.where(mask[y])[0]
    if len(xs): e = -78 if y < 330 else -125; pts += [[xs[0], y, e], [xs[-1], y, e], [xs[0] + 14, y, e * .62], [xs[-1] - 14, y, e * .62]] if y < 330 else [[xs[0], y, e], [xs[-1], y, e]]
for x in range(200, 445, 14):
    ys = np.where(mask[:, x])[0]
    if len(ys): pts.append([x, ys[0], -70])
pts += [[312, 150, 6], [255, 165, -14], [375, 165, -14], [320, 520, -70], [270, 520, -100], [375, 520, -100], [320, 620, -52], [320, 760, -38], [200, 600, -80], [440, 600, -80], [180, 760, -62], [460, 760, -62], [40, 600, -185], [600, 600, -185], [15, 770, -190], [625, 770, -190], [110, 540, -130], [530, 540, -130]]
p = np.array(pts, float); gy, gx = np.mgrid[0:H:4, 0:W:4]
z = RBFInterpolator(p[:, :2], p[:, 2], kernel='thin_plate_spline', smoothing=20, neighbors=90)(np.c_[gx.ravel(), gy.ravel()]).reshape(gx.shape)
z = nd.gaussian_filter(nd.zoom(z, 4, order=1)[:H, :W], 2.5)
local = nd.gaussian_filter(lum, 45); lum = np.clip(lum + .22 * (lum - local), 0, 1) ** .92     # keep the beard, brows and eyes as deep as they are
# the white studio wall shines through the edge of the hair: trim the outline and keep hair edges dark
mask = nd.binary_erosion(mask, iterations=2); band = mask & ~nd.binary_erosion(mask, iterations=16); band[272:] = False; lum[band] = np.minimum(lum[band], .15)
dep = np.clip((z + 200) / 270, 0, 1); a = nd.gaussian_filter(mask.astype(float), 1)
px = np.dstack([lum, dep, np.zeros_like(lum), a]); px = (px * 255 + .5).astype('uint8')
r, g, b, al = [Image.fromarray(px[..., i]).resize((512, 640), Image.LANCZOS) for i in range(4)]
# alpha goes in blue, so browsers never premultiply the other channels away
Image.merge('RGB', (r, g, al)).save(out, optimize=True)
print(round(z[mask].min()), round(z[mask].max()))
