"""Comet Scooter: generates the entity model (Java), its textures and the item icon.

Run:  python3 art/gen.py   (from scooter-mod/)

Model units: 16 = 1 block before the renderer's 0.6 scale. Ground is y=24,
up is -y, the front of the scooter is -z (standard Minecraft entity model space).
"""
import math, os, random
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODID = "cometscooter"
PKG = "th.cometmc.scooter.client"
TEX = 128

# ---------------------------------------------------------------- parts
# cube: (x, y, z, w, h, d, material, inflate_x)
def wheel():
    return [
        (-3, -4.5, -2.5, 6, 9, 5, "tire", 0.0),
        (-3, -2.5, -4.5, 6, 5, 9, "tire", -0.02),
        (-3, -3.5, -3.5, 6, 7, 7, "tire", -0.04),
        (-3.5, -1.5, -1.5, 7, 3, 3, "hub", 0.0),
    ]

PARTS = [
    # name, parent, pivot, rotation(x,y,z), cubes
    ("body", "root", (0, 0, 0), (0, 0, 0), [
        (-5, 18, -7, 10, 2, 15, "deck", 0),
        (-4, 20, -6, 8, 1, 13, "frame", 0),       # battery under the deck
        (-6, 19, -5, 1, 1, 11, "glow", 0),        # side LED strips
        (5, 19, -5, 1, 1, 11, "glow", 0),
        (-2, 17, -10, 4, 3, 4, "frame", 0),       # neck to the steering head
        (-4, 18, 7, 1, 2, 5, "frame", 0),         # rear swing arms
        (3, 18, 7, 1, 2, 5, "frame", 0),
        (-3, 15, 6, 6, 3, 1, "frame", 0),         # fender stay
        (-3.5, 14, 6, 7, 1, 10, "fender", 0),     # rear fender
        (-3.5, 15, 15, 7, 2, 1, "fender", 0),
        (-2, 15, 16, 4, 1, 1, "redlight", 0),     # brake light
    ]),
    ("rear_wheel", "body", (0, 19.5, 11), (0, 0, 0), wheel()),
    ("front", "root", (0, 17, -9), (0, 0, 0), [
        (-2, -3, -2, 4, 4, 4, "frame", 0),        # steering head
        (-2.5, -4, -2.5, 5, 1, 5, "glow", 0),     # LED ring
        (-4, -1, -6, 1, 4, 6, "frame", 0),        # fork plates
        (3, -1, -6, 1, 4, 6, "frame", 0),
        (-3.5, -3, -9, 7, 1, 8, "fender", 0),     # front fender
        (-3.5, -2, -9, 7, 2, 1, "fender", 0),
        (-1.5, -3, -10, 3, 2, 1, "glow", 0),      # headlight
    ]),
    ("front_wheel", "front", (0, 2.5, -4), (0, 0, 0), wheel()),
    ("stem", "front", (0, -3, 0), (-0.2, 0, 0), [
        (-3, -20, -0.5, 1, 20, 1, "frame", 0),    # loop frame
        (2, -20, -0.5, 1, 20, 1, "frame", 0),
        (-3.5, -3, -1, 7, 2, 2, "frame", 0),      # lower collar
        (-3.5, -5, -1, 7, 1, 2, "glow", 0),       # LED collar
        (-3, -11, -0.5, 6, 1, 1, "frame", 0),     # mid brace
        (-3, -22, -1, 6, 2, 2, "frame", 0),       # top bar
        (-8, -22, -1, 5, 2, 2, "grip", 0),        # grips
        (3, -22, -1, 5, 2, 2, "grip", 0),
        (-7, -21, -3, 3, 1, 2, "frame", 0),       # brake levers
        (4, -21, -3, 3, 1, 2, "frame", 0),
        (-1.5, -23, -1.5, 3, 1, 3, "glow", 0),    # display
    ]),
]

# ---------------------------------------------------------------- UV packing
def footprint(c):
    w, h, d = int(math.ceil(c[3])), int(math.ceil(c[4])), int(math.ceil(c[5]))
    return 2 * (d + w), d + h

items = []
for pi, p in enumerate(PARTS):
    for ci, c in enumerate(p[4]):
        items.append((pi, ci, c))
order = sorted(items, key=lambda it: -footprint(it[2])[1])
uv = {}
x = y = shelf = 0
for pi, ci, c in order:
    fw, fh = footprint(c)
    if x + fw > TEX:
        x, y, shelf = 0, y + shelf + 1, 0
    uv[(pi, ci)] = (x, y)
    x += fw + 1
    shelf = max(shelf, fh)
assert y + shelf <= TEX, "texture too small"

# ---------------------------------------------------------------- painting
rnd = random.Random(7)
base = Image.new("RGBA", (TEX, TEX), (0, 0, 0, 0))
glow = Image.new("RGBA", (TEX, TEX), (0, 0, 0, 0))
B, G = base.load(), glow.load()

def hexc(s, a=255):
    s = s.lstrip("#")
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)

def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c[:3]) + (c[3],)

def jitter(c, amt):
    j = rnd.randint(-amt, amt)
    return tuple(max(0, min(255, v + j)) for v in c[:3]) + (c[3],)

def faces(u, v, w, h, d):
    """Rects (x, y, w, h) of each face in Minecraft box-UV order."""
    return {
        "top": (u + d, v, w, d),            # world-up face
        "bottom": (u + d + w, v, w, d),
        "west": (u, v + d, d, h),
        "front": (u + d, v + d, w, h),      # -z, faces forward
        "east": (u + d + w, v + d, d, h),
        "back": (u + 2 * d + w, v + d, w, h),
    }

def paint_rect(px, rect, fn):
    rx, ry, rw, rh = rect
    for j in range(rh):
        for i in range(rw):
            col = fn(i, j, rw, rh)
            if col is not None:
                px[rx + i, ry + j] = col

def bevel(col, light=1.18, dark=0.72, noise=3):
    def fn(i, j, w, h):
        c = col
        if j == 0 or i == 0:
            c = shade(c, light)
        if (j == h - 1 and h > 1) or (i == w - 1 and w > 1):
            c = shade(c, dark)
        return jitter(c, noise)
    return fn

FRAME = hexc("2c2f36")
def frame_face(name):
    k = {"top": 1.2, "front": 1.05, "west": 0.92, "east": 0.92, "back": 0.85, "bottom": 0.7}[name]
    col = shade(FRAME, k)
    def fn(i, j, w, h):
        c = col
        if w >= 3 and i == w // 2 and name in ("front", "back", "west", "east"):
            c = shade(c, 1.22)          # tube sheen
        if (j == h - 1 and h > 2) or (i == w - 1 and w > 2):
            c = shade(c, 0.8)
        if (j == 0 and h > 2) or (i == 0 and w > 2):
            c = shade(c, 1.12)
        return jitter(c, 2)
    return fn

def tire_tread(i, j, w, h):
    c = hexc("1c1c20")
    if (i + j) % 3 == 0 or (i - j) % 3 == 0:
        c = hexc("26262b")
    if i == 0 or i == w - 1:
        c = hexc("141417")
    return jitter(c, 2)

def tire_side(cw, ch):
    """Radial sidewall: distance from the face centre = distance from the axle."""
    def fn(i, j, w, h):
        dx, dy = i + 0.5 - w / 2, j + 0.5 - h / 2
        r = math.hypot(dx, dy)
        ang = math.atan2(dy, dx)
        if r < 1.6:
            c = hexc("6b717c")
        elif r < 2.7:
            c = hexc("50565f") if int((ang + math.pi) / (math.pi / 3)) % 2 == 0 else hexc("3a3e45")
        elif r < 3.3:
            c = hexc("2b2e34")
        elif r < 4.0:
            c = hexc("1a1a1e")
        else:
            c = hexc("232328")
        return jitter(c, 2)
    return fn

def hub_face(name):
    def fn(i, j, w, h):
        if name in ("west", "east"):
            dx, dy = i + 0.5 - w / 2, j + 0.5 - h / 2
            return hexc("aab2bd") if math.hypot(dx, dy) < 0.8 else hexc("7d848f")
        return jitter(hexc("5f6570"), 2)
    return fn

def deck_face(name):
    if name == "top":
        def fn(i, j, w, h):
            # w = 10 across, h = 15 along (j=0 is the front)
            c = jitter(hexc("1e1f23"), 4)
            if i == 0 or i == w - 1 or j == 0 or j == h - 1:
                c = hexc("3b3e45")
            # light-grey speed chevrons near the rear, orange stripe down the middle
            # j=0 is the rear edge, j=h-1 the front (Minecraft box-UV for the up face)
            t = (h - 3) - j
            if 0 <= t <= 3 and t * 0.9 <= abs(i + 0.5 - w / 2) <= (t + 1) * 0.9:
                c = hexc("5a5e66")           # chevron pointing forward
            if i in (w // 2 - 1, w // 2) and 2 <= j <= 6:
                c = hexc("ff7a1a") if j % 2 == 0 else hexc("d9600f")
            return c
        return fn
    if name == "bottom":
        return bevel(hexc("17181b"), noise=2)
    def fn(i, j, w, h):
        c = hexc("23252a") if j == 0 else hexc("191a1e")
        if j == 1 and 1 <= i < w - 1:
            c = hexc("ff7a1a")          # orange pin-stripe on the deck edge
        return jitter(c, 2)
    return fn

def fender_face(name):
    col = hexc("25272d")
    def fn(i, j, w, h):
        c = col
        if name == "top":
            if i == w // 2:
                c = hexc("4b4f58")
            elif i in (0, w - 1):
                c = hexc("1b1c20")
        elif name in ("back", "front"):
            c = shade(col, 0.9)
        return jitter(c, 2)
    return fn

def grip_face(i, j, w, h):
    c = hexc("141416") if i % 2 == 0 else hexc("202024")
    return jitter(c, 1)

def light_base(i, j, w, h):
    return hexc("a8bcc8")

def glow_tex(i, j, w, h):
    edge = i == 0 or j == 0 or i == w - 1 or j == h - 1
    return (205, 240, 255, 255) if edge and w > 2 and h > 2 else (255, 255, 255, 255)

def red_face(i, j, w, h):
    return hexc("ff3b3b") if 0 < i < w - 1 else hexc("c41d1d")

for (pi, ci), (u, v) in uv.items():
    c = PARTS[pi][4][ci]
    w, h, d, mat = int(c[3]), int(c[4]), int(c[5]), c[6]
    for name, rect in faces(u, v, w, h, d).items():
        if mat == "frame":
            paint_rect(B, rect, frame_face(name))
        elif mat == "tire":
            paint_rect(B, rect, tire_side(w, h) if name in ("west", "east") else tire_tread)
        elif mat == "hub":
            paint_rect(B, rect, hub_face(name))
        elif mat == "deck":
            paint_rect(B, rect, deck_face(name))
        elif mat == "fender":
            paint_rect(B, rect, fender_face(name))
        elif mat == "grip":
            paint_rect(B, rect, grip_face)
        elif mat == "redlight":
            paint_rect(B, rect, red_face)
        elif mat == "glow":
            paint_rect(B, rect, light_base)
            paint_rect(G, rect, glow_tex)

tex_dir = os.path.join(ROOT, "src/main/resources/assets", MODID, "textures")
os.makedirs(os.path.join(tex_dir, "entity"), exist_ok=True)
os.makedirs(os.path.join(tex_dir, "item"), exist_ok=True)
base.save(os.path.join(tex_dir, "entity/scooter.png"))
glow.save(os.path.join(tex_dir, "entity/scooter_glow.png"))

# ---------------------------------------------------------------- Java model
def f(v):
    s = ("%.3f" % v).rstrip("0").rstrip(".")
    if s == "-0":
        s = "0"
    return s + "F"

field = {"body": "body", "rear_wheel": "rearWheel", "front": "front", "front_wheel": "frontWheel", "stem": "stem"}
lines = []
for pi, (name, parent, pivot, rot, cubes) in enumerate(PARTS):
    var = field[name]
    pvar = "root" if parent == "root" else field[parent] + "Def"
    b = ["CubeListBuilder.create()"]
    for ci, c in enumerate(cubes):
        u, v = uv[(pi, ci)]
        b.append("\n                .texOffs(%d, %d).addBox(%s, %s, %s, %s, %s, %s%s)" % (
            u, v, f(c[0]), f(c[1]), f(c[2]), f(c[3]), f(c[4]), f(c[5]),
            ", new CubeDeformation(%s, 0.0F, 0.0F)" % f(c[7]) if c[7] else ""))
    pose = "PartPose.offsetAndRotation(%s, %s, %s, %s, %s, %s)" % tuple(f(x) for x in pivot + rot)
    lines.append("        PartDefinition %sDef = %s.addOrReplaceChild(\"%s\", %s,\n                %s);" % (
        var, pvar, name, "".join(b), pose))

java = f"""package {PKG};

import net.minecraft.client.model.EntityModel;
import net.minecraft.client.model.geom.ModelLayerLocation;
import net.minecraft.client.model.geom.ModelPart;
import net.minecraft.client.model.geom.PartPose;
import net.minecraft.client.model.geom.builders.*;
import net.minecraft.resources.ResourceLocation;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import th.cometmc.scooter.CometScooter;
import th.cometmc.scooter.ScooterEntity;

/** GENERATED by art/gen.py — edit the generator, not this file. */
public class ScooterModel extends EntityModel<ScooterEntity> {{
    public static final ModelLayerLocation LAYER =
            new ModelLayerLocation(new ResourceLocation(CometScooter.MODID, "scooter"), "main");

    private final ModelPart root;
    private final ModelPart front;
    private final ModelPart frontWheel;
    private final ModelPart rearWheel;

    public ScooterModel(ModelPart root) {{
        this.root = root;
        this.front = root.getChild("front");
        this.frontWheel = front.getChild("front_wheel");
        this.rearWheel = root.getChild("body").getChild("rear_wheel");
    }}

    public static LayerDefinition createBodyLayer() {{
        MeshDefinition mesh = new MeshDefinition();
        PartDefinition root = mesh.getRoot();
{chr(10).join(lines)}
        return LayerDefinition.create(mesh, {TEX}, {TEX});
    }}

    /** wheel: wheel spin in radians, steer: handlebar angle in radians (negative = left). */
    public void pose(float wheel, float steer) {{
        frontWheel.xRot = wheel;
        rearWheel.xRot = wheel;
        front.yRot = steer;
    }}

    @Override
    public void setupAnim(ScooterEntity e, float a, float b, float c, float d, float f) {{
    }}

    @Override
    public void renderToBuffer(PoseStack pose, VertexConsumer buf, int light, int overlay,
                               float r, float g, float b, float a) {{
        root.render(pose, buf, light, overlay, r, g, b, a);
    }}
}}
"""
jdir = os.path.join(ROOT, "src/main/java", *PKG.split("."))
os.makedirs(jdir, exist_ok=True)
open(os.path.join(jdir, "ScooterModel.java"), "w").write(java)

# ---------------------------------------------------------------- item icon (16x16 side view)
icon = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
I = icon.load()
FR, FRL, TI, TIL, RIM, CY, OR, DK = (hexc("2c2f36"), hexc("4a4f59"), hexc("18181b"), hexc("2c2c31"),
                                    hexc("7d848f"), hexc("3fe6ff"), hexc("ff7a1a"), hexc("0e0e10"))
def put(x, y, c):
    if 0 <= x < 16 and 0 <= y < 16:
        I[x, y] = c
def wheel_icon(cx, cy):
    for yy in range(-3, 4):
        for xx in range(-3, 4):
            r = math.hypot(xx, yy)
            if r <= 3.2:
                put(cx + xx, cy + yy, TI if r > 2.2 else (TIL if r > 1.2 else RIM))
    for xx, yy in ((-1, -3), (0, -3), (1, -3)):
        put(cx + xx, cy + yy, TIL)
wheel_icon(3, 12)
wheel_icon(12, 12)
for x in range(4, 13):                 # deck
    put(x, 11, FRL if x % 3 else FR)
    put(x, 12, FR)
for x in range(5, 11):
    put(x, 13, OR if x % 2 else DK)
for i in range(11):                    # stem rising from the front wheel, leaning back
    put(3 + i // 5, 10 - i, FRL)
    put(4 + i // 5, 10 - i, FR)
for x in range(2, 8):                  # handlebar
    put(x, 0, FRL)
put(2, 1, DK); put(7, 1, DK)
put(4, 7, CY); put(5, 7, CY)           # LED collar
put(12, 9, FR); put(13, 9, FR); put(14, 10, hexc("ff3b3b"))   # rear fender + brake light
for x in range(11, 15):
    put(x, 8, FRL)
icon.save(os.path.join(tex_dir, "item/scooter.png"))

print("uv rows used:", y + shelf, "of", TEX)
