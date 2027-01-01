package th.cometmc.daohangmenu;

import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.CameraType;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.sounds.SoundEvents;

/**
 * After the link sequence on the title screen:
 *  TUNNEL - black screen with the "Daohang Studio presents" card, drawn over the connecting / loading screens
 *  EXIT   - purple "FLOOR 01" teleport veil that clears onto the world.
 *           First-time players: input locked (CutsceneScreen), camera turned to face them,
 *           spawn sparkles + letterbox until the cutscene ends.
 */
final class Warp {
    private Warp() {}

    enum Phase { NONE, TUNNEL, EXIT }

    static Phase phase = Phase.NONE;
    static boolean cutscene;
    static String name = "";
    private static long tStart, tExit;
    private static int exitTicks, calm;
    private static long readyAt, lastFrame, worldAt;
    private static final org.slf4j.Logger LOG = org.slf4j.LoggerFactory.getLogger("DaohangMenu");

    private static boolean loading(net.minecraft.client.gui.screens.Screen s) {
        return s instanceof net.minecraft.client.gui.screens.ReceivingLevelScreen || s instanceof net.minecraft.client.gui.screens.ConnectScreen || s instanceof net.minecraft.client.gui.screens.ProgressScreen
                || s instanceof net.minecraft.client.gui.screens.GenericDirtMessageScreen || s instanceof net.minecraft.client.gui.screens.LevelLoadingScreen || s instanceof DaohangTitleScreen;
    }
    private static boolean savedHideGui, hidGui;
    private static CameraType savedCam;

    static final long MIN_TUNNEL_NEW = 1800L;
    static final long EXIT_NEW = 4950L, RESTORE_NEW = 4600L, EXIT_RET = 2000L;

    static long now() { return System.currentTimeMillis(); }

    /** ms into the first-join exit while the cutscene camera is held, else -1 (TUNNEL counts as 0) */
    static float cutsceneMs() {
        if (!cutscene || !hidGui) return -1f;
        if (phase == Phase.TUNNEL) return 0f;
        if (phase == Phase.EXIT) return (float) (now() - tExit);
        return -1f;
    }

    static void start(boolean newPlayer, String playerName) {
        phase = Phase.TUNNEL;
        cutscene = newPlayer;
        name = playerName == null ? "" : playerName;
        tStart = now();
        tExit = 0L;
        exitTicks = 0;
        readyAt = worldAt = 0L;
        calm = 0;
        Veil.open(0);
    }

    /** stop the warp; closeScreen=false when called from inside a screen-opening event */
    static void cancel(boolean closeScreen) {
        if (phase == Phase.NONE) return;
        phase = Phase.NONE;
        Veil.close();
        restore();
        Minecraft mc = Minecraft.m_91087_();
        if (closeScreen && mc.f_91080_ instanceof CutsceneScreen) mc.m_91152_(null);
    }

    private static void restore() {
        if (hidGui) {
            Minecraft mc = Minecraft.m_91087_();
            mc.f_91066_.f_92062_ = savedHideGui;
            if (savedCam != null) mc.f_91066_.m_92157_(savedCam);
            savedCam = null;
            hidGui = false;
        }
    }

    private static void play(net.minecraft.sounds.SoundEvent ev, float pitch, float vol) {
        try {
            Minecraft.m_91087_().m_91106_().m_120367_(SimpleSoundInstance.m_119755_(ev, pitch, vol));
        } catch (Throwable ignored) { }
    }

    static void tick() {
        if (phase == Phase.NONE) return;
        Minecraft mc = Minecraft.m_91087_();
        long n = now();
        if (phase == Phase.TUNNEL) {
            if (n - tStart > 120000L) { cancel(true); return; }
            boolean inWorld = mc.f_91073_ != null && mc.f_91074_ != null;
            if (inWorld && cutscene && !(mc.f_91080_ instanceof CutsceneScreen)) {
                mc.m_91152_(new CutsceneScreen()); // lock input from the moment the world exists
                if (!hidGui) {
                    savedHideGui = mc.f_91066_.f_92062_;
                    mc.f_91066_.f_92062_ = true;
                    savedCam = mc.f_91066_.m_92176_();
                    mc.f_91066_.m_92157_(CameraType.THIRD_PERSON_FRONT); // camera in front of the player, facing them
                    mc.f_91074_.m_146926_(0f);
                    hidGui = true;
                }
            }
            // only the game's own loading screens hold the tunnel. Any other screen (pause menu after losing focus, chat, a mod's window) must never keep the player in here
            boolean ready = inWorld && !loading(mc.f_91080_);
            if (!inWorld) worldAt = 0L; else if (worldAt == 0L) worldAt = n;
            if (!ready) { readyAt = 0L; calm = 0; }
            else if (readyAt == 0L) readyAt = n;
            // a short wait for steady frames (chunks, skins, shaders), never longer than 1.5 s, and 12 s in the world at the very most
            boolean steady = ready && (calm >= 6 || n - readyAt > 1500L) || inWorld && n - worldAt > 12000L;
            Veil.sync(mc.f_91080_ instanceof net.minecraft.client.gui.screens.ConfirmScreen);
            if (steady && n - tStart >= (cutscene ? MIN_TUNNEL_NEW : 0L)) {
                phase = Phase.EXIT;
                tunnelLen = (float) (n - tStart);
                LOG.info("entered: {} ms after connecting, {} ms after the world was there, screen {}, focused {}", n - tStart, n - worldAt, mc.f_91080_ == null ? "-" : mc.f_91080_.getClass().getSimpleName(), mc.m_91302_());
                tExit = n;
                exitTicks = 0;
                Joined.mark(name);
                if (!cutscene) play(SoundEvents.f_144243_, 0.8f, 1.0f);  // amethyst chime
            }
            return;
        }
        exitTicks++;
        if (cutscene && exitTicks == 6) { play(SoundEvents.f_11736_, 1.6f, 0.8f); play(SoundEvents.f_144243_, 1.4f, 1.0f); } // white flash
        if (cutscene && exitTicks == 35) play(SoundEvents.f_144243_, 0.9f, 0.7f);  // ground ring
        if (mc.f_91073_ != null && mc.f_91074_ != null) spawnParticles(mc.f_91073_, mc.f_91074_, exitTicks, cutscene);
        long el = n - tExit;
        if (cutscene && hidGui && el > RESTORE_NEW) { // camera back to the player's own view under the black dip
            restore();
            if (mc.f_91080_ instanceof CutsceneScreen) mc.m_91152_(null);
        }
        if (el > (cutscene ? EXIT_NEW : EXIT_RET)) {
            phase = Phase.NONE;
            restore();
            if (mc.f_91080_ instanceof CutsceneScreen) mc.m_91152_(null);
        }
    }

    /** small glowing sparkles: a slow ring at the feet, a rising helix, a soft burst as the veil clears */
    private static void spawnParticles(ClientLevel lv, LocalPlayer p, int tk, boolean full) {
        double px = p.m_20185_(), py = p.m_20186_(), pz = p.m_20189_();
        if (full) { // small white motes rising around the player while they materialise
            if (tk < 10 || tk > 60) return;
            for (int strand = 0; strand < 2; strand++) {
                double h = (tk * 0.05) % 2.0, a = tk * 0.38 + strand * Math.PI, r = 0.8 - h * 0.1;
                lv.m_7106_(ParticleTypes.f_123810_, px + Math.cos(a) * r, py + h, pz + Math.sin(a) * r, 0.0, 0.004, 0.0);
            }
            return;
        }
        if (tk < 4 || tk > 40 || tk % 2 != 0) return;
        for (int k = 0; k < 6; k++) {
            double a = tk * 0.12 + k * Math.PI / 3.0, r = 0.9;
            lv.m_7106_(ParticleTypes.f_123771_, px + Math.cos(a) * r, py + 0.08, pz + Math.sin(a) * r, 0.0, 0.0, 0.0);
        }
    }

    // ------------------------------------------------------------------ rendering

    static void render(GuiGraphics g, int W, int H) {
        if (phase == Phase.NONE) return;
        long f = System.nanoTime();
        if (f - lastFrame < 90_000_000L) calm++; else calm = 0;
        lastFrame = f;
        if (phase == Phase.EXIT && ++exitFrames == 3) Veil.close();
        if (phase == Phase.TUNNEL) exitFrames = 0;
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        g.m_280168_().m_85836_();
        g.m_280168_().m_252880_(0f, 0f, 400f);
        if (phase == Phase.TUNNEL) renderTunnel(g, W, H, now() - tStart);
        else renderExit(g, W, H, now() - tExit);
        g.m_280168_().m_85849_();
        RenderSystem.disableBlend();
    }

    private static int exitFrames;
    private static float tunnelLen = 0f;
    /** keeps the tunnel's clock running smoothly into the exit */
    private static float tunnelT(float e) { return tunnelLen + e; }

    static float frac(float v) { return v - (float) Math.floor(v); }

    /** while connecting/loading: the studio card, then a warp tunnel of light that keeps moving until the world is ready */
    static void renderTunnel(GuiGraphics g, int W, int H, float t) {
        Gfx.fill(g, 0, 0, W, H, 0x000000, 1f);
        float tw = Gfx.win(t, 1300f, 1900f);
        if (tw > 0f) warpTunnel(g, W, H, t, tw, 1f + 0.6f * Gfx.smooth(Gfx.win(t, 1300f, 4000f)));
        studioCard(g, W, H, t, 1f - Gfx.win(t, 1300f, 1700f));
        if (t > 1900f) status(g, W, H, t, Gfx.win(t, 1900f, 2300f));
    }

    static final int[] LINE_RGB = {0xFFFFFF, 0x7FDBFF, 0x3D8BFF, 0x9C7BFF, 0xCFEFFF, 0x56F0E0};

    static float hash(int i, int k) {
        int h = i * 374761393 + k * 668265263;
        h = (h ^ (h >>> 13)) * 1274126177;
        return ((h ^ (h >>> 16)) & 0xFFFFFF) / (float) 0x1000000;
    }

    /** light streaks rushing out from the centre, as if flying down a tunnel */
    static void warpTunnel(GuiGraphics g, int W, int H, float t, float alpha, float speed) {
        float cx = W / 2f, cy = H / 2f, R = (float) Math.hypot(W, H) * 0.5f;
        float s = Math.min(W / 1920f, H / 1080f);
        // soft rotating rays + glow in the middle
        Gfx.center(g, "c_burst", Art.C_BURST, cx, cy, H * 1.9f, t * 0.012f, 0.22f * alpha);
        float pulse = 0.85f + 0.15f * (float) Math.sin(t / 260.0);
        Gfx.center(g, "c_glow", Art.C_GLOW, cx, cy, H * 0.55f * pulse, 0f, 0.9f * alpha);
        int n = 110;
        for (int i = 0; i < n; i++) {
            float ang = hash(i, 1) * 360f + t * 0.006f;
            float z = frac(hash(i, 2) - t * 0.00042f * speed * (0.8f + 0.4f * hash(i, 3)));
            float d = 0.04f + z * 0.96f;
            float r = R * 0.05f / d;
            if (r > R * 1.25f) continue;
            float near = 1f - z;
            float len = r * (0.25f + 0.35f * near) * speed;
            float th = (1.5f + 7f * near * near) * Math.max(0.6f, s * 1.6f);
            int rgb = LINE_RGB[i % LINE_RGB.length];
            float a = alpha * Gfx.win(near, 0f, 0.25f) * (0.55f + 0.45f * hash(i, 4));
            line(g, cx, cy, ang, r, len, th, rgb, a);
        }
    }

    private static void line(GuiGraphics g, float cx, float cy, float ang, float dist, float len, float th, int rgb, float a) {
        if (a <= 0.004f || len < 1f) return;
        com.mojang.blaze3d.vertex.PoseStack ps = g.m_280168_();
        ps.m_85836_();
        ps.m_252880_(cx, cy, 0f);
        ps.m_252781_(com.mojang.math.Axis.f_252403_.m_252977_(ang));
        Gfx.drawTint(g, "c_line", Art.C_LINE, dist - len, -th / 2f, len, th,
                ((rgb >> 16) & 255) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f, a);
        ps.m_85849_();
    }

    static boolean inWorld() { return Minecraft.m_91087_().f_91073_ != null; }
    static long started() { return tStart; }

    /** "CONNECTING TO COMET MC" under the tunnel so the wait never looks frozen */
    static void status(GuiGraphics g, int W, int H, float t, float a) {
        if (a < 0.02f) return;
        Minecraft mc = Minecraft.m_91087_();
        boolean in = mc.f_91073_ != null;
        float k = Math.min(W / 1920f, H / 1080f) * 1.25f;
        int[] art = in ? Art.T_ENTER : Art.T_CONN;
        Gfx.center(g, in ? "t_enter" : "t_conn", art, W / 2f, H - 70f * k, art[2] * k * 0.8f, 0f, a * (0.72f + 0.28f * (float) Math.sin(t / 420.0)));
    }

    /** emblem + typed "Daohang Studio" + PRESENTS, centred; t = ms since it started */
    static void studioCard(GuiGraphics g, int W, int H, float t, float alpha) {
        float cx = W / 2f, cy = H / 2f, s = Math.min(W / 1920f, H / 1080f);
        float ca = Gfx.win(t, 200f, 500f) * alpha;
        if (ca <= 0.003f) return;
        float em = 150f * s * 1.25f;
        float sw = Art.C_STUDIO[2] * s * 1.25f, sh = Art.C_STUDIO[3] * s * 1.25f;
        float left = cx - (em + 24f * s + sw) / 2f;
        Gfx.draw(g, "c_emblem", Art.C_EMBLEM, left, cy - em / 2f - 10f * s, em, em, ca);
        Gfx.drawClipX(g, "c_studio", Art.C_STUDIO, left + em + 24f * s, cy - sh / 2f - 10f * s, sw, sh, Gfx.win(t, 350f, 1050f), ca);
        Gfx.center(g, "c_presents", Art.C_PRESENTS, cx, cy + sh / 2f + 30f * s, Art.C_PRESENTS[2] * s * 1.25f, 0f, ca * Gfx.win(t, 900f, 1200f));
    }

    /** small location caption, bottom-left */
    static void caption(GuiGraphics g, int W, int H, float s, float a) {
        if (a < 0.02f) return;
        net.minecraft.client.gui.Font f = Minecraft.m_91087_().f_91062_;
        int al = Math.max(8, Math.round(a * 255f)) << 24;
        float x = 48f * s, y = H - 120f * s;
        g.m_280168_().m_85836_();
        g.m_280168_().m_252880_(x, y, 0f);
        float k = Math.max(1.6f, 3.4f * s);
        g.m_280168_().m_85841_(k * 0.62f, k * 0.62f, 1f);
        g.m_280056_(f, "FLOOR 01", 0, 0, 0xB8C4D6 | al, true);
        g.m_280168_().m_85849_();
        g.m_280168_().m_85836_();
        g.m_280168_().m_252880_(x, y + 11f * k * 0.62f, 0f);
        g.m_280168_().m_85841_(k, k, 1f);
        g.m_280056_(f, "COMET MC", 0, 0, 0xFFFFFF | al, true);
        g.m_280168_().m_85849_();
    }

    static void letterbox(GuiGraphics g, int W, int H, float amt) {
        float bh = H * 0.11f * Gfx.clamp01(amt);
        if (bh < 0.5f) return;
        Gfx.fill(g, 0, 0, W, bh, 0x000000, 1f);
        Gfx.fill(g, 0, H - bh, W, H, 0x000000, 1f);
    }

    /**
     * first-time players: black "Daohang Studio presents" card -> white flash -> the character materialises with light streaks and a ground ring;
     * returning players: a short title card. Then the world.
     */
    static void renderExit(GuiGraphics g, int W, int H, float e) {
        float cx = W / 2f, cy = H / 2f;
        float s = Math.min(W / 1920f, H / 1080f);
        if (cutscene) {
            // black studio card -> white flash -> the character materialises (world-space part in Fx)
            if (e < 450f) { Gfx.fill(g, 0, 0, W, H, 0x000000, 1f); warpTunnel(g, W, H, tunnelT(e), 1f, 1.6f + 3f * Gfx.easeIn(Gfx.win(e, 0f, 450f))); }
            Gfx.fill(g, 0, 0, W, H, 0xFFFFFF, Gfx.win(e, 250f, 450f) * (1f - Gfx.smooth(Gfx.win(e, 600f, 1400f))));
            caption(g, W, H, s, Gfx.win(e, 2000f, 2500f) * (1f - Gfx.win(e, 3900f, 4400f)));
            float dip = e < RESTORE_NEW ? Gfx.win(e, 4250f, 4550f) : 1f - Gfx.win(e, RESTORE_NEW, EXIT_NEW);
            Gfx.fill(g, 0, 0, W, H, 0x000000, dip);
        } else {
            if (e < 400f) { Gfx.fill(g, 0, 0, W, H, 0x000000, 1f); warpTunnel(g, W, H, tunnelT(e), 1f, 1.6f + 3f * Gfx.easeIn(Gfx.win(e, 0f, 400f))); }
            Gfx.fill(g, 0, 0, W, H, 0xFFFFFF, Gfx.win(e, 200f, 400f) * (1f - Gfx.smooth(Gfx.win(e, 450f, 1100f))));
            Gfx.fill(g, 0, 0, W, H, 0x05070C, 0.55f * Gfx.win(e, 400f, 700f) * (1f - Gfx.win(e, 1300f, 1900f)));
            float ta = Gfx.win(e, 450f, 800f) * (1f - Gfx.win(e, 1350f, 1850f));
            Gfx.center(g, "c_card", Art.C_CARD, cx, cy, Art.C_CARD[2] * s * 1.05f, 0f, ta);
        }
    }
}
