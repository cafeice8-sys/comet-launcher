package th.cometmc.daohangmenu;

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ConnectScreen;
import net.minecraft.client.gui.screens.OptionsScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.client.multiplayer.ServerData;
import net.minecraft.client.multiplayer.resolver.ServerAddress;
import net.minecraft.client.renderer.texture.AbstractTexture;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraftforge.client.gui.ModListScreen;
import net.minecraftforge.fml.loading.FMLPaths;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static th.cometmc.daohangmenu.Gfx.*;

/**
 * DAOHANG title screen v2.1: sky-realm scene + boot intro, menu on the right,
 * PLAY runs the link sequence (shards, HUD checks, log in, character data, welcome) before connecting.
 */
public class DaohangTitleScreen extends Screen {
    private static boolean bootShown = false;

    private static final String[] ITEMS = {"play", "single", "mods", "settings", "quit"};
    private static final int[][] ITEM_ART_N = {Art.MI_PLAY_N, Art.MI_SINGLE_N, Art.MI_MODS_N, Art.MI_SETTINGS_N, Art.MI_QUIT_N};
    private static final String[] CHECKS = {"chk_visual", "chk_audio", "chk_motion", "chk_network", "chk_player"};

    private static final float T_FLASH = 2700f;   // boot -> scene transition
    private static final float T_MENU = 3300f;    // menu starts appearing

    private long start;
    private boolean filtersDone;
    private int hovered = -1;
    private String server = "play.mcsv.me:11827";

    // link sequence after PLAY
    private long linkStart = 0L;   // 0 = not running
    private boolean linkNew;       // first time on this PC
    private long decided = 0L;     // time the character dialog was accepted
    private long linkBack = 0L;    // NO pressed: fading back to the menu
    private int chrHover = -1;     // 0 yes, 1 no
    private boolean connected;
    private static final int[] SHARD_COLS = {0x2FB6E8, 0xE040C8, 0x22B04A, 0xD9C21E, 0xE0352B, 0x8A8A8A, 0x111111};

    public DaohangTitleScreen() {
        super(Component.m_237113_("Daohang"));
    }

    @Override
    protected void m_7856_() { // init
        if (start == 0L) {
            start = System.currentTimeMillis();
            if (bootShown) start -= (long) (T_MENU + 2200f); // returning to the menu: show it straight away
        }
        server = readServer();
        if (connected) resetLink(); // shown again after a kick / failed connection / Cancel: never keep the final black frame
    }

    /** back to a clean, clickable menu */
    private void resetLink() {
        linkStart = 0L;
        linkBack = 0L;
        decided = 0L;
        connected = false;
        chrHover = -1;
        hovered = -1;
    }

    private float t() { return (float) (System.currentTimeMillis() - start); }

    private static String playerName() {
        try { return Minecraft.m_91087_().m_91094_().m_92546_(); } catch (Throwable e) { return ""; }
    }

    private void setFilters() {
        if (filtersDone) return;
        filtersDone = true;
        String[] all = {"bh0", "bh1", "bh2", "bh3", "bh4", "bh5", "logo", "bt", "hint", "ringa", "ringb", "ringc",
                "mi_play_n", "mi_play_h", "mi_single_n", "mi_single_h", "mi_mods_n", "mi_mods_h", "mi_settings_n", "mi_settings_h",
                "mi_quit_n", "mi_quit_h", "c_card", "c_emblem", "c_studio", "c_presents", "c_burst", "c_line", "c_glow", "chk_visual", "chk_audio", "chk_motion", "chk_network", "chk_player",
                "l_bg", "l_shard", "l_hudo", "l_hudi", "l_dotp", "l_dotg", "l_login", "l_chr", "l_chrnew",
                "l_yes", "l_yesh", "l_no", "l_noh", "l_welcome", "l_star"};
        for (String n : all) {
            try {
                AbstractTexture at = this.f_96541_.m_91097_().m_118506_(tex(n));
                if (at != null) at.m_117960_(true, false);
            } catch (Throwable ignored) { }
        }
    }

    // UI space: 1920x1080 design units, right edge pinned to the screen's right edge
    private float uiScale() { return Math.min(this.f_96543_ / 1920f, this.f_96544_ / 1080f); }
    private float uiOriginX() { return this.f_96543_ / uiScale() - 1920f; }
    private float uiOriginY() { return (this.f_96544_ / uiScale() - 1080f) / 2f; }
    private static final float MENU_RIGHT = 1880f, MENU_TOP = 420f, MENU_STEP = 100f;

    private int itemAt(double mx, double my) {
        float s = uiScale();
        float dx = (float) mx / s - uiOriginX();
        float dy = (float) my / s - uiOriginY();
        for (int i = 0; i < ITEMS.length; i++) {
            int[] a = ITEM_ART_N[i];
            float x1 = MENU_RIGHT - a[2], y1 = MENU_TOP + i * MENU_STEP + 22, y2 = y1 + a[3] - 34;
            if (dx >= x1 - 20 && dx <= MENU_RIGHT && dy >= y1 && dy <= y2) return i;
        }
        return -1;
    }

    @Override
    public void m_88315_(GuiGraphics g, int mouseX, int mouseY, float partial) { // render
        setFilters();
        float t = t();
        long now = System.currentTimeMillis();
        int W = this.f_96543_, H = this.f_96544_;
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        float u = linkStart != 0L ? (float) (now - linkStart) : -1f;
        float dive = 0f;

        // ---------- scene (cover fit, parallax) ----------
        float sceneIn = ease(win(t, T_FLASH - 200f, T_FLASH + 1700f));
        float cover = Math.max(W / 1920f, H / 1080f);
        float zoom = (1.06f + 0.12f * (1f - sceneIn)) * (1f + 0.7f * dive);
        float mxn = W > 0 ? (mouseX / (float) W - 0.5f) : 0f;
        float myn = H > 0 ? (mouseY / (float) H - 0.5f) : 0f;
        PoseStack ps = g.m_280168_();
        float time = t / 1000f;
        // ---------- scene: black hole, disk shimmering (cross-faded frames), slow drift ----------
        {
            float k = cover * zoom * 1.12f * (1.0f + 0.015f * (float) Math.sin(time * 0.25));
            float bw = 1920f * k, bh = 1080f * k;
            float bx = W / 2f - W * 0.07f - bw / 2f - mxn * 18f, by = H / 2f - bh / 2f - myn * 10f;
            float ft = t / 650f;
            int f0 = ((int) Math.floor(ft)) % 6, f1 = (f0 + 1) % 6;
            float bl = ft - (float) Math.floor(ft);
            bl = bl * bl * (3f - 2f * bl);
            draw(g, "bh" + f0, Art.BH0, bx, by, bw, bh, 1f);
            draw(g, "bh" + f1, Art.BH0, bx, by, bw, bh, bl);
        }

        // ---------- menu ----------
        float menuA = 1f;
        if (u >= 0) menuA = 1f - win(u, 0f, 300f);
        float dlgA = 0f;
        float s = uiScale();
        ps.m_85836_();
        ps.m_252880_(0f, 0f, 300f);
        ps.m_85841_(s, s, 1f);
        ps.m_252880_(uiOriginX(), uiOriginY(), 0f);
        float logoIn = ease(win(t, T_MENU - 100f, T_MENU + 600f)) * menuA;
        float lsc = 0.85f;
        draw(g, "logo", Art.LOGO, 1900f - Art.LOGO[2] * lsc + 40f * (1f - logoIn), 40f, Art.LOGO[2] * lsc, Art.LOGO[3] * lsc, logoIn);
        boolean interactive = t > T_MENU + 400f && u < 0;
        hovered = interactive ? itemAt(mouseX, mouseY) : -1;
        for (int i = 0; i < ITEMS.length; i++) {
            float in = ease(win(t, T_MENU + 150f + i * 90f, T_MENU + 650f + i * 90f)) * menuA * (1f - 0.6f * dlgA);
            int[] a = ITEM_ART_N[i];
            boolean h = i == hovered;
            float slide = 60f * (1f - in) + (h ? -10f : 0f) + (u >= 0 ? 80f * win(u, 0f, 300f) : 0f);
            draw(g, "mi_" + ITEMS[i] + (h ? "_h" : "_n"), a, MENU_RIGHT - a[2] + slide, MENU_TOP + i * MENU_STEP, a[2], a[3], in);
        }
        ps.m_85849_();


        ps.m_85836_();
        ps.m_252880_(0f, 0f, 300f); // everything below sits in front of the 3D character
        // ---------- boot overlay ----------
        float bootOut = 1f - ease(win(t, T_FLASH, T_FLASH + 700f));
        if (bootOut > 0.003f) renderBoot(g, t, W, H, bootOut);
        float flash = win(t, T_FLASH - 150f, T_FLASH) * (1f - win(t, T_FLASH, T_FLASH + 900f));
        fill(g, 0, 0, W, H, 0xFFFFFF, flash);
        if (t > T_FLASH + 1800f) bootShown = true;

        // ---------- link sequence ----------
        if (u >= 0) renderLink(g, W, H, u, now, mouseX, mouseY);
        ps.m_85849_();
        RenderSystem.disableBlend();
    }

    private static float frac(float v) { return v - (float) Math.floor(v); }

    /** chr-dialog panel rect in GUI px: {x, y, scale} (panel texture 900x520) */
    private float[] chrRect() {
        int W = this.f_96543_, H = this.f_96544_;
        float pw = Math.min(W * 0.8f, H * 1.15f), sc = pw / 900f;
        return new float[]{W / 2f - pw / 2f, H / 2f - 520f * sc / 2f, sc};
    }

    private int chrButtonAt(double mx, double my) {
        float[] r = chrRect();
        float[][] c = {{300f, 420f}, {600f, 420f}};
        for (int i = 0; i < 2; i++) {
            float bx = r[0] + c[i][0] * r[2], by = r[1] + c[i][1] * r[2];
            if (Math.abs(mx - bx) <= 110f * r[2] && Math.abs(my - by) <= 35f * r[2]) return i;
        }
        return -1;
    }

    private void text(GuiGraphics g, String str, float x, float y, float scale, int argb) {
        PoseStack ps = g.m_280168_();
        ps.m_85836_();
        ps.m_252880_(x, y, 0f);
        ps.m_85841_(scale, scale, 1f);
        g.m_280056_(this.f_96547_, str, 0, 0, argb, false);
        ps.m_85849_();
    }

    private void renderLink(GuiGraphics g, int W, int H, float u, long now, int mouseX, int mouseY) {
        float cx = W / 2f, cy = H / 2f;
        float diag = (float) Math.sqrt(W * (double) W + H * (double) H);
        float back = linkBack != 0L ? 1f - win((float) (now - linkBack), 0f, 450f) : 1f;
        if (linkBack != 0L && now - linkBack > 470L) { linkStart = 0L; linkBack = 0L; decided = 0L; return; }
        float v = decided != 0L ? (float) (now - decided) : -1f;
        if (connected && v > 5000f) { resetLink(); return; } // safety net: the menu is still on screen long after connecting
        float A = back;

        // background
        Gfx.cover(g, "l_bg", Art.L_BG, W, H, 1f, win(u, 0f, 400f) * A);

        // 1) colour shards bursting from the centre
        if (u > 350f && u < 2900f) {
            for (int i = 0; i < 84; i++) {
                float ang = (i * 137.508f) % 360f;
                float delay = (i % 14) * 70f;
                float p = win(u, 400f + delay, 400f + delay + 1500f);
                if (p <= 0f || p >= 1f) continue;
                float pe = (float) Math.pow(p, 1.7);
                float dist = diag * (0.02f + pe * 0.85f);
                float len = diag * (0.03f + p * 0.42f);
                float th = H * (0.008f + p * 0.085f) * (0.5f + ((i * 7) % 5) / 5f);
                Gfx.shard(g, cx, cy, ang, dist, len, th, SHARD_COLS[i % SHARD_COLS.length], A * (1f - win(p, 0.8f, 1f)));
            }
        }

        // 2) HUD rings with OK + sense checks turning green
        float ha = win(u, 2700f, 3000f) * (1f - win(u, 4500f, 4800f)) * A;
        if (ha > 0.003f) {
            float g1 = 0.6f + 0.4f * ease(win(u, 2700f, 3150f));
            float x1 = cx - W * 0.16f, w1 = H * 0.78f * g1;
            Gfx.center(g, "l_hudo", Art.L_HUDO, x1, cy + H * 0.04f, w1, u * 0.012f, ha);
            Gfx.center(g, "l_hudi", Art.L_HUDI, x1, cy + H * 0.04f, w1 * 0.55f, 0f, ha);
            float a2 = ha * win(u, 3000f, 3300f);
            float g2 = 0.6f + 0.4f * ease(win(u, 3000f, 3400f));
            float x2 = cx + W * 0.1f, w2 = H * 0.62f * g2;
            Gfx.center(g, "l_hudo", Art.L_HUDO, x2, cy - H * 0.16f, w2, -u * 0.016f, a2);
            Gfx.center(g, "l_hudi", Art.L_HUDI, x2, cy - H * 0.16f, w2 * 0.55f, 0f, a2);
            for (int i = 0; i < 5; i++) {
                float da = ha * win(u, 2900f + i * 80f, 3100f + i * 80f);
                boolean ok = u > 3600f + i * 170f;
                Gfx.center(g, ok ? "l_dotg" : "l_dotp", Art.L_DOTP, W - H * 0.09f, H * (0.18f + i * 0.15f), H * 0.1f * (ok ? 1f + 0.15f * (1f - win(u, 3600f + i * 170f, 3750f + i * 170f)) : 1f), u * 0.05f, da);
            }
        }

        // 3) Log in panel, account typed out, password dots
        float la = win(u, 4800f, 5100f) * (1f - win(u, 6600f, 6900f)) * A;
        if (la > 0.003f) {
            float pw = Math.min(W * 0.7f, H * 1.05f), sc = pw / 760f, px = cx - pw / 2f, py = cy - 360f * sc / 2f;
            Gfx.draw(g, "l_login", Art.L_LOGIN, px, py, pw, 360f * sc, la);
            String nm = playerName();
            int shown = (int) Math.max(0, Math.min(nm.length(), (u - 5200f) / 90f));
            int col = ((int) (la * 255f) << 24) | 0x1F3550;
            float ts = 30f * sc / 8f;
            text(g, nm.substring(0, shown) + ((((int) (u / 300f)) % 2 == 0 && shown < nm.length()) ? "_" : ""), px + 410f * sc, py + 168f * sc + 1.5f * ts, ts * 0.8f, col);
            int dots = (int) Math.max(0, Math.min(8, (u - 5900f) / 60f));
            text(g, "********".substring(0, dots), px + 410f * sc, py + 268f * sc + 1.5f * ts, ts * 0.8f, col);
        }

        // 4) character data dialog
        boolean returning = !linkNew;
        if (!returning && decided == 0L && u > 8500f) decided = now;
        float ca = win(u, 6900f, 7200f) * (v >= 0 ? 1f - win(v, 0f, 300f) : 1f) * A;
        chrHover = -1;
        if (ca > 0.003f) {
            float[] r = chrRect();
            Gfx.draw(g, returning ? "l_chr" : "l_chrnew", Art.L_CHR, r[0], r[1], 900f * r[2], 520f * r[2], ca);
            float ts = 34f * r[2] / 8f;
            String nm = playerName();
            int col = ((int) (ca * 255f) << 24) | 0xFFFFFF;
            float nw = this.f_96547_.m_92895_(nm) * ts * 0.8f;
            text(g, nm, r[0] + 450f * r[2] - nw / 2f, r[1] + 280f * r[2], ts * 0.8f, col);
            if (returning) {
                if (decided == 0L && linkBack == 0L && u > 7200f) chrHover = chrButtonAt(mouseX, mouseY);
                Gfx.draw(g, chrHover == 0 ? "l_yesh" : "l_yes", Art.L_YES, r[0] + 190f * r[2], r[1] + 385f * r[2], 220f * r[2], 70f * r[2], ca);
                Gfx.draw(g, chrHover == 1 ? "l_noh" : "l_no", Art.L_NO, r[0] + 490f * r[2], r[1] + 385f * r[2], 220f * r[2], 70f * r[2], ca);
            }
        }

        // 5) Welcome -> blue starburst -> white -> connect
        if (v >= 0) {
            fill(g, 0, 0, W, H, 0x8C8C8C, win(v, 200f, 500f));
            float wa = win(v, 450f, 850f) * (1f - win(v, 1900f, 2200f));
            Gfx.center(g, "l_welcome", Art.L_WELCOME, cx, cy, Math.min(W * 0.62f, H * 1.25f), 0f, wa);
            float sa = win(v, 2050f, 2300f);
            Gfx.center(g, "l_star", Art.L_STAR, cx, cy, diag * 1.3f * (1f + 0.5f * win(v, 2050f, 3300f)), v * 0.012f, sa);
            fill(g, 0, 0, W, H, 0xFFFFFF, win(v, 2750f, 2950f) * (1f - win(v, 2950f, 3250f)));
            fill(g, 0, 0, W, H, 0x000000, win(v, 2950f, 3250f));
            if (v >= 3300f && !connected) {
                connected = true;
                bootShown = true;
                Warp.start(linkNew, playerName());
                ServerData data = new ServerData("Comet MC", server, false);
                ConnectScreen.m_278792_(this, this.f_96541_, ServerAddress.m_171864_(server), data, false);
            }
        }
    }

    private void renderBoot(GuiGraphics g, float t, int W, int H, float alpha) {
        int a = (int) (alpha * 255f);
        g.m_280024_(0, 0, W, H, (a << 24) | 0xF4FAFF, (a << 24) | 0xD6ECFF);
        float s = uiScale();
        PoseStack ps = g.m_280168_();
        ps.m_85836_();
        ps.m_252880_(W / 2f, H / 2f, 0f);
        ps.m_85841_(s, s, 1f);
        float appear = ease(win(t, 150f, 900f));
        float burst = ease(win(t, T_FLASH - 300f, T_FLASH + 500f));
        float rs = (0.62f + 0.38f * appear) * (1f + 1.4f * burst);
        float time = t / 1000f;
        float ra = alpha * appear;
        Gfx.center(g, "ringa", Art.RINGA, 260f, 0f, Art.RINGA[2] * rs, time * 28f, ra * 0.95f);
        Gfx.center(g, "ringb", Art.RINGB, 260f, 0f, Art.RINGB[2] * rs * 0.96f, -time * 45f, ra * 0.9f);
        Gfx.center(g, "ringc", Art.RINGC, 260f, 0f, Art.RINGC[2] * rs * 0.92f, time * 80f, ra * 0.9f);
        Gfx.center(g, "bt", Art.BT, 260f, 0f, Art.BT[2] * 0.62f, 0f, alpha * ease(win(t, 1700f, 2300f)));
        for (int i = 0; i < CHECKS.length; i++) {
            float in = ease(win(t, 500f + i * 300f, 800f + i * 300f));
            int[] ar = Art.CHK_VISUAL;
            draw(g, CHECKS[i], ar, -760f - 50f * (1f - in), -230f + i * 92f, ar[2], ar[3], alpha * in);
        }
        float hint = alpha * (0.45f + 0.35f * (float) Math.sin(time * 4.0)) * win(t, 600f, 1000f);
        Gfx.center(g, "hint", Art.HINT, 0f, 470f, Art.HINT[2] * 0.9f, 0f, hint);
        ps.m_85849_();
    }

    private void skipIntro() {
        if (t() < T_FLASH - 150f) start = System.currentTimeMillis() - (long) (T_FLASH - 150f);
    }

    private void click() {
        this.f_96541_.m_91106_().m_120367_(SimpleSoundInstance.m_263171_(SoundEvents.f_12490_, 1.0F));
    }

    private void beginLink(boolean newPlayer) {
        linkStart = System.currentTimeMillis();
        linkNew = newPlayer;
        decided = 0L;
        linkBack = 0L;
        connected = false;
        try {
            this.f_96541_.m_91106_().m_120367_(SimpleSoundInstance.m_119755_(SoundEvents.f_11736_, 1.5f, 0.5f));
        } catch (Throwable ignored) { }
    }

    @Override
    public boolean m_6375_(double mx, double my, int button) { // mouseClicked
        if (linkStart != 0L) {
            if (!linkNew && decided == 0L && linkBack == 0L) {
                int b = chrButtonAt(mx, my);
                if (b == 0) { click(); decided = System.currentTimeMillis(); }
                else if (b == 1) { click(); linkBack = System.currentTimeMillis(); }
            }
            return true; // nothing else is clickable during the sequence
        }
        if (t() < T_MENU + 400f) { skipIntro(); return true; }
        int i = itemAt(mx, my);
        if (i >= 0) {
            click();
            activate(ITEMS[i]);
            return true;
        }
        return super.m_6375_(mx, my, button);
    }

    @Override
    public boolean m_7933_(int key, int scan, int mods) { // keyPressed
        if (linkStart != 0L) {
            boolean waiting = !linkNew && decided == 0L && linkBack == 0L && (System.currentTimeMillis() - linkStart) > 7200L;
            if (waiting && (key == 257 || key == 335)) { click(); decided = System.currentTimeMillis(); }
            else if (waiting && key == 256) linkBack = System.currentTimeMillis();
            return true;
        }
        if (t() < T_FLASH - 150f) { skipIntro(); return true; }
        return super.m_7933_(key, scan, mods);
    }

    private void activate(String id) {
        Minecraft mc = this.f_96541_;
        switch (id) {
            case "play": {
                bootShown = true;
                beginLink(!Joined.has(playerName())); // returning players confirm their character, new ones are registered
                break;
            }
            case "single": mc.m_91152_(new SelectWorldScreen(this)); break;
            case "mods": mc.m_91152_(new ModListScreen(this)); break;
            case "settings": mc.m_91152_(new OptionsScreen(this, mc.f_91066_)); break;
            case "quit": mc.m_91395_(); break;
            default: break;
        }
    }

    @Override
    public boolean m_6913_() { return false; } // shouldCloseOnEsc

    @Override
    public boolean m_7043_() { return false; } // isPauseScreen

    private static String readServer() {
        String def = "play.mcsv.me:11827";
        try {
            Path p = FMLPaths.CONFIGDIR.get().resolve("daohangmenu-server.txt");
            if (!Files.exists(p)) {
                Files.writeString(p, "# IP ที่ปุ่ม PLAY จะเชื่อมต่อ\n" + def + "\n", StandardCharsets.UTF_8);
                return def;
            }
            for (String line : Files.readAllLines(p, StandardCharsets.UTF_8)) {
                String l = line.trim();
                if (!l.isEmpty() && !l.startsWith("#")) return l;
            }
        } catch (Throwable ignored) { }
        return def;
    }
}
