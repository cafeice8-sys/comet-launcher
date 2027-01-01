package th.cometmc.daohangmenu;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.DisconnectedScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.PauseScreen;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.client.gui.screens.multiplayer.JoinMultiplayerScreen;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.events.GuiEventListener;
import net.minecraft.network.chat.Component;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RenderGuiEvent;
import net.minecraftforge.client.event.ScreenEvent;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.loading.FMLEnvironment;

@Mod("daohangmenu")
public class DaohangMenu {
    public DaohangMenu() {
        if (FMLEnvironment.dist == Dist.CLIENT) {
            MinecraftForge.EVENT_BUS.addListener(DaohangMenu::onOpen);
            MinecraftForge.EVENT_BUS.addListener(DaohangMenu::onScreenRender);
            MinecraftForge.EVENT_BUS.addListener(DaohangMenu::onHud);
            MinecraftForge.EVENT_BUS.addListener(DaohangMenu::onTick);
            MinecraftForge.EVENT_BUS.addListener(DaohangMenu::onInit);
            MinecraftForge.EVENT_BUS.addListener(Fx::onFov);
            MinecraftForge.EVENT_BUS.addListener(Fx::onAngles);
            MinecraftForge.EVENT_BUS.addListener(Fx::onRenderPlayer);
        }
    }

    private static void onOpen(ScreenEvent.Opening e) {
        Screen s = e.getNewScreen();
        // the cover window can take the focus for a moment and the game answers with its pause menu, which nobody can see behind the tunnel
        if (s instanceof PauseScreen && Warp.phase == Warp.Phase.TUNNEL) { e.setCanceled(true); return; }
        if (s instanceof TitleScreen) { Warp.cancel(false); e.setNewScreen(new DaohangTitleScreen()); }
        else if (s instanceof JoinMultiplayerScreen) e.setNewScreen(new DaohangTitleScreen()); // no server list: back to the DAOHANG menu
        else if (s instanceof DisconnectedScreen || s instanceof DaohangTitleScreen) Warp.cancel(false);
    }

    /** swap the pause menu's Disconnect button for one that shows LeavingScreen first */
    private static void onInit(ScreenEvent.Init.Post e) {
        if (!(e.getScreen() instanceof PauseScreen)) return;
        Minecraft mc = Minecraft.m_91087_();
        if (mc.m_91090_()) return; // singleplayer keeps vanilla saving behaviour
        String label = Component.m_237115_("menu.disconnect").getString();
        for (GuiEventListener l : new java.util.ArrayList<>(e.getListenersList())) {
            if (!(l instanceof AbstractWidget w) || !label.equals(w.m_6035_().getString())) continue;
            Button b = Button.m_253074_(w.m_6035_(), btn -> { btn.f_93623_ = false; mc.m_91152_(new LeavingScreen(true)); })
                    .m_252987_(w.m_252754_(), w.m_252907_(), w.m_5711_(), w.m_93694_()).m_253136_();
            e.removeListener(l);
            e.addListener(b);
            break;
        }
    }

    private static void onScreenRender(ScreenEvent.Render.Post e) {
        if (Warp.phase == Warp.Phase.NONE) return;
        Screen s = e.getScreen();
        if (s instanceof DaohangTitleScreen || s instanceof DisconnectedScreen) return;
        Warp.render(e.getGuiGraphics(), s.f_96543_, s.f_96544_);
    }

    private static void onHud(RenderGuiEvent.Post e) {
        if (Warp.phase == Warp.Phase.NONE) return;
        Minecraft mc = Minecraft.m_91087_();
        if (mc.f_91080_ != null) return; // drawn by the screen hook instead
        Warp.render(e.getGuiGraphics(), mc.m_91268_().m_85445_(), mc.m_91268_().m_85446_());
    }

    private static void onTick(TickEvent.ClientTickEvent e) {
        if (e.phase != TickEvent.Phase.END) return;
        Warp.tick();
        if (Warp.phase == Warp.Phase.NONE && !(Minecraft.m_91087_().f_91080_ instanceof LeavingScreen)) Veil.close();
    }
}
