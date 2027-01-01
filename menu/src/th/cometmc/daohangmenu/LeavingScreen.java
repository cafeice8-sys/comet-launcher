package th.cometmc.daohangmenu;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Shown the moment "Disconnect" is pressed: black + Daohang emblem + "LEAVING COMET MC".
 * The real disconnect runs only after this has been drawn a couple of times, so the game never looks frozen
 * on a greyed-out pause menu, and it ends on the DAOHANG title screen instead of the server list.
 */
final class LeavingScreen extends Screen {
    private final boolean doDisconnect;
    private final long start = System.currentTimeMillis();
    private int frames;
    private boolean done, asked;

    LeavingScreen(boolean doDisconnect) {
        super(Component.m_237113_("Leaving"));
        this.doDisconnect = doDisconnect;
    }

    @Override
    public void m_86600_() { // tick
        if (!doDisconnect || done || frames < 2) return;
        if (!asked) { asked = true; Veil.open(1); return; }
        Veil.sync(false);
        if (!Veil.showing() && System.currentTimeMillis() - start < 700L) return; // give the smooth cover a moment to come up
        done = true;
        Warp.cancel(false);
        Minecraft mc = Minecraft.m_91087_();
        try {
            if (mc.f_91073_ != null) mc.f_91073_.m_7462_();
            mc.m_91320_(new LeavingScreen(false));
        } catch (Throwable ignored) { }
        mc.m_91152_(new DaohangTitleScreen());
    }

    @Override
    public void m_88315_(GuiGraphics g, int mouseX, int mouseY, float pt) { // render
        frames++;
        int W = this.f_96543_, H = this.f_96544_;
        float t = System.currentTimeMillis() - start;
        float s = Math.min(W / 1920f, H / 1080f);
        Gfx.fill(g, 0, 0, W, H, 0x000000, 1f);
        float em = Math.max(40f, 150f * s);
        Gfx.center(g, "c_emblem", Art.C_EMBLEM, W / 2f, H / 2f - em * 0.35f, em, t * 0.12f, 0.9f);
        float k = s * 1.25f;
        Gfx.center(g, "t_leave", Art.T_LEAVE, W / 2f, H / 2f + em * 0.55f, Art.T_LEAVE[2] * k * 0.8f, 0f, 0.72f + 0.28f * (float) Math.sin(t / 420.0));
    }

    @Override
    public boolean m_6913_() { return false; } // shouldCloseOnEsc

    @Override
    public boolean m_7043_() { return false; } // isPauseScreen
}
