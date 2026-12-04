package th.cometmc.daohangmenu;

import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.components.events.GuiEventListener;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.contents.TranslatableContents;
import net.minecraftforge.client.event.ScreenEvent;

import java.util.ArrayList;
import java.util.List;

public final class ClientHooks {
    private ClientHooks() {}

    /** แทนหน้า Title Screen ของเกมด้วยหน้า DAOHANG */
    public static void onScreenOpening(ScreenEvent.Opening event) {
        if (event.getNewScreen() instanceof TitleScreen) {
            event.setNewScreen(new DaohangTitleScreen());
        }
    }

    /** ซ่อนปุ่ม "Open mods folder" ทุกหน้า (หน้ารายชื่อมอด, หน้าแจ้งมอดมีปัญหา ฯลฯ) */
    public static void onScreenInit(ScreenEvent.Init.Post event) {
        List<GuiEventListener> remove = new ArrayList<>();
        for (GuiEventListener l : event.getListenersList()) {
            if (l instanceof AbstractWidget w && isOpenModsFolder(w.getMessage())) {
                w.visible = false;
                w.active = false;
                remove.add(l);
            }
        }
        remove.forEach(event::removeListener);
    }

    private static boolean isOpenModsFolder(Component message) {
        if (message == null) return false;
        if (message.getContents() instanceof TranslatableContents t && t.getKey().contains("open.mods.folder")) return true;
        return message.getString().toLowerCase().contains("mods folder");
    }
}
