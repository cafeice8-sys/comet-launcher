"""Renders the generated scooter model the way Minecraft maps box UVs, for checking by eye.
python3 art/preview.py out.png [steer] [glow]"""
import math, os, sys
import numpy as np
from PIL import Image
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

sys.path.insert(0, os.path.dirname(__file__))
import importlib.util
spec = importlib.util.spec_from_file_location("gen", os.path.join(os.path.dirname(__file__), "gen.py"))
gen = importlib.util.module_from_spec(spec); spec.loader.exec_module(gen)

out = sys.argv[1] if len(sys.argv) > 1 else "preview.png"
steer = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
tex = np.array(Image.open(os.path.join(gen.tex_dir, "entity/scooter.png")).convert("RGBA")) / 255.0
gtex = np.array(Image.open(os.path.join(gen.tex_dir, "entity/scooter_glow.png")).convert("RGBA")) / 255.0
GLOW = (0.25, 0.9, 1.0)

def rot(xr, yr, zr):
    cx, sx, cy, sy, cz, sz = math.cos(xr), math.sin(xr), math.cos(yr), math.sin(yr), math.cos(zr), math.sin(zr)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx

names = [p[0] for p in gen.PARTS]
def world_tf(pi):
    name, parent, pivot, r, _ = gen.PARTS[pi]
    if name == "front":
        r = (r[0], steer, r[2])
    M, T = rot(*r), np.array(pivot, float)
    if parent != "root":
        PM, PT = world_tf(names.index(parent))
        return PM @ M, PM @ T + PT
    return M, T

quads = []
for (pi, ci), (u, v) in gen.uv.items():
    x, y, z, w, h, d, mat, gx = gen.PARTS[pi][4][ci]
    M, T = world_tf(pi)
    x0, x1, y0, y1, z0, z1 = x - gx, x + w + gx, y, y + h, z, z + d
    V = {7: (x0, y0, z0), 0: (x1, y0, z0), 1: (x1, y1, z0), 2: (x0, y1, z0),
         3: (x0, y0, z1), 4: (x1, y0, z1), 5: (x1, y1, z1), 6: (x0, y1, z1)}
    f4, f5, f6, f7 = u, u + d, u + d + w, u + d + 2 * w
    f8, f9, f10, f11, f12 = u + 2 * d + w, u + 2 * d + 2 * w, v, v + d, v + d + h
    polys = [((4, 3, 7, 0), f5, f10, f6, f11), ((1, 2, 6, 5), f6, f10, f7, f11),
             ((7, 3, 6, 2), f4, f11, f5, f12), ((0, 7, 2, 1), f5, f11, f6, f12),
             ((4, 0, 1, 5), f6, f11, f8, f12), ((3, 4, 5, 6), f8, f11, f9, f12)]
    for vs, u1, v1, u2, v2 in polys:
        P = [np.array(V[k], float) for k in vs]
        UV = [(u2, v1), (u1, v1), (u1, v2), (u2, v2)]
        nu, nv = int(round(abs(u2 - u1))), int(round(abs(v2 - v1)))
        for a in range(nu):
            for b in range(nv):
                # bilinear position for texel (a, b) in uv space
                def at(s, t):
                    # s along u (u1->u2), t along v (v1->v2); vertex order matches UV list
                    p1 = P[1] + (P[0] - P[1]) * s; p2 = P[2] + (P[3] - P[2]) * s
                    return p1 + (p2 - p1) * t
                corners = [at(a / nu, b / nv), at((a + 1) / nu, b / nv), at((a + 1) / nu, (b + 1) / nv), at(a / nu, (b + 1) / nv)]
                tu = int(min(u1, u2) + (a if u2 > u1 else nu - 1 - a)); tv = int(min(v1, v2) + (b if v2 > v1 else nv - 1 - b))
                col = tex[tv, tu]
                if col[3] < 0.1:
                    continue
                g = gtex[tv, tu]
                rgb = col[:3]
                if g[3] > 0.1:
                    rgb = np.clip(rgb * 0.3 + np.array(GLOW) * g[:3], 0, 1)
                wc = [M @ c + T for c in corners]
                wc = [(p[0], p[2] * -1, -p[1] + 24) for p in wc]   # world: x, forward(+), up
                quads.append((wc, tuple(rgb)))

views = [(18, -60), (12, 200), (60, -90), (0, 0)] if len(sys.argv) < 4 else [(22, -50)]
n = len(views)
fig = plt.figure(figsize=(9, 7) if n > 1 else (8, 8), dpi=110)
for i, (el, az) in enumerate(views):
    ax = fig.add_subplot(2, 2, i + 1, projection="3d") if n > 1 else fig.add_subplot(1, 1, 1, projection="3d")
    ax.add_collection3d(Poly3DCollection([q[0] for q in quads], facecolors=[q[1] for q in quads], edgecolors="none"))
    r = 18 if n > 1 else 14
    ax.set_xlim(-r, r); ax.set_ylim(-r, r); ax.set_zlim(0, 2 * r)
    ax.set_box_aspect((1, 1, 1)); ax.view_init(el, az); ax.set_axis_off()
    ax.set_facecolor((0.93, 0.55, 0.2))
fig.patch.set_facecolor((0.93, 0.55, 0.2))
plt.subplots_adjust(0, 0, 1, 1, 0, 0); plt.savefig(out)
print("quads", len(quads))
