package th.daohang.comet;

import java.lang.reflect.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.function.*;
import net.minecraftforge.fml.earlydisplay.*;
import net.minecraftforge.fml.loading.FMLPaths;
import net.minecraftforge.fml.loading.progress.*;
import org.lwjgl.glfw.GLFW;
import org.lwjgl.opengl.GL32C;
import org.slf4j.*;

/** หน้าต่างโหลดของ DAOHANG STUDIO: ใช้ระบบหน้าต่างเดิมของ Forge แต่วาดภาพเองทั้งหมด */
public class CometWindow extends DisplayWindow {
    static final Logger LOG = LoggerFactory.getLogger("DaohangLoading");
    private static Field f(String n) throws Exception { Field x = DisplayWindow.class.getDeclaredField(n); x.setAccessible(true); return x; }
    private Field elements, context, framebuffer, fbWidth, fbHeight, colour, scheduler, tick, window, shader, perf;
    private Method frame, fbActivate, fbClose; private Constructor<?> newFb; private Field initFuture, winW, winH;
    private List<RenderElement> old;
    private volatile boolean handed, closed;
    private final Object lock = new Object();
    private Scene scene;
    private boolean ready;
    // เวลาโหลดรอบก่อน ใช้คาดเปอร์เซ็นต์
    private final double[] expect = {21, 18, 34};
    private final long born = System.nanoTime();
    private double tHand = -1, tOver = -1, shown = 0;
    private Path memo;

    @Override public String name() { return "daohangcomet"; }

    @Override public Runnable initialize(String[] args) {
        try {
            elements = f("elements"); context = f("context"); framebuffer = f("framebuffer"); fbWidth = f("fbWidth"); fbHeight = f("fbHeight");
            colour = f("colourScheme"); scheduler = f("renderScheduler"); tick = f("windowTick"); window = f("window"); shader = f("elementShader"); perf = f("performanceInfo");
            frame = DisplayWindow.class.getDeclaredMethod("renderThreadFunc"); frame.setAccessible(true);
            newFb = EarlyFramebuffer.class.getDeclaredConstructor(RenderElement.DisplayContext.class); newFb.setAccessible(true); initFuture = f("initializationFuture");
            fbActivate = EarlyFramebuffer.class.getDeclaredMethod("activate"); fbActivate.setAccessible(true); fbClose = EarlyFramebuffer.class.getDeclaredMethod("close"); fbClose.setAccessible(true);
            ready = true;
        } catch (Throwable t) { LOG.warn("Comet loading screen is off, using the plain one", t); }
        try {
            memo = FMLPaths.GAMEDIR.get().resolve("config").resolve("daohangloading.txt");
            if (Files.exists(memo)) { String[] a = Files.readString(memo).trim().split("\\s+"); for (int i = 0; i < 3; i++) { double v = Double.parseDouble(a[i]); if (v > .5 && v < 900) expect[i] = v; } }
        } catch (Throwable t) { LOG.debug("no saved timings", t); }
        if (args != null) Wear.args = args.clone();
        try { Wear.game = FMLPaths.GAMEDIR.get(); } catch (Throwable t) { LOG.debug("game dir", t); }
        return super.initialize(args);
    }

    @Override public Runnable start(String mc, String forge) {
        dark();
        if (ready) { scene = new Scene(); try { scene.style(java.nio.file.Files.readString(FMLPaths.GAMEDIR.get().resolve("config").resolve("daohangloading-style.txt")).trim().toLowerCase(Locale.ROOT)); } catch (Throwable ignored) { } }
        Runnable r = super.start(mc, forge);
        if (ready) try { ((ScheduledExecutorService) scheduler.get(this)).schedule(this::takeOver, 2, TimeUnit.MILLISECONDS); } catch (Throwable t) { LOG.warn("schedule", t); }
        return r;
    }
    private void dark() { try { if (colour != null) colour.set(this, ColourScheme.BLACK); } catch (Throwable ignored) { } }

    /** รันบนเธรดวาดภาพ หลังหน้าต่างเดิมเตรียมตัวเสร็จ */
    private void takeOver() {
        synchronized (lock) {
            try {
                ScheduledFuture<?> t = (ScheduledFuture<?>) tick.get(this);
                ScheduledExecutorService ex = (ScheduledExecutorService) scheduler.get(this);
                @SuppressWarnings("unchecked") List<RenderElement> e = (List<RenderElement>) elements.get(this);
                if (t == null || e == null) { if (!handed) ex.schedule(this::takeOver, 5, TimeUnit.MILLISECONDS); return; }
                old = e; elements.set(this, new Stage());
                if (!handed) {   // ภาพลื่นขึ้น: เดิมวาดแค่ 20 ภาพต่อวินาที
                    t.cancel(false);
                    tick.set(this, ex.scheduleWithFixedDelay(() -> { try { frame.invoke(this); } catch (Throwable x) { LOG.debug("frame", x); } }, 1, Runtime.getRuntime().availableProcessors() <= 4 ? 24 : 13, TimeUnit.MILLISECONDS));
                }
                LOG.info("Comet loading screen started");
            } catch (Throwable x) { LOG.warn("Comet loading screen could not start", x); }
        }
    }
    private void giveUp(Throwable t) {
        LOG.warn("Comet loading screen stopped, using the plain one", t);
        try { scene.free(); } catch (Throwable ignored) { }
        try { elements.set(this, old); } catch (Throwable ignored) { }
    }

    /** แทนรายการชิ้นส่วนเดิม พอ Forge สั่งวาดทีละชิ้นก็วาดฉากของเราแทน */
    private final class Stage extends ArrayList<RenderElement> {
        @Override public void add(int i, RenderElement e) { }
        @Override public boolean add(RenderElement e) { return false; }
        @Override public boolean removeIf(Predicate<? super RenderElement> p) {
            try { paint(); } catch (Throwable t) { giveUp(t); }
            return false;
        }
    }

    private void paint() throws Exception {
        int w, h;
        if (handed) { int[] a = new int[1], b = new int[1]; GLFW.glfwGetFramebufferSize(window.getLong(this), a, b); w = a[0]; h = b[0]; if (w > 15 && h > 15) { fbWidth.setInt(this, w); fbHeight.setInt(this, h); } }
        else { w = fbWidth.getInt(this); h = fbHeight.getInt(this); }
        RenderElement.DisplayContext c = (RenderElement.DisplayContext) context.get(this);
        if (w > 15 && h > 15 && (c.width() != w || c.height() != h || c.scale() != 1)) {
            int unit = GL32C.glGetInteger(GL32C.GL_ACTIVE_TEXTURE); GL32C.glActiveTexture(GL32C.GL_TEXTURE0); int tex = GL32C.glGetInteger(GL32C.GL_TEXTURE_BINDING_2D);
            c = new RenderElement.DisplayContext(w, h, 1, c.elementShader(), ColourScheme.BLACK, c.performance());
            EarlyFramebuffer o = (EarlyFramebuffer) framebuffer.get(this), n = (EarlyFramebuffer) newFb.newInstance(c);
            Method act = EarlyFramebuffer.class.getDeclaredMethod("activate"); act.setAccessible(true); act.invoke(n);
            framebuffer.set(this, n); context.set(this, c); o.close();
            GL32C.glBindTexture(GL32C.GL_TEXTURE_2D, tex); GL32C.glActiveTexture(unit);
        }
        GL32C.glViewport(0, 0, c.width(), c.height());
        scene.draw(c.width(), c.height(), progress(), stage); gap();
    }

    // ---------- จดจังหวะภาพค้าง (ไว้ดูใน log) ----------
    private long lastPaint, worst; private int paints, long1, long2;
    private void gap() { long n = System.nanoTime(); if (lastPaint != 0) { long d = n - lastPaint; paints++; if (d > worst) worst = d; if (d > 100_000_000L) long1++; if (d > 500_000_000L) long2++; } lastPaint = n; }

    private int stage;
    private static double run(double t, double e) { double x = t / e; return x < .85 ? x : 1 - .15 * Math.exp(-(x - .85) / .15); }
    private double progress() {
        double now = (System.nanoTime() - born) / 1e9, p;
        if (tHand < 0) { double x = run(now, expect[0]); p = .30 * x; stage = x < .22 ? 0 : 1; }
        else if (tOver < 0) { double x = run(now - tHand, expect[1]); p = .30 + .25 * x; stage = x < .45 ? 2 : 3; }
        else {
            double mc = 0; for (ProgressMeter m : StartupNotificationManager.getCurrentProgress()) if ("Minecraft Progress".equals(m.name())) mc = Math.max(mc, m.progress());
            if (finishing(mc)) mc = 1;
            double x = mc >= 1 && gone > 1 ? 1 : .28 * mc + .70 * run(now - tOver, expect[2]);   // เกมรายงาน 99% ค้างนาน จึงเฉลี่ยกับเวลารอบก่อน
            p = .55 + .45 * x; stage = x >= .999 ? 6 : x > .72 ? 5 : 4;
        }
        double k = p >= .999 ? .16 : .06; shown = Math.max(shown, shown + (p - shown) * k); if (p >= .999 && shown > .985) shown = 1;
        return shown;
    }
    private boolean seen; private int gone;
    private boolean finishing(double mc) { if (mc > 0) { seen = true; gone = 0; } else if (seen) gone++; return seen && gone > 1; }

    // ---------- หน้าต่างโหลดแยกจากหน้าต่างเกม ----------
    // เดิม Forge ยกหน้าต่างนี้ให้เกม ภาพเลยขยับได้เฉพาะตอนเกมว่าง โหลดก้อนใหญ่ทีก็ค้างหลายวินาที
    // ตอนนี้เกมได้หน้าต่างใหม่ที่ซ่อนไว้ ส่วนหน้านี้วาดต่อบนเธรดของตัวเองจนโหลดเสร็จ แล้วค่อยสลับกันที่ตำแหน่งเดิม
    private volatile boolean apart; private long early, game; private int snapTex; private boolean swapped;
    private static boolean fullscreen() {
        for (String a : Wear.args == null ? new String[0] : Wear.args) if ("--fullscreen".equals(a)) return true;
        try { for (String l : Files.readAllLines(FMLPaths.GAMEDIR.get().resolve("options.txt"))) if (l.trim().equals("fullscreen:true")) return true; } catch (Throwable ignored) { } return false;
    }
    /** โหลดนานๆ Windows จะแปะภาพขาว "ไม่ตอบสนอง" ทับหน้าต่าง ปิดพฤติกรรมนั้นเฉพาะเกมนี้ */
    private static void noGhost() {
        try { if (org.lwjgl.system.Platform.get() != org.lwjgl.system.Platform.WINDOWS) return; long a = org.lwjgl.system.APIUtil.apiCreateLibrary("user32").getFunctionAddress("DisableProcessWindowsGhosting"); if (a != 0) org.lwjgl.system.JNI.callV(a); } catch (Throwable t) { LOG.debug("ghosting", t); }
    }
    @Override public long setupMinecraftWindow(IntSupplier w, IntSupplier h, Supplier<String> title, LongSupplier mon) {
        noGhost(); Diag.start();
        if (ready && !"false".equals(System.getProperty("daohang.apart")) && !fullscreen()) try {
            ((ScheduledFuture<?>) initFuture.get(this)).get(30, TimeUnit.SECONDS); long e = window.getLong(this); int[] a = new int[1], b = new int[1], x = new int[1], y = new int[1];
            GLFW.glfwGetWindowSize(e, a, b); GLFW.glfwGetWindowPos(e, x, y); // เกมตั้งค่าหน้าต่างของมันไว้แล้ว เหลือบอกให้ซ่อน และใช้ OpenGL รุ่นเดียวกับที่หน้านี้เปิดได้
            GLFW.glfwWindowHint(GLFW.GLFW_VISIBLE, GLFW.GLFW_FALSE); GLFW.glfwWindowHint(GLFW.GLFW_CONTEXT_VERSION_MAJOR, GLFW.glfwGetWindowAttrib(e, GLFW.GLFW_CONTEXT_VERSION_MAJOR)); GLFW.glfwWindowHint(GLFW.GLFW_CONTEXT_VERSION_MINOR, GLFW.glfwGetWindowAttrib(e, GLFW.GLFW_CONTEXT_VERSION_MINOR));
            long g = GLFW.glfwCreateWindow(Math.max(320, a[0]), Math.max(240, b[0]), title.get(), 0, 0); GLFW.glfwWindowHint(GLFW.GLFW_VISIBLE, GLFW.GLFW_TRUE); if (g == 0) throw new IllegalStateException("no second window");
            GLFW.glfwSetWindowPos(g, x[0], y[0]); GLFW.glfwSetWindowTitle(e, title.get()); early = e; game = g; apart = true; tHand = (System.nanoTime() - born) / 1e9; LOG.info("loading screen keeps its own window"); return g;
        } catch (Throwable t) { LOG.warn("one window mode", t); apart = false; }
        synchronized (lock) { handed = true; }
        long r = super.setupMinecraftWindow(w, h, title, mon);
        tHand = (System.nanoTime() - born) / 1e9;
        return r;
    }
    @Override public void periodicTick() {
        Diag.beat(); if (!apart) { super.periodicTick(); return; }
        GLFW.glfwPollEvents(); if (!swapped && GLFW.glfwWindowShouldClose(early)) GLFW.glfwSetWindowShouldClose(game, true);
    }
    @Override public int getFramebufferTextureId() { return apart ? snapTex : super.getFramebufferTextureId(); }

    /** โหลดเสร็จ: เก็บภาพสุดท้ายไปให้เกมค่อยๆ จางออก แล้วสลับหน้าต่าง (เรียกบนเธรดเกม) */
    private void swap() {
        if (!apart || swapped) return; swapped = true; ScheduledExecutorService ex = null; int w = 0, h = 0; java.nio.ByteBuffer[] shot = new java.nio.ByteBuffer[1]; int[] size = new int[2];
        try {
            ex = (ScheduledExecutorService) scheduler.get(this); ScheduledFuture<?> t = (ScheduledFuture<?>) tick.get(this); if (t != null) t.cancel(false);
            ex.submit(() -> {
                GLFW.glfwMakeContextCurrent(early);
                try {
                    RenderElement.DisplayContext c = (RenderElement.DisplayContext) context.get(this); fbActivate.invoke(framebuffer.get(this)); size[0] = c.width(); size[1] = c.height();
                    java.nio.ByteBuffer b = org.lwjgl.system.MemoryUtil.memAlloc(size[0] * size[1] * 4); GL32C.glPixelStorei(GL32C.GL_PACK_ALIGNMENT, 4); GL32C.glReadPixels(0, 0, size[0], size[1], GL32C.GL_RGBA, GL32C.GL_UNSIGNED_BYTE, b); shot[0] = b;
                    scene.free();
                } catch (Throwable x) { LOG.debug("last frame", x); }
                GLFW.glfwMakeContextCurrent(0); return null;
            }).get(3, TimeUnit.SECONDS);
        } catch (Throwable t) { LOG.warn("swap", t); }
        if (shot[0] != null) {
            int unit = GL32C.glGetInteger(GL32C.GL_ACTIVE_TEXTURE); GL32C.glActiveTexture(GL32C.GL_TEXTURE0); int old = GL32C.glGetInteger(GL32C.GL_TEXTURE_BINDING_2D); snapTex = GL32C.glGenTextures(); GL32C.glBindTexture(GL32C.GL_TEXTURE_2D, snapTex);
            int al = GL32C.glGetInteger(GL32C.GL_UNPACK_ALIGNMENT), rl = GL32C.glGetInteger(GL32C.GL_UNPACK_ROW_LENGTH), sp = GL32C.glGetInteger(GL32C.GL_UNPACK_SKIP_PIXELS), sr = GL32C.glGetInteger(GL32C.GL_UNPACK_SKIP_ROWS); GL32C.glPixelStorei(GL32C.GL_UNPACK_ALIGNMENT, 4); GL32C.glPixelStorei(GL32C.GL_UNPACK_ROW_LENGTH, 0); GL32C.glPixelStorei(GL32C.GL_UNPACK_SKIP_PIXELS, 0); GL32C.glPixelStorei(GL32C.GL_UNPACK_SKIP_ROWS, 0);
            GL32C.glTexImage2D(GL32C.GL_TEXTURE_2D, 0, GL32C.GL_RGBA8, size[0], size[1], 0, GL32C.GL_RGBA, GL32C.GL_UNSIGNED_BYTE, shot[0]); GL32C.glTexParameteri(GL32C.GL_TEXTURE_2D, GL32C.GL_TEXTURE_MIN_FILTER, GL32C.GL_LINEAR); GL32C.glTexParameteri(GL32C.GL_TEXTURE_2D, GL32C.GL_TEXTURE_MAG_FILTER, GL32C.GL_LINEAR);
            GL32C.glPixelStorei(GL32C.GL_UNPACK_ALIGNMENT, al); GL32C.glPixelStorei(GL32C.GL_UNPACK_ROW_LENGTH, rl); GL32C.glPixelStorei(GL32C.GL_UNPACK_SKIP_PIXELS, sp); GL32C.glPixelStorei(GL32C.GL_UNPACK_SKIP_ROWS, sr); GL32C.glBindTexture(GL32C.GL_TEXTURE_2D, old); GL32C.glActiveTexture(unit); org.lwjgl.system.MemoryUtil.memFree(shot[0]);
        }
        try {
            int[] a = new int[1], b = new int[1], x = new int[1], y = new int[1]; boolean max = GLFW.glfwGetWindowAttrib(early, GLFW.GLFW_MAXIMIZED) != 0, min = GLFW.glfwGetWindowAttrib(early, GLFW.GLFW_ICONIFIED) != 0, focus = GLFW.glfwGetWindowAttrib(early, GLFW.GLFW_FOCUSED) != 0;
            if (!max && !min) { GLFW.glfwGetWindowSize(early, a, b); GLFW.glfwGetWindowPos(early, x, y); if (a[0] > 200 && b[0] > 150) GLFW.glfwSetWindowSize(game, a[0], b[0]); GLFW.glfwSetWindowPos(game, x[0], y[0]); }
            GLFW.glfwSetWindowAttrib(game, GLFW.GLFW_FOCUS_ON_SHOW, focus ? 1 : 0); if (max) GLFW.glfwMaximizeWindow(game); showing = true; if (min) GLFW.glfwIconifyWindow(game); else GLFW.glfwShowWindow(game); if (focus) GLFW.glfwFocusWindow(game);
        } catch (Throwable t) { LOG.warn("show", t); GLFW.glfwShowWindow(game); }
    }
    private boolean showing; private int after;
    /** ปิดหน้าต่างเก่าหลังหน้าต่างเกมวาดภาพแรกแล้ว จะได้ไม่เห็นช่องว่าง */
    private void dropEarly() { if (early == 0) return; long e = early; early = 0; try { org.lwjgl.glfw.Callbacks.glfwFreeCallbacks(e); GLFW.glfwDestroyWindow(e); } catch (Throwable t) { LOG.debug("drop", t); } }

    @Override public void render(int alpha) {
        Diag.beat(); if (tOver < 0) tOver = (System.nanoTime() - born) / 1e9;
        if (!apart) { super.render(alpha); return; }
        if (alpha < 255) { swap(); if (++after == 3) dropEarly(); }
    }

    /** ของเดิมเรียก addReads ผ่านโมดูลของคลาสลูกไม่ได้ จึงทำเองให้ครบ */
    @Override public void updateModuleReads(ModuleLayer layer) {
        Module fm = layer.findModule("forge").orElseThrow();
        CometWindow.class.getModule().addReads(fm);
        Class<?> k = Class.forName(fm, "net.minecraftforge.client.loading.ForgeLoadingOverlay");
        if (k == null) throw new IllegalStateException("ForgeLoadingOverlay not found");
        for (Method m : k.getMethods()) if (Modifier.isStatic(m.getModifiers()) && m.getName().equals("newInstance")) {
            try { f("loadingOverlay").set(this, m); return; } catch (Exception e) { throw new IllegalStateException(e); }
        }
        throw new IllegalStateException("newInstance not found");
    }

    @Override public void close() {
        if (closed) return; closed = true; Diag.stop();
        LOG.info("loading screen: {} frames, longest pause {} ms, >100 ms {}, >500 ms {}", paints, worst / 1_000_000, long1, long2);
        if (apart) {
            swap(); dropEarly(); try { ((ScheduledExecutorService) scheduler.get(this)).shutdown(); } catch (Throwable t) { LOG.debug("scheduler", t); }
            if (snapTex != 0) { GL32C.glDeleteTextures(snapTex); snapTex = 0; }
        } else {
            try { if (scene != null) scene.free(); } catch (Throwable t) { LOG.debug("free", t); }
            super.close();
        }
        if (memo != null && tHand > 0 && tOver > 0) try {
            double now = (System.nanoTime() - born) / 1e9;
            Files.writeString(memo, String.format(Locale.ROOT, "%.1f %.1f %.1f", tHand, tOver - tHand, Math.max(1, now - tOver - 2)));
        } catch (Throwable t) { LOG.debug("save timings", t); }
    }
}
