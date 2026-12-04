package th.cometmc.scooter.client;

import net.minecraft.ChatFormatting;
import net.minecraft.client.Minecraft;
import net.minecraft.network.chat.Component;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.EntityJoinLevelEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import th.cometmc.scooter.CometScooter;
import th.cometmc.scooter.ScooterEntity;

@Mod.EventBusSubscriber(modid = CometScooter.MODID, value = Dist.CLIENT)
public final class ClientEvents {
    private ClientEvents() {
    }

    @SubscribeEvent
    public static void onJoin(EntityJoinLevelEvent event) {
        if (event.getLevel().isClientSide() && event.getEntity() instanceof ScooterEntity scooter) {
            Minecraft.getInstance().getSoundManager().play(new ScooterSound(scooter));
        }
    }

    /** Speedometer on the action bar while riding; shows the controls when standing still. */
    @SubscribeEvent
    public static void onClientTick(TickEvent.ClientTickEvent event) {
        if (event.phase != TickEvent.Phase.END) {
            return;
        }
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null || mc.isPaused() || !(mc.player.getVehicle() instanceof ScooterEntity scooter)) {
            return;
        }
        if (mc.player.tickCount % 2 != 0) {
            return;
        }
        int kmh = scooter.speedKmh();
        Component msg = Component.translatable("hud.cometscooter.speed", kmh).withStyle(ChatFormatting.AQUA);
        if (kmh == 0) {
            msg = msg.copy().append(Component.literal("   ").append(
                    Component.translatable("hud.cometscooter.help").withStyle(ChatFormatting.GRAY)));
        }
        mc.gui.setOverlayMessage(msg, false);
    }
}
