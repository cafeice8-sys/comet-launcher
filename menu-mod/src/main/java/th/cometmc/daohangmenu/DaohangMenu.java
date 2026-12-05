package th.cometmc.daohangmenu;

import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.loading.FMLEnvironment;

@Mod(DaohangMenu.MODID)
public class DaohangMenu {
    public static final String MODID = "daohangmenu";

    public DaohangMenu() {
        // ทำงานเฉพาะฝั่งผู้เล่น (client)
        if (FMLEnvironment.dist == Dist.CLIENT) {
            MinecraftForge.EVENT_BUS.addListener(ClientHooks::onScreenOpening);
            MinecraftForge.EVENT_BUS.addListener(ClientHooks::onScreenInit);
            MinecraftForge.EVENT_BUS.addListener(WindowFit::onClientTick);
        }
    }
}
