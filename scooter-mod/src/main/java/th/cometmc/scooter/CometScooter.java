package th.cometmc.scooter;

import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

@Mod(CometScooter.MODID)
public class CometScooter {
    public static final String MODID = "cometscooter";

    public static final DeferredRegister<EntityType<?>> ENTITIES =
            DeferredRegister.create(ForgeRegistries.ENTITY_TYPES, MODID);
    public static final DeferredRegister<Item> ITEMS =
            DeferredRegister.create(ForgeRegistries.ITEMS, MODID);

    public static final RegistryObject<EntityType<ScooterEntity>> SCOOTER = ENTITIES.register("scooter",
            () -> EntityType.Builder.<ScooterEntity>of(ScooterEntity::new, MobCategory.MISC)
                    .sized(0.9F, 0.6F)
                    .clientTrackingRange(10)
                    .build("scooter"));

    public static final RegistryObject<Item> SCOOTER_ITEM = ITEMS.register("scooter",
            () -> new ScooterItem(new Item.Properties().stacksTo(1)));

    public CometScooter() {
        IEventBus bus = FMLJavaModLoadingContext.get().getModEventBus();
        ENTITIES.register(bus);
        ITEMS.register(bus);
        bus.addListener(this::addToTabs);
    }

    private void addToTabs(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.TOOLS_AND_UTILITIES) {
            event.accept(SCOOTER_ITEM);
        }
    }
}
