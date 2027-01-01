package th.daohang.sky;

import static org.lwjgl.opengl.GL33C.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import org.joml.*;
import java.lang.Math;

/**
 * วาดท้องฟ้าเก็บไว้ในภาพวงกลมเล็กๆ ทีละไม่กี่แถวต่อเฟรม แล้วค่อยละลายจากภาพเก่าไปภาพใหม่
 * ค่าใช้จ่ายต่อเฟรมเลยน้อยและเท่ากันตลอด ไม่ขึ้นกับความละเอียดจอ และไม่กระตุกตอนหันกล้อง
 */
final class Painter {
    private static final int[] SIZE = {0, 416, 832, 1408}, AST = {0, 96, 80, 84}, CST = {0, 56, 48, 56}; private static final float[] CYCLE = {0, 6f, 4f, 2.5f};
    private static final float[] GLOW = {.8f, 1.3f, 1.9f};
    /** สีและทรงของแสงเหนือแต่ละแบบ: C0 C1 C2 HZ (สามค่า) + P0 P1 P2 (สี่ค่า) */
    static final float[][] STYLE = styles();
    private static float[][] styles() {
        String[] l = Gl.res("styles.txt").trim().split("\n"); float[][] r = new float[l.length][];
        for (int i = 0; i < l.length; i++) { String[] c = l[i].split("\\|"), v = String.join(" ", java.util.Arrays.copyOfRange(c, 2, c.length)).trim().split("\\s+"); r[i] = new float[v.length]; for (int k = 0; k < v.length; k++) r[i][k] = Float.parseFloat(v[k]); }
        return r;
    }
    /** สภาพฟ้า ณ เวลาหนึ่ง */
    static final class Look {
        float sx, sy, day, eve, night, rain, seed; int style; boolean only; // only = แสงเหนืออย่างเดียว (มีเชดเดอร์แพ็กหรือปิดฟ้ากลางวัน)
        static float step(double a, double b, double x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return (float) (x * x * (3 - 2 * x)); }
        static Look of(ClientLevel w, float pt, boolean only) {
            Look l = new Look(); double a = w.m_46942_(pt) * Math.PI * 2, y = Math.cos(a); long d = Math.floorDiv(w.m_46468_(), 24000L);
            l.sx = (float) -Math.sin(a); l.sy = (float) y; l.day = step(-.10, .30, y); l.eve = (float) Math.exp(-Math.pow((y - .02) / .145, 2)); l.night = 1 - step(-.30, -.10, y); l.rain = w.m_46722_(pt); l.only = only;
            l.seed = (float) (((d * 0x9E3779B9L) >>> 7 & 1023) / 1024.0); l.style = Opts.style > 0 ? Opts.style - 1 : (int) Math.floorMod(d * 5 + 1, (long) STYLE.length); return l;
        }
    }
    private Gl.Prog dome, view, lite; private final int[] tex = new int[3]; private int fbo, size, q, row, ready; private double began, swapped, auroraT; private float fade = 1; private final double[] at = new double[3]; private double zero = Double.NaN; private Look cur; private int shownStyle = -1; private boolean shownOnly, hurry = true, dead;

    static int quality() {
        if (Opts.quality > 0) return Opts.quality;
        if (Sky.lightPc()) return 1; return 2;
    }
    private void setup(int want) {
        if (dome == null) { dome = new Gl.Prog("dome.fsh"); view = new Gl.Prog("view.fsh"); Sky.LOG.info("sky ready on {}", glGetString(GL_RENDERER)); }
        if (want == q) return; free(); shownStyle = -1; q = want; size = SIZE[q]; fbo = glGenFramebuffers(); glGenTextures(tex);
        for (int t : tex) { glBindTexture(GL_TEXTURE_2D, t); glPixelStorei(GL_UNPACK_ALIGNMENT, 4); glTexImage2D(GL_TEXTURE_2D, 0, GL_RGBA8, size, size, 0, GL_RGBA, GL_UNSIGNED_BYTE, (java.nio.ByteBuffer) null);
            glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAG_FILTER, GL_LINEAR); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE); glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MAX_LEVEL, 0); }
        restart();
    }
    /** เร่งวาดภาพใหม่ ระหว่างนั้นยังโชว์ภาพเดิม แล้วละลายไปหาภาพใหม่ */
    void restart() { row = 0; cur = null; hurry = true; }
    void free() { if (fbo != 0) { glDeleteFramebuffers(fbo); glDeleteTextures(tex); fbo = 0; } q = 0; ready = 0; row = 0; cur = null; }

    /** นาฬิกาของฟ้า: เริ่มจากเวลาในเซิร์ฟ (ทุกคนเห็นเหมือนกัน) แต่เดินตามเวลาจริง เลยไม่สะดุดตามเซิร์ฟ */
    private double clock(ClientLevel w) { double n = System.nanoTime() / 1e9, s = (w.m_46467_() % 1728000L) / 20.0; if (Double.isNaN(zero) || Math.abs(n - zero - s) > 8) zero = n - s; return n - zero; }
    private void turn() { int a = tex[0]; tex[0] = tex[1]; tex[1] = tex[2]; tex[2] = a; double b = at[0]; at[0] = at[1]; at[1] = at[2]; at[2] = b; }

    /** วาดต่ออีกไม่กี่แถว คืน true เมื่อมีภาพพร้อมโชว์ */
    private boolean advance(ClientLevel w, float pt, boolean only) {
        Look now = Look.of(w, pt, only); double t = System.nanoTime() / 1e9; float cyc = CYCLE[q];
        if (now.only != shownOnly) { ready = 0; restart(); } else if (shownStyle >= 0 && now.style != shownStyle && now.night > .01f) restart(); // เปลี่ยนแบบ
        shownOnly = now.only; shownStyle = now.style;
        if (cur != null && Math.abs(now.sx - cur.sx) + Math.abs(now.sy - cur.sy) > .12f) restart(); // มีคนสั่งข้ามเวลา
        if (ready >= 2 && row >= size && (hurry || t - swapped >= cyc)) { turn(); fade = hurry ? .7f : cyc; swapped = t; row = 0; cur = null; hurry = false; }
        if (row >= size) return ready >= 2;
        if (cur == null) { cur = now; began = t; auroraT = at[2] = clock(w) + (hurry ? .5 : cyc * 1.5); }
        int want = hurry ? row + Math.max(8, size / 18) : (int) Math.ceil((t - began) / (cyc * .92) * size), to = Math.min(size, Math.min(want, row + Math.max(6, size / 8))); if (to <= row) return ready >= 2;
        Look l = cur; float[] s = STYLE[l.style]; glBindFramebuffer(GL_FRAMEBUFFER, fbo); glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, tex[2], 0); glViewport(0, 0, size, size); glEnable(GL_SCISSOR_TEST); glScissor(0, row, size, to - row); glUseProgram(dome.id);
        float cov = l.only ? 0 : .47f + (l.seed * 7.31f % 1f) * .07f + .02f * l.eve - (Opts.aurora ? .34f : .12f) * l.night * (1 - l.rain) + .34f * l.rain;
        dome.f("T", (float) auroraT); dome.f("STEPS", AST[q]); dome.f("SEED", (float) (auroraT * .618 % 1)); dome.f("SUN", l.sx, l.sy, 0f); dome.f("W", l.only ? 0 : l.day, l.only ? 0 : l.eve, l.night, l.only ? 0 : l.rain); dome.f("K", cov, CST[q], l.seed, Opts.aurora ? GLOW[Opts.glow] : 0);
        for (int i = 0; i < 4; i++) dome.f(i < 3 ? "C" + i : "HZ", s[i * 3], s[i * 3 + 1], s[i * 3 + 2]); for (int i = 0; i < 3; i++) dome.f("P" + i, s[12 + i * 4], s[13 + i * 4], s[14 + i * 4], s[15 + i * 4]);
        glDrawArrays(GL_TRIANGLES, 0, 3); glDisable(GL_SCISSOR_TEST); row = to;
        if (row >= size && ready < 2) { // ภาพแรก: ใช้ได้เลย ไม่ต้องรอคู่
            ready = 2; hurry = false; int a = tex[1]; tex[1] = tex[2]; tex[2] = a; at[0] = at[1] = at[2]; copyFirst(); fade = cyc; swapped = t; row = 0; cur = null; }
        return ready >= 2;
    }
    private void copyFirst() { glBindFramebuffer(GL_READ_FRAMEBUFFER, fbo); glFramebufferTexture2D(GL_READ_FRAMEBUFFER, GL_COLOR_ATTACHMENT0, GL_TEXTURE_2D, tex[1], 0); glActiveTexture(GL_TEXTURE0); glBindTexture(GL_TEXTURE_2D, tex[0]); glCopyTexSubImage2D(GL_TEXTURE_2D, 0, 0, 0, 0, 0, size, size); }

    private boolean waiting, stageOk; // รอวาดหลังบล็อกทึบ / เคยได้รับสัญญาณนั้นไหม
    /** เรียกตอนเกมจะวาดฟ้า: เตรียมภาพ แล้วเลื่อนการลงจอไปหลังบล็อกทึบ จะได้คิดเฉพาะพิกเซลที่เห็นฟ้าจริง @return true = เกมไม่ต้องวาดฟ้าเดิม */
    boolean sky(ClientLevel w, float pt, Matrix4f pose, Matrix4f proj) {
        if (waiting) stageOk = false; waiting = false; // รอบก่อนไม่มีใครเรียกต่อ: กลับไปวาดตรงนี้เลย
        if (!run(w, pt, pose, proj, false, !stageOk, false)) return false; waiting = stageOk; return true;
    }
    void blocksDone(ClientLevel w, float pt, Matrix4f pose, Matrix4f proj) { stageOk = true; if (!waiting) return; waiting = false; run(w, pt, pose, proj, false, true, true); }
    void over(ClientLevel w, float pt, Matrix4f pose, Matrix4f proj) { run(w, pt, pose, proj, true, true, false); }

    private boolean run(ClientLevel w, float pt, Matrix4f pose, Matrix4f proj, boolean only, boolean show, boolean depth) {
        if (dead) return false; long t0 = System.nanoTime(); Gl.push(); boolean ok = false;
        try {
            if (depth) ok = ready >= 2; else { setup(quality()); ok = advance(w, pt, only); }
            if (ok && show) {
                Look l = Look.of(w, pt, only); var rt = Minecraft.m_91087_().m_91385_(); glBindFramebuffer(GL_FRAMEBUFFER, rt.f_83920_); glViewport(0, 0, rt.f_83917_, rt.f_83918_); glUseProgram(view.id);
                glActiveTexture(GL_TEXTURE0); glBindTexture(GL_TEXTURE_2D, tex[0]); glActiveTexture(GL_TEXTURE1); glBindTexture(GL_TEXTURE_2D, tex[1]); glActiveTexture(GL_TEXTURE0); view.i("A", 0); view.i("B", 1);
                if (q == 1 && !only) { cheap(w, pt, l, new Matrix4f(proj).mul(pose), depth); Gl.pop(); return true; }
                Matrix4f vp = new Matrix4f(proj).mul(pose); Vector4f s = vp.transform(new Vector4f(l.sx, l.sy, 0, 0)); float[] m = new float[16]; vp.invert(new Matrix4f()).get(m); glUniformMatrix4fv(view.at("INV"), false, m);
                var look = Minecraft.m_91087_().f_91063_.m_109153_().m_253058_(); float[] h = horizon(l, look.x(), look.z(), true); float asp = rt.f_83917_ / (float) Math.max(1, rt.f_83918_);
                view.f("MIXT", (float) Math.min(1, (System.nanoTime() / 1e9 - swapped) / fade)); view.f("ASP", asp); view.f("ALPHA", 1 - .92f * l.rain); view.f("ADD", only ? 1 : 0); double c0 = clock(w); view.f("T", (float) (c0 % 7200)); view.f("DA", (float) (c0 - at[0])); view.f("DB", (float) (c0 - at[1])); view.f("WAVE", Opts.aurora ? l.night : 0); view.f("SUN", l.sx, l.sy, 0f); view.f("MOON", -l.sx, -l.sy, 0f);
                view.f("FOOT", h[0], h[1], h[2]); view.f("W", l.day, l.eve, l.night, l.rain); view.f("SXY", s.w > .05f ? s.x / s.w : 0, s.w > .05f ? s.y / s.w : 0); view.f("SON", s.w > .05f ? 1 : 0); view.f("MPH", w.m_46941_() / 8f);
                if (only || depth) { glEnable(GL_DEPTH_TEST); glDepthFunc(GL_LEQUAL); } if (only) { glEnable(GL_BLEND); glBlendEquation(GL_FUNC_ADD); glBlendFuncSeparate(GL_ONE, GL_ONE, GL_ZERO, GL_ONE); }
                glDrawArrays(GL_TRIANGLES, 0, 3);
            }
        } catch (Throwable e) { dead = true; ok = false; Sky.LOG.error("sky off for this session", e); }
        Gl.pop(); return ok;
    }

    /** เครื่องเบา: แปะภาพฟ้าลงบนโดมตาข่าย แต่ละพิกเซลแค่หยิบสีสองครั้ง ดวงอาทิตย์/จันทร์/ดาวเป็นชิ้นเล็กวาดทับ */
    private void cheap(ClientLevel w, float pt, Look l, Matrix4f vp, boolean depth) {
        if (lite == null) lite = new Gl.Prog(Gl.res("lite.vsh"), "lite.fsh"); glUseProgram(lite.id); lite.i("A", 0); lite.i("B", 1); float[] m = new float[16]; vp.get(m); glUniformMatrix4fv(lite.at("VP"), false, m);
        var look = Minecraft.m_91087_().f_91063_.m_109153_(); float[] h = horizon(l, look.m_253058_().x(), look.m_253058_().z(), true); lite.f("FOOT", h[0], h[1], h[2]); lite.f("MIXT", (float) Math.min(1, (System.nanoTime() / 1e9 - swapped) / fade));
        if (depth) { glEnable(GL_DEPTH_TEST); glDepthFunc(GL_LEQUAL); } double c0 = clock(w); lite.f("T", (float) (c0 % 7200)); lite.f("DA", (float) (c0 - at[0])); lite.f("DB", (float) (c0 - at[1])); lite.f("WAVE", Opts.aurora ? l.night : 0); lite.f("PART", 0f); glDrawArrays(GL_TRIANGLES, 0, 30 * 72 * 6);
        glEnable(GL_BLEND); glBlendEquation(GL_FUNC_ADD); glBlendFuncSeparate(GL_ONE, GL_ONE, GL_ZERO, GL_ONE);
        if (l.night > .02f && l.rain < .9f) { glEnable(GL_PROGRAM_POINT_SIZE); lite.f("PART", 2f); lite.f("ALPHA", l.night * (1 - l.rain)); glDrawArrays(GL_POINTS, 0, 900); }
        float vis = Math.max(l.day, l.eve) * (1 - l.rain) * Look.step(-.075, 0, l.sy), moon = l.night * (1 - l.rain) * (.25f + .75f * Math.abs(1 - w.m_46941_() / 4f)); boolean sun = vis > .01f; if (!sun && moon < .02f) return;
        float s = sun ? 1 : -1; Vector3f u = look.m_253028_(), d = new Vector3f(l.sx * s, l.sy * s, 0), side = new Vector3f(d).cross(u).normalize(), up = new Vector3f(side).cross(d).normalize(); if (!side.isFinite()) return;
        lite.f("PART", 1f); lite.f("SUN", d.x, d.y, d.z); lite.f("SIDE", side.x, side.y, side.z); lite.f("UP", up.x, up.y, up.z); lite.f("SIZE", sun ? .62f : .26f); lite.f("TINT", 1f, 1 - .19f * l.eve, .95f - .53f * l.eve); lite.f("ALPHA", sun ? vis : -moon); glDrawArrays(GL_TRIANGLES, 0, 6);
    }

    // ---------- สีขอบฟ้า (สูตรเดียวกับ sky() ในเชดเดอร์) ใช้ย้อมหมอกขอบแมพ ----------
    private static float mix(float a, float b, float t) { return a + (b - a) * t; }
    static float[] horizon(Look l, float dx, float dz, boolean glow) {
        float n = (float) Math.sqrt(dx * dx + dz * dz) + 1e-4f, a = dx / n * Math.signum(l.sx) * .5f + .5f, wm = Look.step(.15, .85, a), dim = mix(.55f, 1, Look.step(-.16, .04, l.sy)); float[] c = new float[3], day = {.45f, .72f, .965f}, warm = {.98f, .44f, .225f}, cool = {.715f, .42f, .505f}, nit = {.0199f, .0338f, .0697f}, hz = STYLE[l.style];
        for (int i = 0; i < 3; i++) { c[i] = mix(nit[i], day[i], l.day); c[i] = mix(c[i], mix(cool[i], warm[i], wm) * dim, l.eve); }
        float g = c[0] * .3f + c[1] * .55f + c[2] * .15f; float[] r = {.80f * .78f, .86f * .78f, .95f * .78f}; for (int i = 0; i < 3; i++) { c[i] = mix(c[i], g * r[i], l.rain); if (Opts.aurora) c[i] += hz[9 + i] * .62f * l.night * (1 - l.rain) * GLOW[Opts.glow]; c[i] = Math.max(0, Math.min(1, c[i])); }
        return c;
    }
}
