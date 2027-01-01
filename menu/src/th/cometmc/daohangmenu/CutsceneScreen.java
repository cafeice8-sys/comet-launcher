package th.cometmc.daohangmenu;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/** invisible screen that swallows all input while the first-join cutscene plays */
public class CutsceneScreen extends Screen {
    public CutsceneScreen() { super(Component.m_237113_("")); }

    @Override public void m_88315_(GuiGraphics g, int mx, int my, float pt) { } // render: overlay is drawn by Warp
    @Override public boolean m_7043_() { return false; }   // isPauseScreen
    @Override public boolean m_6913_() { return false; }   // shouldCloseOnEsc
    @Override public boolean m_7933_(int k, int s, int m) { return true; } // keyPressed
    @Override public boolean m_6375_(double x, double y, int b) { return true; } // mouseClicked
}
