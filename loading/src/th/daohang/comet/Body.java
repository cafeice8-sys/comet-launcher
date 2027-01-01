package th.daohang.comet;

import java.nio.*;

/** ตัวละครทรงผู้เล่นมายคราฟ นั่งบนเบาะ ขยับเอง ใช้ลายสกินของผู้เล่น */
final class Body {
    private static final float P = 1 / 16f;
    final boolean slim; private final boolean legacy;
    // ชิ้นส่วน: 0 หัว 1 ตัว 2 แขนขวา 3 แขนซ้าย 4 ขาขวา 5 ขาซ้าย
    private static final int[][] DIM = {{8, 8, 8}, {8, 12, 4}, {4, 12, 4}, {4, 12, 4}, {4, 12, 4}, {4, 12, 4}};
    private static final int[][] UV = {{0, 0}, {16, 16}, {40, 16}, {32, 48}, {0, 16}, {16, 48}}, UV2 = {{32, 0}, {16, 32}, {40, 32}, {48, 48}, {0, 32}, {0, 48}};
    // จุดทุกจุด: ชิ้น, ระยะในชิ้น (x ขวาจอ, s ลงล่าง, y หลัง), ทิศ, uv
    private final int[] part; private final float[] lx, ls, ly, nx, ns, ny, uu, vv, infl; private final float[] ao; final int verts, quadsBase;
    final float[] out; private int aoAt;
    private int c = 0;
    private final float[][][] ring = new float[6][][];     // เฟรมตามความยาวชิ้น: จุดกลาง + แกน X,U(ขึ้น),Y(หลัง)
    private final float[][] box = new float[12][];          // กล่องบังแสง
    private int boxes;
    final float[] legAt = new float[4];

    Body(boolean slim, boolean legacy) {
        this.slim = slim; this.legacy = legacy; int n = 0;
        for (int i = 0; i < 6; i++) { int w = w(i), h = DIM[i][1], d = DIM[i][2]; n += 2 * (w * h + d * h + w * d); }
        verts = n * 2 * 4; quadsBase = n;
        part = new int[verts]; lx = new float[verts]; ls = new float[verts]; ly = new float[verts]; nx = new float[verts]; ns = new float[verts]; ny = new float[verts]; uu = new float[verts]; vv = new float[verts]; infl = new float[verts]; ao = new float[verts]; out = new float[verts * 9];
        java.util.Arrays.fill(ao, 1);
        for (int o = 0; o < 2; o++) for (int i = 0; i < 6; i++) faces(i, o);
    }
    private int w(int i) { return slim && (i == 2 || i == 3) ? 3 : DIM[i][0]; }

    private void faces(int i, int o) {
        int w = w(i), h = DIM[i][1], d = DIM[i][2]; int[] t = o == 0 ? UV[i] : UV2[i]; boolean flip = false, gone = false;
        if (legacy) { if (o == 1 && i > 0) gone = true; if (i == 3) { t = UV[2]; flip = true; } if (i == 5) { t = UV[4]; flip = true; } }
        float u = t[0], v = t[1], H = legacy ? 32 : 64, e = o == 0 ? 0 : i == 0 ? .5f : .28f, X = w / 2f, Y = d / 2f;
        for (int b = 0; b < h; b++) {
            for (int a = 0; a < w; a++) { // หน้า หลัง
                quad(i, e, gone, flip, H, new float[][]{{-X + a, b, -Y}, {-X + a + 1, b, -Y}, {-X + a + 1, b + 1, -Y}, {-X + a, b + 1, -Y}}, 0, 0, -1, flip ? u + d + w - a : u + d + a, flip ? -1 : 1, v + d + b);
                quad(i, e, gone, flip, H, new float[][]{{X - a, b, Y}, {X - a - 1, b, Y}, {X - a - 1, b + 1, Y}, {X - a, b + 1, Y}}, 0, 0, 1, flip ? u + 2 * d + 2 * w - a : u + 2 * d + w + a, flip ? -1 : 1, v + d + b);
            }
            for (int a = 0; a < d; a++) { // ข้างซ้ายจอ ขวาจอ
                float l = flip ? u + d + w : u, r = flip ? u : u + d + w;
                quad(i, e, gone, flip, H, new float[][]{{-X, b, Y - a}, {-X, b, Y - a - 1}, {-X, b + 1, Y - a - 1}, {-X, b + 1, Y - a}}, -1, 0, 0, flip ? l + d - a : l + a, flip ? -1 : 1, v + d + b);
                quad(i, e, gone, flip, H, new float[][]{{X, b, -Y + a}, {X, b, -Y + a + 1}, {X, b + 1, -Y + a + 1}, {X, b + 1, -Y + a}}, 1, 0, 0, flip ? r + d - a : r + a, flip ? -1 : 1, v + d + b);
            }
        }
        for (int b = 0; b < d; b++) for (int a = 0; a < w; a++) { // บน ล่าง
            quad(i, e, gone, flip, H, new float[][]{{-X + a, 0, Y - b}, {-X + a + 1, 0, Y - b}, {-X + a + 1, 0, Y - b - 1}, {-X + a, 0, Y - b - 1}}, 0, -1, 0, flip ? u + d + w - a : u + d + a, flip ? -1 : 1, v + b);
            quad(i, e, gone, flip, H, new float[][]{{-X + a, h, Y - b}, {-X + a + 1, h, Y - b}, {-X + a + 1, h, Y - b - 1}, {-X + a, h, Y - b - 1}}, 0, 1, 0, flip ? u + d + 2 * w - a : u + d + w + a, flip ? -1 : 1, v + b);
        }
    }
    private void quad(int i, float e, boolean gone, boolean flip, float H, float[][] q, float a, float b, float d, float u, int du, float v) {
        float X = w(i) / 2f, h = DIM[i][1], Y = DIM[i][2] / 2f;
        for (int k = 0; k < 4; k++) {
            part[c] = i; lx[c] = q[k][0] * (X + e) / X * P; ls[c] = ((q[k][1] - h / 2) * (h / 2 + e) / (h / 2) + h / 2) * P; ly[c] = q[k][2] * (Y + e) / Y * P; if (gone) { lx[c] = ls[c] = ly[c] = 0; }
            nx[c] = a; ns[c] = b; ny[c] = d; infl[c] = e; uu[c] = (u + (k == 1 || k == 2 ? du : 0)) / 64; vv[c] = (v + (k > 1 ? 1 : 0)) / H; c++;
        }
    }

    // ---- คณิตศาสตร์สั้นๆ ----
    private static float[] v(double a, double b, double c) { return new float[]{(float) a, (float) b, (float) c}; }
    private static float[] add(float[] a, float[] b, double k) { return v(a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k); }
    private static float dot(float[] a, float[] b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    private static float[] cross(float[] a, float[] b) { return v(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]); }
    private static float[] nrm(float[] a) { double l = Math.sqrt(dot(a, a)); return l < 1e-6 ? v(1, 0, 0) : v(a[0] / l, a[1] / l, a[2] / l); }
    private static float[] mix(float[] a, float[] b, double t) { return v(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); }
    private static double ss(double a, double b, double x) { double t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
    private static double sm(double t) { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); }

    /** แกนของชิ้น: dir = ทิศจากบนลงล่าง, x = แกนขวาจอ */
    private static float[][] frame(float[] dir, float[] x) { float[] up = v(-dir[0], -dir[1], -dir[2]); float[] X = nrm(add(x, up, -dot(x, up))); return new float[][]{X, up, cross(up, X)}; }
    private void bone(int i, float[] top, float[][] f) {
        int h = DIM[i][1]; ring[i] = new float[h + 1][]; for (int s = 0; s <= h; s++) ring[i][s] = pack(add(top, f[1], -s * P), f);
        occ(add(top, f[1], -h * P / 2), f, w(i) * P / 2, h * P / 2, DIM[i][2] * P / 2);
    }
    private static float[] pack(float[] p, float[][] f) { return new float[]{p[0], p[1], p[2], f[0][0], f[0][1], f[0][2], f[1][0], f[1][1], f[1][2], f[2][0], f[2][1], f[2][2]}; }
    private void occ(float[] c, float[][] f, float a, float b, float d) { box[boxes++] = new float[]{c[0], c[1], c[2], f[0][0], f[0][1], f[0][2], f[1][0], f[1][1], f[1][2], f[2][0], f[2][1], f[2][2], a, b, d}; }

    /** แขนขางอได้ เหมือนข้อศอกและเข่าจริง */
    private void limb(int i, float[] a, float[] target, float[] pole, int joint, int sign) {
        int h = DIM[i][1]; double l1 = joint * P, l2 = (h - joint) * P; float[] to = add(target, a, -1); double L = Math.sqrt(dot(to, to)); float[] d = nrm(to); L = Math.min(L, (l1 + l2) * .998);
        double ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L); ca = Math.max(-1, Math.min(1, ca)); double sa = Math.sqrt(1 - ca * ca);
        float[] side = nrm(add(pole, d, -dot(pole, d))), el = add(add(a, d, ca * l1), side, sa * l1), end = add(a, d, L);
        float[] d1 = nrm(add(el, a, -1)), d2 = nrm(add(end, el, -1)), n = nrm(cross(d, side)); if (sign < 0) n = v(-n[0], -n[1], -n[2]);
        float[][] f1 = frame(d1, n), f2 = frame(d2, n); ring[i] = new float[h + 1][]; double band = 1.15;
        float[] k0 = add(a, d1, l1 - band * P), k2 = add(el, d2, band * P);
        for (int s = 0; s <= h; s++) {
            double t = (s - (joint - band)) / (2 * band);
            if (t <= 0) ring[i][s] = pack(add(a, d1, s * P), f1);
            else if (t >= 1) ring[i][s] = pack(add(el, d2, (s - joint) * P), f2);
            else { float[] p = add(add(v(0, 0, 0), k0, (1 - t) * (1 - t)), el, 2 * t * (1 - t)); p = add(p, k2, t * t); float[] dd = nrm(mix(d1, d2, t)); ring[i][s] = pack(p, frame(dd, n)); }
        }
        float hw = w(i) * P / 2, hd = 2 * P; occ(mix(a, el, .5), f1, hw, (float) l1 / 2, hd); occ(mix(el, end, .5), f2, hw, (float) l2 / 2, hd);
    }

    /** ท่านั่ง: 0 ประสานมือมองกล้อง, 1 เท้าหัวหลับ สลับกันช้าๆ */
    void pose(double t) {
        boxes = 0; double cyc = t % 17.0, b = sm((cyc - 7.2) / 1.5) - sm((cyc - 15.2) / 1.5);
        double br = Math.sin(t * 1.55), sw = Math.sin(t * .83 + .6) * .6 + Math.sin(t * 1.31) * .4, jig = Math.sin(t * 9.1) * .0011 + Math.sin(t * 13.7 + 1) * .0008;
        double lean = lerp(.30, .46, b) + br * .010, tx = sw * .010 + lerp(0, -.035, b), roll = sw * .010 + lerp(0, -.05, b);
        float[] hip = v(0, .64, .545 + jig), up = nrm(v(roll + tx, -Math.sin(lean), Math.cos(lean))), dn = v(-up[0], -up[1], -up[2]); double yawT = sw * .02 + lerp(.0, .10, b);
        float[][] T = frame(dn, v(Math.cos(yawT), Math.sin(yawT), 0)); double tl = .75 + br * .004; float[] neck = add(hip, up, tl); bone(1, neck, T);
        // หัว: มองกล้อง มีเหลือบซ้ายขวา / ก้มซบมือ
        double look = .30 * (ss(2.6, 3.2, cyc) - ss(4.6, 5.3, cyc)), nod = .02 * Math.sin(t * .9);
        double pitch = lerp(.03 + nod, .62 + br * .012, b), yaw = lerp(look + sw * .03, .20, b), rl = lerp(.045 * Math.sin(t * .5) + .035, -.30, b); // rl: เอียงคอ
        float[] hu = nrm(v(Math.sin(rl) * Math.cos(pitch), -Math.sin(pitch), Math.cos(pitch) * Math.cos(rl))), hx = v(Math.cos(yaw), Math.sin(yaw), -Math.sin(rl) * .5);
        float[][] Hf = frame(v(-hu[0], -hu[1], -hu[2]), hx); float[] base = add(add(neck, up, -.012), T[2], -.035); bone(0, add(base, hu, .5), Hf);
        float aw = w(2) * P / 2 + .25f;
        for (int s = -1; s <= 1; s += 2) {
            float[] sh = add(add(neck, up, -.10), T[0], s * (aw + .002f)); int i = s < 0 ? 2 : 3;
            float[] ha = v(s * .050 + tx * .5, .030 - (s < 0 ? .035 : -.03), .690 + br * .004), pa = v(s * 1.25, .10, -.35);
            float[] hb, pb;
            if (s < 0) { float[] fc = add(add(add(base, hu, .33), Hf[2], -.30), Hf[0], -.10); hb = fc; pb = v(-1.0, -.35, -1.0); }
            else { hb = v(.33, .10, .655 + br * .003); pb = v(1.3, .35, .15); }
            limb(i, sh, mix(ha, hb, b), mix(pa, pb, b), 6, 1);
            float[] hp = v(s * .130, .615, .60 + jig), ft = v(s * lerp(.185, .20, b), lerp(.245, .255, b) + (s < 0 ? -.03 : .02), .045);
            limb(s < 0 ? 4 : 5, hp, ft, v(s * .10, -1, .9), 5, -1);
            int q = s < 0 ? 0 : 2; double z = .17; float[] r = ring[s < 0 ? 4 : 5][9]; legAt[q] = r[0]; legAt[q + 1] = r[1];
        }
    }
    private static double lerp(double a, double b, double t) { return a + (b - a) * t; }

    private static final int ND = 22; private static final float[][] DIR = new float[ND][];
    static { for (int i = 0; i < ND; i++) { double z = Math.sqrt((i + .5) / ND), a = i * 2.39996, r = Math.sqrt(1 - z * z); DIR[i] = v(r * Math.cos(a), r * Math.sin(a), z); } }
    private float shade(int p, float[] q, float[] n) {
        float[] a = nrm(Math.abs(n[2]) > .8 ? cross(n, v(1, 0, 0)) : cross(n, v(0, 0, 1))), b = cross(n, a); float s = 0; float ox = q[0] + n[0] * .012f, oy = q[1] + n[1] * .012f, oz = q[2] + n[2] * .012f;
        for (float[] d : DIR) {
            float x = a[0] * d[0] + b[0] * d[1] + n[0] * d[2], y = a[1] * d[0] + b[1] * d[1] + n[1] * d[2], z = a[2] * d[0] + b[2] * d[1] + n[2] * d[2], near = .9f;
            for (int k = 0; k < boxes; k++) near = Math.min(near, hit(box[k], ox, oy, oz, x, y, z));
            if (z < 0) { float t = (.54f - oz) / z; if (t > 0 && oy + y * t > .42f) near = Math.min(near, t); } // เบาะ
            if (y > 0) near = Math.min(near, (1.08f - oy) / y * (oz + z * (1.08f - oy) / y < 1.4f ? 1 : 9));
            float k = near / .9f; s += k >= 1 ? 1 : k * .72f;
        }
        return s / ND;
    }
    private static float hit(float[] b, float x, float y, float z, float dx, float dy, float dz) {
        float px = x - b[0], py = y - b[1], pz = z - b[2], t0 = -1e9f, t1 = 1e9f;
        for (int k = 0; k < 3; k++) {
            int i = 3 + k * 3; float o = px * b[i] + py * b[i + 1] + pz * b[i + 2], d = dx * b[i] + dy * b[i + 1] + dz * b[i + 2], h = b[12 + k] - .004f;
            if (Math.abs(d) < 1e-6f) { if (Math.abs(o) > h) return 9; continue; }
            float a = (-h - o) / d, c = (h - o) / d; if (a > c) { float s = a; a = c; c = s; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return 9;
        }
        return t1 < 0 ? 9 : t0 > 0 ? t0 : 9;   // เริ่มในกล่องตัวเอง ไม่นับ
    }

    /** คำนวณตำแหน่งจริงของทุกจุด เงาซอกทำทีละส่วนเพื่อไม่ให้หนักเครื่อง */
    void skin(boolean all) {
        int base = quadsBase * 4, step = all ? base : base / 16; float[] q = new float[3], n = new float[3];
        for (int i = 0; i < verts; i++) {
            float[][] R = ring[part[i]]; int h = R.length - 1; float s = ls[i] * 16; int k = s <= 0 ? 0 : s >= h ? h : (int) s; float f = k < h ? Math.max(0, Math.min(1, s - k)) : 0; float[] a = R[k], b = R[Math.min(h, k + 1)];
            float over = s < 0 ? s / 16 : s > h ? (s - h) / 16 : 0;
            for (int m = 0; m < 3; m++) {
                float X = a[3 + m] + (b[3 + m] - a[3 + m]) * f, U = a[6 + m] + (b[6 + m] - a[6 + m]) * f, Y = a[9 + m] + (b[9 + m] - a[9 + m]) * f;
                q[m] = a[m] + (b[m] - a[m]) * f + X * lx[i] + Y * ly[i] - U * over; n[m] = X * nx[i] + Y * ny[i] - U * ns[i];
            }
            int o = i * 9; out[o] = q[0]; out[o + 1] = q[1]; out[o + 2] = q[2]; out[o + 3] = n[0]; out[o + 4] = n[1]; out[o + 5] = n[2]; out[o + 6] = uu[i]; out[o + 7] = vv[i];
            if (i < base && (all || (i - aoAt + base) % base < step)) { float g = shade(part[i], q, nrm(n)); ao[i] = all ? g : ao[i] + (g - ao[i]) * .7f; ao[i + base] = ao[i]; }
            out[o + 8] = ao[i];
        }
        if (!all) aoAt = (aoAt + step) % base;
    }
}
