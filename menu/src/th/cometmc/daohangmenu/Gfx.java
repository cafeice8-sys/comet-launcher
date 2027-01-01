package th.cometmc.daohangmenu;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.resources.ResourceLocation;

/** small drawing helpers (SRG names). art arrays: {designX, designY, designW, designH, texW, texH} */
final class Gfx {
    private Gfx() {}

    static ResourceLocation tex(String n) { return new ResourceLocation("daohangmenu", "textures/gui/" + n + ".png"); }

    static float clamp01(float v) { return v < 0f ? 0f : (v > 1f ? 1f : v); }
    static float ease(float v) { v = clamp01(v); return 1f - (1f - v) * (1f - v) * (1f - v); }
    static float easeIn(float v) { v = clamp01(v); return v * v * v; }
    static float smooth(float v) { v = clamp01(v); return v * v * (3f - 2f * v); }
    static float win(float t, float a, float b) { return clamp01((t - a) / (b - a)); }

    static void draw(GuiGraphics g, String n, int[] a, float x, float y, float w, float h, float alpha) {
        drawTint(g, n, a, x, y, w, h, 1f, 1f, 1f, alpha);
    }

    static void drawTint(GuiGraphics g, String n, int[] a, float x, float y, float w, float h, float r, float gr, float b, float alpha) {
        if (alpha <= 0.003f || w <= 0f || h <= 0f) return;
        PoseStack ps = g.m_280168_();
        ps.m_85836_();
        ps.m_252880_(x, y, 0f);
        ps.m_85841_(w / a[4], h / a[5], 1f);
        com.mojang.blaze3d.systems.RenderSystem.enableBlend(); // fill() leaves blending off; without this glows draw opaque
        com.mojang.blaze3d.systems.RenderSystem.defaultBlendFunc();
        g.m_280246_(r, gr, b, Math.min(1f, alpha));
        g.m_280411_(tex(n), 0, 0, a[4], a[5], 0f, 0f, a[4], a[5], a[4], a[5]);
        g.m_280246_(1f, 1f, 1f, 1f);
        ps.m_85849_();
    }

    /** draw centred at (cx,cy) with width w (height follows aspect), rotated rot degrees */
    static void center(GuiGraphics g, String n, int[] a, float cx, float cy, float w, float rot, float alpha) {
        if (alpha <= 0.003f || w <= 0f) return;
        float h = w * a[3] / (float) a[2];
        PoseStack ps = g.m_280168_();
        ps.m_85836_();
        ps.m_252880_(cx, cy, 0f);
        if (rot != 0f) ps.m_252781_(Axis.f_252403_.m_252977_(rot));
        draw(g, n, a, -w / 2f, -h / 2f, w, h, alpha);
        ps.m_85849_();
    }

    /** streak from centre outwards: texture's right end is the head */
    static void streak(GuiGraphics g, String n, int[] a, float cx, float cy, float angDeg, float dist, float len, float thick, float alpha) {
        if (alpha <= 0.003f) return;
        PoseStack ps = g.m_280168_();
        ps.m_85836_();
        ps.m_252880_(cx, cy, 0f);
        ps.m_252781_(Axis.f_252403_.m_252977_(angDeg));
        draw(g, n, a, dist - len, -thick / 2f, len, thick, alpha);
        ps.m_85849_();
    }

    /** draw only the left `frac` of a texture (typewriter reveal) */
    static void drawClipX(GuiGraphics g, String n, int[] a, float x, float y, float w, float h, float frac, float alpha) {
        frac = clamp01(frac);
        int tw = Math.round(a[4] * frac);
        if (alpha <= 0.003f || tw <= 0) return;
        PoseStack ps = g.m_280168_();
        ps.m_85836_();
        ps.m_252880_(x, y, 0f);
        ps.m_85841_(w / a[4], h / a[5], 1f);
        com.mojang.blaze3d.systems.RenderSystem.enableBlend();
        com.mojang.blaze3d.systems.RenderSystem.defaultBlendFunc();
        g.m_280246_(1f, 1f, 1f, Math.min(1f, alpha));
        g.m_280411_(tex(n), 0, 0, tw, a[5], 0f, 0f, tw, a[5], a[4], a[5]);
        g.m_280246_(1f, 1f, 1f, 1f);
        ps.m_85849_();
    }

    /** tinted shard flying out from the centre */
    static void shard(GuiGraphics g, float cx, float cy, float angDeg, float dist, float len, float thick, int rgb, float alpha) {
        if (alpha <= 0.003f) return;
        PoseStack ps = g.m_280168_();
        ps.m_85836_();
        ps.m_252880_(cx, cy, 0f);
        ps.m_252781_(Axis.f_252403_.m_252977_(angDeg));
        drawTint(g, "l_shard", Art.L_SHARD, dist - len, -thick / 2f, len, thick,
                ((rgb >> 16) & 255) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f, alpha);
        ps.m_85849_();
    }

    /** cover-fit a full-screen texture */
    static void cover(GuiGraphics g, String n, int[] a, int W, int H, float zoom, float alpha) {
        float s = Math.max(W / (float) a[2], H / (float) a[3]) * zoom;
        draw(g, n, a, W / 2f - a[2] * s / 2f, H / 2f - a[3] * s / 2f, a[2] * s, a[3] * s, alpha);
    }

    static void fill(GuiGraphics g, float x1, float y1, float x2, float y2, int rgb, float alpha) {
        if (alpha <= 0.003f) return;
        int a = Math.round(clamp01(alpha) * 255f);
        g.m_280509_((int) Math.floor(x1), (int) Math.floor(y1), (int) Math.ceil(x2), (int) Math.ceil(y2), (a << 24) | (rgb & 0xFFFFFF));
    }
}
