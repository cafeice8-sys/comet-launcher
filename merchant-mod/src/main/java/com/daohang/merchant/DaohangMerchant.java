package com.daohang.merchant;

import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraftforge.common.ForgeSpawnEggItem;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.event.entity.EntityAttributeCreationEvent;
import net.minecraftforge.event.entity.player.PlayerEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

@Mod(DaohangMerchant.MODID)
public class DaohangMerchant {
    public static final String MODID = "daohangmerchant";

    public static final DeferredRegister<EntityType<?>> ENTITIES = DeferredRegister.create(ForgeRegistries.ENTITY_TYPES, MODID);
    public static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, MODID);

    public static final RegistryObject<EntityType<MerchantEntity>> MERCHANT = ENTITIES.register("merchant",
            () -> EntityType.Builder.<MerchantEntity>of(MerchantEntity::new, MobCategory.MISC)
                    .sized(0.6F, 1.8F)
                    .fireImmune()
                    .clientTrackingRange(10)
                    .build("merchant"));

    public static final RegistryObject<Item> MERCHANT_EGG = ITEMS.register("merchant_spawn_egg",
            () -> new ForgeSpawnEggItem(MERCHANT, 0x0A1A2E, 0x1EC8FF, new Item.Properties()));

    public DaohangMerchant() {
        IEventBus bus = FMLJavaModLoadingContext.get().getModEventBus();
        ENTITIES.register(bus);
        ITEMS.register(bus);
        bus.addListener(this::attributes);
        bus.addListener(this::tabs);
        Net.register();
        MinecraftForge.EVENT_BUS.addListener(this::logout);
    }

    private void attributes(EntityAttributeCreationEvent e) {
        e.put(MERCHANT.get(), MerchantEntity.createAttributes().build());
    }

    private void tabs(BuildCreativeModeTabContentsEvent e) {
        if (e.getTabKey() == CreativeModeTabs.SPAWN_EGGS) e.accept(MERCHANT_EGG);
    }

    private void logout(PlayerEvent.PlayerLoggedOutEvent e) {
        ServerSkins.forget(e.getEntity().getUUID());
    }
}
