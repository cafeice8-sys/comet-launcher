package th.daohang.comet;

import java.io.InputStream;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.ConcurrentLinkedQueue;
import org.lwjgl.stb.STBImage;
import org.lwjgl.system.*;
import static org.lwjgl.opengl.GL32C.*;

/** ตู้รถไฟน้ำท่วม: ตัวละครของผู้เล่นนั่งรอระหว่างโหลดเกม */
final class Scene {
    private static final int P0 = 0, P1 = 1, P2 = 2, PM = 3, CLOUD = 4, TEXT = 5, NOISE = 6, SKIN = 7, NT = 8;
    private static final float WL = .17f, TAN = .291f, ZF = 1.14f; private static final double[] CAM = {0, -4.9, 1.52}, AIM = {0, .6, 1.12};

    private record Img(int slot, int w, int h, int ch, ByteBuffer px) { void free() { if (slot == NOISE) MemoryUtil.memFree(px); else STBImage.stbi_image_free(px); } }
    private final ConcurrentLinkedQueue<Img> todo = new ConcurrentLinkedQueue<>();
    private final int[] tex = new int[NT];
    private final Map<String, int[]> rc = new HashMap<>();
    private final Map<String, String> sh = new HashMap<>();
    private final Map<String, Integer> loc = new HashMap<>();
    private int tw = 1, th = 1, cur, pWorld, pSky, pMan, pWater, pFinal, vWorld, vMan, vNone, bWorld, iWorld, bMan, iMan, nWorld;
    private int fMs, fSc, fRf, rCol, rDep, rDepS, rRfD, tSc, tRf, sw, sh_, rw, rh, ms; private boolean checked;
    private volatile Throwable bad; private volatile boolean dead;
    private volatile ByteBuffer mesh, idx; private volatile Body body; private FloatBuffer fb; private final float[] probe = new float[27];
    private double clock, slow = 1 / 60.; private long last; private float fade; private int low;
    private int st = -1, stPrev = -1; private double stT;
    private final float[] R = new float[36], Q = new float[36], A = new float[9]; private int nq;
    private final FloatBuffer m16 = MemoryUtil.memAllocFloat(16);
    String skinFrom = "";
    /** โทนฉาก: ฟ้าล่าง ฟ้าบน เมฆ | แสงในรถ | แสงตัวละคร | น้ำลึก | ประกายน้ำ | {แทน, ดาว} | โทนรวม */
    private static final double[][][] MOODS = {
        {{1.15, 2.1, 2.9}, {.24, .82, 2.0}, {2.6, 3.1, 3.5}, {1, 1, 1}, {1, 1, 1}, {.008, .060, .26}, {.55, 1.25, 1.75}, {0, 0}, {.80, .84, .90}},
        {{2.3, .80, .26}, {.42, .24, .62}, {2.3, .92, .55}, {1.55, .78, .62}, {1.18, .84, .74}, {.045, .040, .16}, {1.9, .95, .60}, {1, 0}, {.84, .80, .86}},
        {{.05, .12, .34}, {.008, .020, .085}, {.055, .10, .26}, {.20, .27, .47}, {.36, .41, .56}, {.003, .016, .085}, {.14, .40, .9}, {2, 1}, {.95, .97, 1.0}}};
    private double[][] mood = MOODS[0];
    void style(String s) { mood = MOODS["sunset".equals(s) ? 1 : "night".equals(s) ? 2 : 0]; }

    Scene() { Thread t = new Thread(this::load, "Daohang loading art"); t.setDaemon(true); t.start(); }
    private static byte[] bytes(String n) throws Exception {
        try (InputStream in = Scene.class.getResourceAsStream(n)) { if (in == null) throw new java.io.FileNotFoundException(n); return in.readAllBytes(); }
    }
    private static Img img(int slot, String n, byte[] b, int ch) {
        ByteBuffer d = MemoryUtil.memAlloc(b.length); d.put(b).flip(); int[] w = new int[1], h = new int[1], c = new int[1];
        try { ByteBuffer p = STBImage.stbi_load_from_memory(d, w, h, c, ch); if (p == null) throw new IllegalStateException(n + ": " + STBImage.stbi_failure_reason()); return new Img(slot, w[0], h[0], ch, p); }
        finally { MemoryUtil.memFree(d); }
    }
    private void put(Img i) { if (dead) i.free(); else todo.add(i); }
    private void load() {
        try {
            for (String l : new String(bytes("text.txt"), StandardCharsets.UTF_8).split("\\R")) {
                String[] a = l.trim().split(" ");
                if (a.length == 2) { tw = Integer.parseInt(a[0]); th = Integer.parseInt(a[1]); }
                else if (a.length == 5) rc.put(a[0], new int[]{Integer.parseInt(a[1]), Integer.parseInt(a[2]), Integer.parseInt(a[3]), Integer.parseInt(a[4])});
            }
            for (String n : new String[]{"world.vsh", "world.fsh", "sky.vsh", "sky.fsh", "man.vsh", "man.fsh", "water.vsh", "water.fsh", "final.fsh"}) sh.put(n, new String(bytes(n), StandardCharsets.UTF_8));
            String[] pr = new String(bytes("probe.txt"), StandardCharsets.UTF_8).trim().split("\\s+"); for (int i = 0; i < 27; i++) probe[i] = Float.parseFloat(pr[i]);
            put(img(TEXT, "text", bytes("text.png"), 1)); put(noise());
            Wear w = Wear.find(); Img s;
            try { s = img(SKIN, "skin", w.png, 4); } catch (RuntimeException e) { w = null; s = img(SKIN, "skin", bytes("skin.png"), 4); }   // สกินเสีย ใช้ตัวสำรอง
            skinFrom = w == null ? "default" : w.from; Body b = new Body(w != null && w.slim, s.h < s.w); b.pose(0); b.skin(true); put(s); body = b;
            byte[] m = bytes("mesh.bin"); ByteBuffer h = ByteBuffer.wrap(m).order(ByteOrder.LITTLE_ENDIAN); int nv = h.getInt(), ni = h.getInt();
            ByteBuffer a = MemoryUtil.memAlloc(nv * 8), x = MemoryUtil.memAlloc(ni * 4); a.put(m, 8, nv * 8).flip(); x.put(m, 8 + nv * 8, ni * 4).flip(); idx = x; mesh = a;
            put(img(P1, "p1", bytes("p1.jpg"), 3)); put(img(P2, "p2", bytes("p2.jpg"), 3)); put(img(P0, "p0", bytes("p0.jpg"), 3)); put(img(PM, "pm", bytes("pm.jpg"), 3)); put(img(CLOUD, "cloud", bytes("cloud.jpg"), 3));
        } catch (Throwable t) { bad = t; }
    }

    /** ลายสุ่มต่อขอบได้ ใช้ทำคลื่นน้ำ */
    private static float hs(int x, int y, int s) { int h = x * 374761393 + y * 668265263 + s * 1274126177 + 12345; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16; return (h & 0xffff) / 65535f; }
    private static Img noise() {
        int S = 256; ByteBuffer p = MemoryUtil.memAlloc(S * S);
        for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) {
            float g = 0, amp = 1, tot = 0;
            for (int o = 0; o < 3; o++) {
                int c = 16 << o; float fx = x * c / (float) S, fy = y * c / (float) S; int i = (int) fx, j = (int) fy, i1 = (i + 1) % c, j1 = (j + 1) % c; float f = fx - i, q = fy - j; f = f * f * f * (f * (f * 6 - 15) + 10); q = q * q * q * (q * (q * 6 - 15) + 10);
                g += amp * ((hs(i, j, o) * (1 - f) + hs(i1, j, o) * f) * (1 - q) + (hs(i, j1, o) * (1 - f) + hs(i1, j1, o) * f) * q); tot += amp; amp *= .30f;
            }
            p.put(y * S + x, (byte) (int) (g / tot * 255 + .5f));
        }
        return new Img(NOISE, S, S, 1, p);
    }

    // ---- เครื่องมือ OpenGL ----
    private static int shader(int type, String s) {
        int i = glCreateShader(type); glShaderSource(i, s); glCompileShader(i);
        if (glGetShaderi(i, GL_COMPILE_STATUS) == 0) { String e = glGetShaderInfoLog(i); glDeleteShader(i); throw new IllegalStateException("shader: " + e); }
        return i;
    }
    private int program(String vs, String fs, String... at) {
        int v = shader(GL_VERTEX_SHADER, vs == null ? "#version 150 core\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}\n" : sh.get(vs)), f = shader(GL_FRAGMENT_SHADER, sh.get(fs)), p = glCreateProgram();
        glAttachShader(p, v); glAttachShader(p, f); glBindFragDataLocation(p, 0, "o"); for (int i = 0; i < at.length; i++) glBindAttribLocation(p, i, at[i]); glLinkProgram(p); glDeleteShader(v); glDeleteShader(f);
        if (glGetProgrami(p, GL_LINK_STATUS) == 0) throw new IllegalStateException(fs + " link: " + glGetProgramInfoLog(p));
        return p;
    }
    private void build() {
        pWorld = program("world.vsh", "world.fsh", "a"); pSky = program("sky.vsh", "sky.fsh"); pMan = program("man.vsh", "man.fsh", "a", "n", "t"); pWater = program("water.vsh", "water.fsh"); pFinal = program(null, "final.fsh");
        vNone = glGenVertexArrays(); vWorld = glGenVertexArrays(); vMan = glGenVertexArrays();
        glBindVertexArray(vWorld); bWorld = glGenBuffers(); iWorld = glGenBuffers(); glBindBuffer(GL_ARRAY_BUFFER, bWorld); glBufferData(GL_ARRAY_BUFFER, mesh, GL_STATIC_DRAW); glBindBuffer(GL_ELEMENT_ARRAY_BUFFER, iWorld); glBufferData(GL_ELEMENT_ARRAY_BUFFER, idx, GL_STATIC_DRAW);
        nWorld = idx.remaining() / 4; glEnableVertexAttribArray(0); glVertexAttribPointer(0, 4, GL_SHORT, false, 8, 0L); MemoryUtil.memFree(mesh); MemoryUtil.memFree(idx); mesh = idx = null;
        int nv = body.verts, q = nv / 4; fb = MemoryUtil.memAllocFloat(nv * 9); IntBuffer ib = MemoryUtil.memAllocInt(q * 6); for (int i = 0; i < q; i++) { int k = i * 4; ib.put(k).put(k + 1).put(k + 2).put(k).put(k + 2).put(k + 3); } ib.flip();
        glBindVertexArray(vMan); bMan = glGenBuffers(); iMan = glGenBuffers(); glBindBuffer(GL_ARRAY_BUFFER, bMan); glBufferData(GL_ARRAY_BUFFER, nv * 36L, GL_STREAM_DRAW); glBindBuffer(GL_ELEMENT_ARRAY_BUFFER, iMan); glBufferData(GL_ELEMENT_ARRAY_BUFFER, ib, GL_STATIC_DRAW); MemoryUtil.memFree(ib);
        for (int i = 0; i < 3; i++) { glEnableVertexAttribArray(i); glVertexAttribPointer(i, 3, GL_FLOAT, false, 36, i * 12L); }
        glBindVertexArray(0);
    }
    private void target(int w, int h) {
        int lv = slow > .045 ? 2 : slow > .030 ? 1 : 0; if (lv > low && clock > 2.5) { low = lv; }   // เครื่องช้า ลดความละเอียดให้เอง
        int W = low == 2 ? w * 2 / 3 : w, H = low == 2 ? h * 2 / 3 : h, M = low == 0 ? 4 : 0;
        if (fMs != 0 && W == sw && H == sh_ && M == ms) return;
        drop(); sw = W; sh_ = H; rw = Math.max(16, W / (low > 0 ? 3 : 2)); rh = Math.max(16, H / (low > 0 ? 3 : 2)); M = Math.min(M, glGetInteger(GL_MAX_SAMPLES)); ms = low == 0 ? 4 : 0;
        tSc = tex2(W, H, true); tRf = tex2(rw, rh, true); fSc = glGenFramebuffers(); fRf = glGenFramebuffers(); rRfD = rb(0, GL_DEPTH_COMPONENT24, rw, rh);
        bind(fRf); glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, tRf, 0); glFramebufferRenderbuffer(GL_FRAMEBUFFER, GL_DEPTH_ATTACHMENT, GL_RENDERBUFFER, rRfD); ok();
        bind(fSc); glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, tSc, 0);
        if (M > 1) { ok(); fMs = glGenFramebuffers(); bind(fMs); rCol = rb(M, GL_RGB10_A2, W, H); rDep = rb(M, GL_DEPTH_COMPONENT24, W, H); glFramebufferRenderbuffer(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_RENDERBUFFER, rCol); glFramebufferRenderbuffer(GL_FRAMEBUFFER, GL_DEPTH_ATTACHMENT, GL_RENDERBUFFER, rDep); ok(); }
        else { rDepS = rb(0, GL_DEPTH_COMPONENT24, W, H); glFramebufferRenderbuffer(GL_FRAMEBUFFER, GL_DEPTH_ATTACHMENT, GL_RENDERBUFFER, rDepS); ok(); fMs = fSc; }
    }
    private static void bind(int f) { glBindFramebuffer(GL_FRAMEBUFFER, f); }
    private static void ok() { int s = glCheckFramebufferStatus(GL_FRAMEBUFFER); if (s != GL_FRAMEBUFFER_COMPLETE) throw new IllegalStateException("framebuffer " + s); }
    private static int rb(int m, int fmt, int w, int h) { int r = glGenRenderbuffers(); glBindRenderbuffer(GL_RENDERBUFFER, r); if (m > 1) glRenderbufferStorageMultisample(GL_RENDERBUFFER, m, fmt, w, h); else glRenderbufferStorage(GL_RENDERBUFFER, fmt, w, h); return r; }
    private static int tex2(int w, int h, boolean mip) {
        int t = glGenTextures(), pbo = glGetInteger(GL_PIXEL_UNPACK_BUFFER_BINDING); glBindTexture(GL_TEXTURE_2D, t); if (pbo != 0) glBindBuffer(GL_PIXEL_UNPACK_BUFFER, 0);
        glTexImage2D(GL_TEXTURE_2D, 0, GL_RGB10_A2, w, h, 0, GL_RGBA, GL_UNSIGNED_BYTE, (ByteBuffer) null); if (pbo != 0) glBindBuffer(GL_PIXEL_UNPACK_BUFFER, pbo);
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR_MIPMAP_LINEAR); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_LINEAR); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE); return t;
    }
    private void drop() {
        if (fMs != 0 && fMs != fSc) glDeleteFramebuffers(fMs); for (int f : new int[]{fSc, fRf}) if (f != 0) glDeleteFramebuffers(f); for (int r : new int[]{rCol, rDep, rDepS, rRfD}) if (r != 0) glDeleteRenderbuffers(r); for (int t : new int[]{tSc, tRf}) if (t != 0) glDeleteTextures(t);
        fMs = fSc = fRf = rCol = rDep = rDepS = rRfD = tSc = tRf = 0;
    }
    private void use(int p) { cur = p; glUseProgram(p); }
    private void sampler(int unit, String name, int t) { glActiveTexture(GL_TEXTURE0 + unit); glBindTexture(GL_TEXTURE_2D, t); glUniform1i(u(name), unit); }
    private int u(String k) { return loc.computeIfAbsent(cur + k, q -> glGetUniformLocation(cur, k)); }
    private void f1(String k, double v) { glUniform1f(u(k), (float) v); }
    private void f2(String k, double a, double b) { glUniform2f(u(k), (float) a, (float) b); }
    private void f3(String k, double... a) { glUniform3f(u(k), (float) a[0], (float) a[1], (float) a[2]); }
    private void mat(String k, float[] m) { m16.clear(); m16.put(m).flip(); glUniformMatrix4fv(u(k), false, m16); }

    private void upload(Img i) {
        int[] ps = {GL_UNPACK_ALIGNMENT, GL_UNPACK_ROW_LENGTH, GL_UNPACK_SKIP_ROWS, GL_UNPACK_SKIP_PIXELS}, old = new int[4];
        for (int k = 0; k < 4; k++) { old[k] = glGetInteger(ps[k]); glPixelStorei(ps[k], k == 0 ? 1 : 0); }
        int pbo = glGetInteger(GL_PIXEL_UNPACK_BUFFER_BINDING); if (pbo != 0) glBindBuffer(GL_PIXEL_UNPACK_BUFFER, 0);
        int t = glGenTextures(); glBindTexture(GL_TEXTURE_2D, t); boolean rep = i.slot == NOISE || i.slot == CLOUD;
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR_MIPMAP_LINEAR); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, i.slot == SKIN ? GL_NEAREST : GL_LINEAR);
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, rep ? GL_REPEAT : GL_CLAMP_TO_EDGE); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, i.slot == NOISE ? GL_REPEAT : GL_CLAMP_TO_EDGE);
        if (i.slot == SKIN) { int lv = 0; while ((i.w >> lv) > 64) lv++; glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAX_LEVEL, lv); if (lv == 0) glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_NEAREST); }
        glTexImage2D(GL_TEXTURE_2D, 0, i.ch == 1 ? GL_R8 : i.ch == 3 ? GL_RGB8 : GL_RGBA8, i.w, i.h, 0, i.ch == 1 ? GL_RED : i.ch == 3 ? GL_RGB : GL_RGBA, GL_UNSIGNED_BYTE, i.px);
        glGenerateMipmap(GL_TEXTURE_2D);
        i.free(); tex[i.slot] = t;
        for (int k = 0; k < 4; k++) glPixelStorei(ps[k], old[k]); if (pbo != 0) glBindBuffer(GL_PIXEL_UNPACK_BUFFER, pbo);
    }
    private static double cl(double x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    private double glyph(String k, double x, double y, double s, double a) {
        int[] r = rc.get(k); if (r == null || nq > 8) return 0; int o = nq * 4;
        R[o] = (float) x; R[o + 1] = (float) y; R[o + 2] = (float) (r[2] * s); R[o + 3] = (float) (r[3] * s);
        Q[o] = r[0] / (float) tw; Q[o + 1] = r[1] / (float) th; Q[o + 2] = r[2] / (float) tw; Q[o + 3] = r[3] / (float) th; A[nq++] = (float) a; return r[2] * s;
    }

    /** กล้องมองไปที่จุดเป้า: แกน z ชี้ขึ้น */
    private static float[] view(double[] c, double[] a, double tx, double ty) {
        double fx = a[0] - c[0], fy = a[1] - c[1], fz = a[2] - c[2], l = Math.sqrt(fx * fx + fy * fy + fz * fz); fx /= l; fy /= l; fz /= l; double rx = fy, ry = -fx, rl = Math.sqrt(rx * rx + ry * ry); rx /= rl; ry /= rl;
        double ux = ry * fz, uy = -rx * fz, uz = rx * fy - ry * fx, n = .3, f = 40, A = (f + n) / (f - n), B = -2 * f * n / (f - n), dr = rx * c[0] + ry * c[1], du = ux * c[0] + uy * c[1] + uz * c[2], df = fx * c[0] + fy * c[1] + fz * c[2];
        return new float[]{(float) (rx / tx), (float) (ux / ty), (float) (fx * A), (float) fx, (float) (ry / tx), (float) (uy / ty), (float) (fy * A), (float) fy, 0, (float) (uz / ty), (float) (fz * A), (float) fz, (float) (-dr / tx), (float) (-du / ty), (float) (-df * A + B), (float) -df};
    }
    private static final float[] PLATE = view(CAM, AIM, TAN * ZF * 2800 / 1280, TAN * ZF);

    private void world(float[] vp, double[] eye, boolean mir) {
        glDisable(GL_DEPTH_TEST); glDepthMask(false); glBindVertexArray(vNone); use(pSky); mat("VP", vp); f1("mir", mir ? 1 : 0); f1("time", clock); f1("go", clock + 20); f3("sky0", mood[0]); f3("sky1", mood[1]); f3("cloud", mood[2]); f1("star", mood[7][1]); sampler(0, "CL", tex[CLOUD]); glDrawArrays(GL_TRIANGLE_STRIP, 0, 4);
        glEnable(GL_DEPTH_TEST); glDepthMask(true); use(pWorld); mat("VP", vp); mat("P0", PLATE); f1("mir", mir ? 1 : 0); f1("time", clock); f3("tint", mood[3]); f3("eye", eye); sampler(0, "A0", tex[P0]); sampler(1, "A1", tex[P1]); sampler(2, "A2", tex[P2]); sampler(3, "AM", tex[PM]);
        glBindVertexArray(vWorld); glDrawElements(GL_TRIANGLES, nWorld, GL_UNSIGNED_INT, 0L);
        use(pMan); mat("VP", vp); f1("mir", mir ? 1 : 0); f1("time", clock); f3("tint", mood[4]); f3("eye", eye); glUniform3fv(u("SH"), probe); sampler(0, "SK", tex[SKIN]); glBindVertexArray(vMan); int n = body.quadsBase * 6;
        f1("outer", 0); glDrawElements(GL_TRIANGLES, n, GL_UNSIGNED_INT, 0L); f1("outer", 1); glDrawElements(GL_TRIANGLES, n, GL_UNSIGNED_INT, n * 4L);
    }

    void draw(int w, int h, double p, int stage) { long now = System.nanoTime(); double dt = last == 0 ? 0 : Math.min(.05, (now - last) / 1e9); last = now; draw(w, h, p, stage, dt); }
    void draw(int w, int h, double p, int stage, double dt) {
        if (bad != null) throw new IllegalStateException("art", bad);
        int oProg = glGetInteger(GL_CURRENT_PROGRAM), oVao = glGetInteger(GL_VERTEX_ARRAY_BINDING), oUnit = glGetInteger(GL_ACTIVE_TEXTURE), oDraw = glGetInteger(GL_DRAW_FRAMEBUFFER_BINDING), oRead = glGetInteger(GL_READ_FRAMEBUFFER_BINDING), oAb = glGetInteger(GL_ARRAY_BUFFER_BINDING), oRb = glGetInteger(GL_RENDERBUFFER_BINDING), oFn = glGetInteger(GL_DEPTH_FUNC); int[] oTex = new int[4], vp = new int[4]; glGetIntegerv(GL_VIEWPORT, vp); float[] oCc = new float[4]; glGetFloatv(GL_COLOR_CLEAR_VALUE, oCc);
        for (int i = 0; i < 4; i++) { glActiveTexture(GL_TEXTURE0 + i); oTex[i] = glGetInteger(GL_TEXTURE_BINDING_2D); }
        boolean sci = glIsEnabled(GL_SCISSOR_TEST), dep = glIsEnabled(GL_DEPTH_TEST), cull = glIsEnabled(GL_CULL_FACE), bl = glIsEnabled(GL_BLEND), dm = glGetBoolean(GL_DEPTH_WRITEMASK), srgb = glIsEnabled(GL_FRAMEBUFFER_SRGB);
        glDisable(GL_SCISSOR_TEST); glDisable(GL_DEPTH_TEST); glDisable(GL_CULL_FACE); glDisable(GL_BLEND); glDisable(GL_FRAMEBUFFER_SRGB);
        try {
            glActiveTexture(GL_TEXTURE0); Img im = todo.poll(); if (im != null) upload(im);
            for (int t : tex) if (t == 0) return;
            if (pFinal == 0) build();
            clock += dt; if (dt > 0) slow += (dt - slow) * .03; fade = (float) Math.min(1, fade + dt / 1.1); target(w, h);
            body.pose(clock); body.skin(false); fb.clear(); fb.put(body.out).flip(); glBindVertexArray(vMan); glBindBuffer(GL_ARRAY_BUFFER, bMan); glBufferData(GL_ARRAY_BUFFER, body.verts * 36L, GL_STREAM_DRAW); glBufferSubData(GL_ARRAY_BUFFER, 0L, fb);
            // กล้องโยกช้าๆ ตามรถไฟ ใกล้ไกลเล็กน้อย
            double as = w / (double) h, z = as < 1.5 ? 1.5 / as : as > 2.0 ? 2.0 / as : 1, ty = TAN * 1.10 * Math.min(z, 1.06) * (as > 2.0 ? 1 : 1), s1 = Math.sin(clock * .23 - .3), s2 = Math.sin(clock * .31), jig = Math.sin(clock * 9.1) * .0016;
            double[] c = {CAM[0] + s1 * .34, CAM[1] + .10 * s2, CAM[2] + .035 * Math.sin(clock * .19) + jig}, a = {s1 * .07, .6, AIM[2] - .09 + jig + .006 * s2}; float[] V = view(c, a, ty * as, ty);
            glDepthFunc(GL_LESS); glClearColor(0, 0, 0, 1);
            bind(fRf); glViewport(0, 0, rw, rh); glDepthMask(true); glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT); world(V, c, true);
            glActiveTexture(GL_TEXTURE0); glBindTexture(GL_TEXTURE_2D, tRf); glGenerateMipmap(GL_TEXTURE_2D);
            bind(fMs); glViewport(0, 0, sw, sh_); glDepthMask(true); glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT); world(V, c, false);
            use(pWater); mat("VP", V); f1("time", clock); f3("eye", c); f3("deep", mood[5]); f3("glint", mood[6]); glUniform4f(u("leg"), body.legAt[0], body.legAt[1], body.legAt[2], body.legAt[3]); sampler(0, "RF", tRf); sampler(1, "NZ", tex[NOISE]); glBindVertexArray(vNone); glDrawArrays(GL_TRIANGLE_STRIP, 0, 4);
            glDisable(GL_DEPTH_TEST); glDepthMask(false);
            if (fMs != fSc) { glBindFramebuffer(GL_READ_FRAMEBUFFER, fMs); glBindFramebuffer(GL_DRAW_FRAMEBUFFER, fSc); glBlitFramebuffer(0, 0, sw, sh_, 0, 0, sw, sh_, GL_COLOR_BUFFER_BIT, GL_NEAREST); }
            glActiveTexture(GL_TEXTURE0); glBindTexture(GL_TEXTURE_2D, tSc); glGenerateMipmap(GL_TEXTURE_2D);
            glBindFramebuffer(GL_DRAW_FRAMEBUFFER, oDraw); glBindFramebuffer(GL_READ_FRAMEBUFFER, oRead); glViewport(0, 0, w, h);
            use(pFinal); f2("res", w, h); f1("time", clock); f1("fade", fade * fade * (3 - 2 * fade)); f1("prog", p); f3("grade", mood[8]); f3("lift", .0, .010, .030); f1("sat", 1.16);
            if (stage != st) { stPrev = st; st = stage; stT = 0; } stT += dt;
            nq = 0; double SW = w * 1080. / h, x;
            glyph("word", 96, 866, .62, .98); String dg = Integer.toString((int) (p * 100 + .0001)) + "%"; double wd = 0; for (char q : dg.toCharArray()) wd += rc.get("d" + q)[2] * .62; x = SW - 96 - wd;
            for (char q : dg.toCharArray()) x += glyph("d" + q, x, 860, .62, q == '%' ? .6 : .98);
            double sa = stPrev < 0 ? 1 : cl(stT / .22 - 1), so = stPrev < 0 ? 0 : 1 - cl(stT / .22);
            glyph("s" + (so > 0 ? stPrev : st), 94, 984, .56, .86 * (so > 0 ? so : sa));
            glyph("sub", SW - 96 - rc.get("sub")[2] * .56, 994, .56, .70);
            glUniform1i(u("nq"), nq); glUniform4fv(u("R"), R); glUniform4fv(u("Q"), Q); glUniform1fv(u("QA"), A);
            sampler(0, "SC", tSc); sampler(1, "TX", tex[TEXT]); sampler(2, "NZ", tex[NOISE]); glBindVertexArray(vNone); glDrawArrays(GL_TRIANGLES, 0, 3);
        } finally {
            glBindFramebuffer(GL_DRAW_FRAMEBUFFER, oDraw); glBindFramebuffer(GL_READ_FRAMEBUFFER, oRead); glBindRenderbuffer(GL_RENDERBUFFER, oRb); glViewport(vp[0], vp[1], vp[2], vp[3]); glClearColor(oCc[0], oCc[1], oCc[2], oCc[3]);
            for (int i = 0; i < 4; i++) { glActiveTexture(GL_TEXTURE0 + i); glBindTexture(GL_TEXTURE_2D, oTex[i]); }
            glActiveTexture(oUnit); glBindVertexArray(oVao); glBindBuffer(GL_ARRAY_BUFFER, oAb); glUseProgram(oProg); glDepthMask(dm); glDepthFunc(oFn);
            if (sci) glEnable(GL_SCISSOR_TEST); if (dep) glEnable(GL_DEPTH_TEST); else glDisable(GL_DEPTH_TEST); if (cull) glEnable(GL_CULL_FACE); if (bl) glEnable(GL_BLEND); if (srgb) glEnable(GL_FRAMEBUFFER_SRGB);
        }
    }

    void skip(double dt) { clock += dt; }   // ใช้ตอนทดสอบ

    void free() {
        dead = true; for (Img i; (i = todo.poll()) != null; ) i.free();
        for (int i = 0; i < tex.length; i++) if (tex[i] != 0) { glDeleteTextures(tex[i]); tex[i] = 0; }
        drop(); for (int p : new int[]{pWorld, pSky, pMan, pWater, pFinal}) if (p != 0) glDeleteProgram(p); pWorld = pSky = pMan = pWater = pFinal = 0;
        for (int b : new int[]{bWorld, iWorld, bMan, iMan}) if (b != 0) glDeleteBuffers(b); for (int v : new int[]{vNone, vWorld, vMan}) if (v != 0) glDeleteVertexArrays(v); bWorld = iWorld = bMan = iMan = vNone = vWorld = vMan = 0;
        if (fb != null) { MemoryUtil.memFree(fb); fb = null; }
    }
}
