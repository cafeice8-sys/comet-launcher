package th.daohang.sky;

import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.*;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.client.event.ScreenEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;

/** หน้าปรับท้องฟ้า: แผงวาดไว้สองชุด (ปิด/เปิด) แล้วหยิบเฉพาะช่องที่เลือกมาวางทับ */
public final class Menu extends Screen {
    private static final ResourceLocation OFF = new ResourceLocation("daohangsky", "textures/gui/panel0.png"), ON = new ResourceLocation("daohangsky", "textures/gui/panel1.png"), BTN = new ResourceLocation("daohangsky", "textures/gui/button.png");
    private static final int W = 1200, H = 566, DAY = 0, AURORA = 1, STYLE = 2, QUALITY = 9, GLOW = 13, OK = 16;
    private static final int[][] R = {{560, 32, 294, 72}, {874, 32, 294, 72}, {32, 136, 158, 176}, {195, 136, 158, 176}, {358, 136, 158, 176}, {521, 136, 158, 176}, {684, 136, 158, 176}, {847, 136, 158, 176}, {1010, 136, 158, 176}, {32, 392, 142, 60}, {182, 392, 142, 60}, {332, 392, 142, 60}, {482, 392, 142, 60}, {696, 392, 148, 60}, {846, 392, 148, 60}, {996, 392, 148, 60}, {984, 486, 184, 56}};
    private final Screen back; private float k, x0, y0;
    Menu(Screen back) { super(Component.m_237113_("Daohang Sky")); this.back = back; }

    private static float gui() { return (float) Minecraft.m_91087_().m_91268_().m_85449_(); }
    private void place() { float g = gui(), w = f_96543_ * g, h = f_96544_ * g, s = Math.min(1.25f, Math.min(w * .94f / W, h * .80f / H)); k = s / g; x0 = (f_96543_ - W * k) / 2; y0 = f_96544_ - H * k - h * .03f / g; }
    private static boolean on(int i) { return i == DAY ? Opts.day : i == AURORA ? Opts.aurora : i < QUALITY ? Opts.style == i - STYLE : i < GLOW ? Opts.quality == i - QUALITY : i < OK && Opts.glow == i - GLOW; }
    private int hit(double mx, double my) { double x = (mx - x0) / k, y = (my - y0) / k; for (int i = 0; i < R.length; i++) if (x >= R[i][0] && y >= R[i][1] && x < R[i][0] + R[i][2] && y < R[i][1] + R[i][3]) return i; return -1; }

    @Override public void m_88315_(GuiGraphics g, int mx, int my, float pt) {
        place(); int over = hit(mx, my); var p = g.m_280168_(); p.m_85836_(); p.m_252880_(x0, y0, 0); p.m_85841_(k, k, 1); RenderSystem.enableBlend(); RenderSystem.defaultBlendFunc();
        g.m_280163_(OFF, 0, 0, 0, 0, W, H, W, H);
        for (int i = 0; i < R.length; i++) { int[] r = R[i]; if (on(i)) g.m_280163_(ON, r[0], r[1], r[0], r[1], r[2], r[3], W, H); if (i == over) g.m_280509_(r[0], r[1], r[0] + r[2], r[1] + r[3], i == OK ? 0x22000000 : 0x1CFFFFFF); }
        p.m_85849_();
    }
    @Override public boolean m_6375_(double mx, double my, int b) {
        int i = hit(mx, my); if (b != 0 || i < 0) return false;
        Minecraft.m_91087_().m_91106_().m_120367_(net.minecraft.client.resources.sounds.SimpleSoundInstance.m_263171_(net.minecraft.sounds.SoundEvents.f_12490_, 1f));
        if (i == OK) { m_7379_(); return true; }
        if (i == DAY) Opts.day = !Opts.day; else if (i == AURORA) Opts.aurora = !Opts.aurora; else if (i < QUALITY) Opts.style = i - STYLE; else if (i < GLOW) Opts.quality = i - QUALITY; else Opts.glow = i - GLOW;
        Sky.changed(); return true;
    }
    @Override public boolean m_7043_() { return false; }
    @Override public void m_7379_() { Minecraft.m_91087_().m_91152_(back); }

    /** ปุ่มเล็กมุมซ้ายล่างในหน้า Esc */
    static final class Button {
        private static final int BW = 210, BH = 56;
        private static float[] box(Screen s) { float g = gui(), z = Math.max(.6f, Math.min(1, s.f_96544_ * g / 900f)) / g; return new float[]{14 * z, s.f_96544_ - (BH + 14) * z, BW * z, BH * z, z}; }
        private static boolean in(float[] b, double x, double y) { return x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3]; }
        @SubscribeEvent public void draw(ScreenEvent.Render.Post e) {
            if (!(e.getScreen() instanceof PauseScreen)) return; float[] b = box(e.getScreen()); var g = e.getGuiGraphics(); var p = g.m_280168_(); p.m_85836_(); p.m_252880_(b[0], b[1], 0); p.m_85841_(b[4], b[4], 1); RenderSystem.enableBlend(); RenderSystem.defaultBlendFunc();
            g.m_280163_(BTN, 0, 0, 0, 0, BW, BH, BW, BH); if (in(b, e.getMouseX(), e.getMouseY())) g.m_280509_(0, 0, BW, BH, 0x30FFFFFF); p.m_85849_();
        }
        @SubscribeEvent public void click(ScreenEvent.MouseButtonPressed.Pre e) { if (e.getButton() == 0 && e.getScreen() instanceof PauseScreen && in(box(e.getScreen()), e.getMouseX(), e.getMouseY())) { Minecraft.m_91087_().m_91152_(new Menu(e.getScreen())); e.setCanceled(true); } }
    }
}
