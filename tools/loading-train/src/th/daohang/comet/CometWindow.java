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
    private Method frame; private Constructor<?> newFb;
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
            newFb = EarlyFramebuffer.class.getDeclaredConstructor(RenderElement.DisplayContext.class); newFb.setAccessible(true);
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
                    tick.set(this, ex.scheduleWithFixedDelay(() -> { try { frame.invoke(this); } catch (Throwable x) { LOG.debug("frame", x); } }, 1, 13, TimeUnit.MILLISECONDS));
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
        scene.draw(c.width(), c.height(), progress(), stage);
    }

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

    @Override public long setupMinecraftWindow(IntSupplier w, IntSupplier h, Supplier<String> title, LongSupplier mon) {
        synchronized (lock) { handed = true; }
        long r = super.setupMinecraftWindow(w, h, title, mon);
        tHand = (System.nanoTime() - born) / 1e9;
        return r;
    }

    @Override public void render(int alpha) {
        if (tOver < 0) tOver = (System.nanoTime() - born) / 1e9;
        super.render(alpha);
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
        if (closed) return; closed = true;
        try { if (scene != null) scene.free(); } catch (Throwable t) { LOG.debug("free", t); }
        super.close();
        if (memo != null && tHand > 0 && tOver > 0) try {
            double now = (System.nanoTime() - born) / 1e9;
            Files.writeString(memo, String.format(Locale.ROOT, "%.1f %.1f %.1f", tHand, tOver - tHand, Math.max(1, now - tOver - 2)));
        } catch (Throwable t) { LOG.debug("save timings", t); }
    }
}
