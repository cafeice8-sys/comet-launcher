package th.cometmc.daohangmenu;

import java.io.InputStream;
import java.nio.*;
import java.util.*;
import net.minecraft.client.Minecraft;
import org.lwjgl.glfw.*;
import org.lwjgl.opengl.*;
import org.lwjgl.stb.STBImage;
import org.lwjgl.system.*;
import org.slf4j.*;

/**
 * ม่านที่ไม่มีวันค้าง: ตอนเข้าหรือออกเซิร์ฟ เธรดเกมต้องทำงานก้อนใหญ่หลายวินาที ภาพในหน้าต่างเกมเลยหยุดนิ่ง
 * ม่านนี้เป็นหน้าต่างไร้ขอบซ้อนพอดีบนหน้าต่างเกม วาดอุโมงค์แสงชุดเดียวกันจากเธรดของตัวเอง พอโลกพร้อมก็หายไป
 */
final class Veil {
    private Veil() {}
    private static final Logger LOG = LoggerFactory.getLogger("DaohangMenu");
    private static final boolean CAN = Platform.get() == Platform.WINDOWS && !"false".equals(System.getProperty("daohang.veil"));
    private static long win, hwnd; private static Thread thread; private static boolean shown, broken;
    private static volatile boolean stop, drawn, inWorld; private static volatile float guiW = 640, guiH = 360; private static volatile int mode, fbW, fbH; private static volatile long from; private static volatile int frames; private static volatile long worst;

    static boolean showing() { return shown || broken || !CAN; }

    /** เรียกบนเธรดเกม. mode 0 = อุโมงค์เข้าเซิร์ฟ, 1 = กำลังออก */
    static void open(int m) {
        if (!CAN || broken || win != 0) return; Minecraft mc = Minecraft.m_91087_(); long game = mc.m_91268_().m_85439_(); if (GLFW.glfwGetWindowMonitor(game) != 0) return; // เต็มจอแบบเอ็กซ์คลูซีฟซ้อนหน้าต่างไม่ได้
        try {
            GLFW.glfwDefaultWindowHints(); GLFW.glfwWindowHint(GLFW.GLFW_VISIBLE, 0); GLFW.glfwWindowHint(GLFW.GLFW_DECORATED, 0); GLFW.glfwWindowHint(GLFW.GLFW_RESIZABLE, 0); GLFW.glfwWindowHint(GLFW.GLFW_FOCUS_ON_SHOW, 0); GLFW.glfwWindowHint(GLFW.GLFW_FOCUSED, 0); GLFW.glfwWindowHint(GLFW.GLFW_AUTO_ICONIFY, 0);
            GLFW.glfwWindowHint(GLFW.GLFW_CONTEXT_VERSION_MAJOR, 3); GLFW.glfwWindowHint(GLFW.GLFW_CONTEXT_VERSION_MINOR, 2); GLFW.glfwWindowHint(GLFW.GLFW_OPENGL_PROFILE, GLFW.GLFW_OPENGL_CORE_PROFILE); GLFW.glfwWindowHint(GLFW.GLFW_OPENGL_FORWARD_COMPAT, 1); GLFW.glfwWindowHint(GLFW.GLFW_DEPTH_BITS, 0); GLFW.glfwWindowHint(GLFW.GLFW_STENCIL_BITS, 0);
            long w = GLFW.glfwCreateWindow(640, 360, "Comet MC", 0, 0); GLFW.glfwDefaultWindowHints(); if (w == 0) throw new IllegalStateException("no window"); win = w;
            hwnd = GLFWNativeWin32.glfwGetWin32Window(w); long own = GLFWNativeWin32.glfwGetWin32Window(game); // เป็นลูกของหน้าต่างเกม: อยู่เหนือเกมเสมอ ย่อไปด้วยกัน ไม่แย่งเมาส์/คีย์บอร์ด ไม่ขึ้นแถบงาน
            long ex = org.lwjgl.system.windows.User32.GetWindowLongPtr(hwnd, -20); org.lwjgl.system.windows.User32.SetWindowLongPtr(hwnd, -20, (ex & ~0x40000L) | 0x08000080L); org.lwjgl.system.windows.User32.SetWindowLongPtr(hwnd, -8, own);
            mode = m; stop = drawn = shown = false; frames = 0; worst = 0; from = m == 0 ? Warp.started() : System.currentTimeMillis(); place(game);
            thread = new Thread(() -> run(w), "daohang-veil"); thread.setDaemon(true); thread.setPriority(Thread.NORM_PRIORITY + 2); thread.start();
        } catch (Throwable t) { LOG.warn("smooth cover is off", t); broken = true; close(); }
    }
    private static void place(long game) {
        int[] a = new int[1], b = new int[1], x = new int[1], y = new int[1]; GLFW.glfwGetWindowSize(game, a, b); GLFW.glfwGetWindowPos(game, x, y); if (a[0] < 16 || b[0] < 16) return;
        int[] c = new int[1], d = new int[1], u = new int[1], v = new int[1]; GLFW.glfwGetWindowSize(win, c, d); GLFW.glfwGetWindowPos(win, u, v); if (c[0] != a[0] || d[0] != b[0]) GLFW.glfwSetWindowSize(win, a[0], b[0]); if (u[0] != x[0] || v[0] != y[0]) GLFW.glfwSetWindowPos(win, x[0], y[0]);
        GLFW.glfwGetFramebufferSize(win, c, d); fbW = c[0]; fbH = d[0]; var q = Minecraft.m_91087_().m_91268_(); guiW = q.m_85445_(); guiH = q.m_85446_();
    }
    /** ทุก tick ตอนม่านทำงาน: ตามตำแหน่งหน้าต่างเกม และโผล่เมื่อวาดภาพแรกเสร็จ */
    static void sync(boolean hide) {
        if (win == 0) return; long game = Minecraft.m_91087_().m_91268_().m_85439_(); inWorld = Warp.inWorld(); place(game);
        boolean want = drawn && !hide && GLFW.glfwGetWindowAttrib(game, GLFW.GLFW_ICONIFIED) == 0; if (want == shown) return; shown = want; if (want) GLFW.glfwShowWindow(win); else GLFW.glfwHideWindow(win);
    }
    static void close() {
        if (win == 0) return; long w = win; win = 0; stop = true; boolean mine = false; try { mine = GLFW.glfwGetWindowAttrib(w, GLFW.GLFW_FOCUSED) != 0; GLFW.glfwHideWindow(w); if (mine) GLFW.glfwFocusWindow(Minecraft.m_91087_().m_91268_().m_85439_()); } catch (Throwable ignored) { } shown = false;
        try { if (thread != null) thread.join(1500); } catch (InterruptedException ignored) { }
        if (thread == null || !thread.isAlive()) { Callbacks.glfwFreeCallbacks(w); GLFW.glfwDestroyWindow(w); } thread = null; LOG.info("smooth cover: {} frames, longest pause {} ms", frames, worst / 1_000_000);
    }

    // ------------------------------------------------------------------ เธรดวาดของม่าน
    private static final String VS = "#version 150 core\nin vec2 P; in vec2 U; in vec4 C; out vec2 u; out vec4 c; uniform vec2 S; void main(){ u = U; c = C; gl_Position = vec4(P / S * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }";
    private static final String FS = "#version 150 core\nin vec2 u; in vec4 c; out vec4 o; uniform sampler2D T; void main(){ o = texture(T, u) * c; }";
    private static FloatBuffer buf; private static int quads; private static final Map<String, Integer> TEX = new HashMap<>(); private static int bound;

    private static void run(long w) {
        int prog = 0, vao = 0, vbo = 0;
        try {
            GLFW.glfwMakeContextCurrent(w); GL.createCapabilities(); GLFW.glfwSwapInterval(1); TEX.clear(); buf = MemoryUtil.memAllocFloat(6 * 8 * 256); quads = 0; bound = 0;
            prog = GL20C.glCreateProgram(); for (int i = 0; i < 2; i++) { int s = GL20C.glCreateShader(i == 0 ? GL20C.GL_VERTEX_SHADER : GL20C.GL_FRAGMENT_SHADER); GL20C.glShaderSource(s, i == 0 ? VS : FS); GL20C.glCompileShader(s); GL20C.glAttachShader(prog, s); GL20C.glDeleteShader(s); }
            GL20C.glBindAttribLocation(prog, 0, "P"); GL20C.glBindAttribLocation(prog, 1, "U"); GL20C.glBindAttribLocation(prog, 2, "C"); GL20C.glLinkProgram(prog); if (GL20C.glGetProgrami(prog, GL20C.GL_LINK_STATUS) == 0) throw new IllegalStateException(GL20C.glGetProgramInfoLog(prog));
            GL20C.glUseProgram(prog); int us = GL20C.glGetUniformLocation(prog, "S"); vao = GL30C.glGenVertexArrays(); GL30C.glBindVertexArray(vao); vbo = GL15C.glGenBuffers(); GL15C.glBindBuffer(GL15C.GL_ARRAY_BUFFER, vbo);
            for (int i = 0, o = 0; i < 3; i++) { int n = i == 2 ? 4 : 2; GL20C.glEnableVertexAttribArray(i); GL20C.glVertexAttribPointer(i, n, GL11C.GL_FLOAT, false, 32, o); o += n * 4; }
            GL11C.glEnable(GL11C.GL_BLEND); GL11C.glBlendFunc(GL11C.GL_SRC_ALPHA, GL11C.GL_ONE_MINUS_SRC_ALPHA); GL11C.glClearColor(0, 0, 0, 1); for (String n : new String[]{"c_burst", "c_glow", "c_line", "c_emblem", "c_studio", "c_presents", "t_conn", "t_enter", "t_leave"}) tex(n);
            long last = System.nanoTime();
            while (!stop) {
                GL11C.glViewport(0, 0, fbW, fbH); GL11C.glClear(GL11C.GL_COLOR_BUFFER_BIT); float W = guiW, H = guiH; GL20C.glUniform2f(us, W, H); float t = System.currentTimeMillis() - from;
                if (mode == 0) tunnel(W, H, t); else leaving(W, H, t); flush(); GLFW.glfwSwapBuffers(w); drawn = true; frames++;
                long n = System.nanoTime(), d = n - last; if (frames > 5 && d > worst) worst = d; last = n; if (d < 6_000_000L) Thread.sleep(8);
            }
        } catch (Throwable t) { LOG.warn("smooth cover stopped", t); broken = true; drawn = false; }
        finally {
            try { for (int x : TEX.values()) GL11C.glDeleteTextures(x); GL20C.glDeleteProgram(prog); GL15C.glDeleteBuffers(vbo); GL30C.glDeleteVertexArrays(vao); } catch (Throwable ignored) { }
            if (buf != null) { MemoryUtil.memFree(buf); buf = null; } GLFW.glfwMakeContextCurrent(0); GL.setCapabilities(null);
        }
    }
    private static int tex(String n) throws Exception {
        Integer have = TEX.get(n); if (have != null) return have; byte[] raw; try (InputStream in = Veil.class.getResourceAsStream("/assets/daohangmenu/textures/gui/" + n + ".png")) { raw = in.readAllBytes(); }
        ByteBuffer b = MemoryUtil.memAlloc(raw.length).put(raw).flip(); int id = GL11C.glGenTextures(); GL11C.glBindTexture(GL11C.GL_TEXTURE_2D, id);
        try (MemoryStack st = MemoryStack.stackPush()) {
            IntBuffer x = st.mallocInt(1), y = st.mallocInt(1), c = st.mallocInt(1); ByteBuffer p = STBImage.stbi_load_from_memory(b, x, y, c, 4); if (p == null) throw new IllegalStateException(n);
            GL11C.glPixelStorei(GL11C.GL_UNPACK_ALIGNMENT, 4); GL11C.glTexImage2D(GL11C.GL_TEXTURE_2D, 0, GL11C.GL_RGBA8, x.get(0), y.get(0), 0, GL11C.GL_RGBA, GL11C.GL_UNSIGNED_BYTE, p); STBImage.stbi_image_free(p);
        } finally { MemoryUtil.memFree(b); }
        GL30C.glGenerateMipmap(GL11C.GL_TEXTURE_2D); GL11C.glTexParameteri(GL11C.GL_TEXTURE_2D, GL11C.GL_TEXTURE_MIN_FILTER, GL11C.GL_LINEAR_MIPMAP_LINEAR); GL11C.glTexParameteri(GL11C.GL_TEXTURE_2D, GL11C.GL_TEXTURE_MAG_FILTER, GL11C.GL_LINEAR);
        for (int k : new int[]{GL11C.GL_TEXTURE_WRAP_S, GL11C.GL_TEXTURE_WRAP_T}) GL11C.glTexParameteri(GL11C.GL_TEXTURE_2D, k, GL12C.GL_CLAMP_TO_EDGE); TEX.put(n, id); bound = 0; return id;
    }
    private static void flush() { if (quads == 0) return; buf.flip(); GL15C.glBufferData(GL15C.GL_ARRAY_BUFFER, buf, GL15C.GL_STREAM_DRAW); GL11C.glBindTexture(GL11C.GL_TEXTURE_2D, bound); GL11C.glDrawArrays(GL11C.GL_TRIANGLES, 0, quads * 6); buf.clear(); quads = 0; }
    /** สี่เหลี่ยมหมุนรอบ (cx,cy); x,y,w,h วัดจากจุดหมุน; ใช้ภาพแค่ u1 ส่วนแรก */
    private static void quad(String n, float cx, float cy, float deg, float x, float y, float w, float h, float u1, int rgb, float a) throws Exception {
        if (a <= .003f || w <= 0 || h <= 0) return; int id = tex(n); if (id != bound || quads >= 250) { flush(); bound = id; } double r = Math.toRadians(deg); float c = (float) Math.cos(r), s = (float) Math.sin(r);
        for (int k : new int[]{0, 1, 2, 2, 1, 3}) { float px = x + (k & 1) * w, py = y + (k >> 1) * h; buf.put(cx + px * c - py * s).put(cy + px * s + py * c).put((k & 1) * u1).put(k >> 1).put(((rgb >> 16) & 255) / 255f).put(((rgb >> 8) & 255) / 255f).put((rgb & 255) / 255f).put(Math.min(1, a)); } quads++;
    }
    private static void center(String n, int[] art, float cx, float cy, float w, float rot, float a) throws Exception { float h = w * art[3] / (float) art[2]; quad(n, cx, cy, rot, -w / 2, -h / 2, w, h, 1, 0xFFFFFF, a); }

    /** เหมือน Warp.renderTunnel ทุกจังหวะ จะได้สลับกันแล้วไม่เห็นรอยต่อ */
    private static void tunnel(float W, float H, float t) throws Exception {
        float cx = W / 2f, cy = H / 2f, s = Math.min(W / 1920f, H / 1080f), tw = Gfx.win(t, 1300f, 1900f);
        if (tw > 0f) {
            float speed = 1f + 0.6f * Gfx.smooth(Gfx.win(t, 1300f, 4000f)), R = (float) Math.hypot(W, H) * 0.5f; center("c_burst", Art.C_BURST, cx, cy, H * 1.9f, t * 0.012f, 0.22f * tw); center("c_glow", Art.C_GLOW, cx, cy, H * 0.55f * (0.85f + 0.15f * (float) Math.sin(t / 260.0)), 0f, 0.9f * tw);
            for (int i = 0; i < 110; i++) {
                float ang = Warp.hash(i, 1) * 360f + t * 0.006f, z = Warp.frac(Warp.hash(i, 2) - t * 0.00042f * speed * (0.8f + 0.4f * Warp.hash(i, 3))), d = 0.04f + z * 0.96f, r = R * 0.05f / d; if (r > R * 1.25f) continue;
                float near = 1f - z, len = r * (0.25f + 0.35f * near) * speed, th = (1.5f + 7f * near * near) * Math.max(0.6f, s * 1.6f); if (len < 1f) continue;
                quad("c_line", cx, cy, ang, r - len, -th / 2f, len, th, 1, Warp.LINE_RGB[i % Warp.LINE_RGB.length], tw * Gfx.win(near, 0f, 0.25f) * (0.55f + 0.45f * Warp.hash(i, 4)));
            }
        }
        float alpha = 1f - Gfx.win(t, 1300f, 1700f), ca = Gfx.win(t, 200f, 500f) * alpha;
        if (ca > .003f) {
            float em = 150f * s * 1.25f, sw = Art.C_STUDIO[2] * s * 1.25f, sh = Art.C_STUDIO[3] * s * 1.25f, left = cx - (em + 24f * s + sw) / 2f, f = Gfx.win(t, 350f, 1050f);
            quad("c_emblem", left, cy - em / 2f - 10f * s, 0, 0, 0, em, em, 1, 0xFFFFFF, ca); quad("c_studio", left + em + 24f * s, cy - sh / 2f - 10f * s, 0, 0, 0, sw * f, sh, f, 0xFFFFFF, ca); center("c_presents", Art.C_PRESENTS, cx, cy + sh / 2f + 30f * s, Art.C_PRESENTS[2] * s * 1.25f, 0f, ca * Gfx.win(t, 900f, 1200f));
        }
        if (t > 1900f) { float k = s * 1.25f; int[] a = inWorld ? Art.T_ENTER : Art.T_CONN; center(inWorld ? "t_enter" : "t_conn", a, cx, H - 70f * k, a[2] * k * 0.8f, 0f, Gfx.win(t, 1900f, 2300f) * (0.72f + 0.28f * (float) Math.sin(t / 420.0))); }
    }
    private static void leaving(float W, float H, float t) throws Exception {
        float s = Math.min(W / 1920f, H / 1080f), em = Math.max(40f, 150f * s), k = s * 1.25f; center("c_emblem", Art.C_EMBLEM, W / 2f, H / 2f - em * 0.35f, em, t * 0.12f, 0.9f);
        center("t_leave", Art.T_LEAVE, W / 2f, H / 2f + em * 0.55f, Art.T_LEAVE[2] * k * 0.8f, 0f, 0.72f + 0.28f * (float) Math.sin(t / 420.0));
    }
}
