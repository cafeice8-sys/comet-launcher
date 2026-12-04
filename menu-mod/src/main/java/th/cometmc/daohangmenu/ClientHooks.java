package th.cometmc.daohangmenu;

import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraftforge.client.event.ScreenEvent;

public final class ClientHooks {
    private ClientHooks() {}

    /** แทนหน้า Title Screen ของเกมด้วยหน้า DAOHANG */
    public static void onScreenOpening(ScreenEvent.Opening event) {
        if (event.getNewScreen() instanceof TitleScreen) {
            event.setNewScreen(new DaohangTitleScreen());
        }
    }
}
