package com.daohang.merchant.client;

import com.daohang.merchant.Net;
import net.minecraft.client.Minecraft;

public final class ClientHandlers {
    private ClientHandlers() {}

    public static void openShop(Net.OpenShop m) {
        Minecraft.getInstance().setScreen(new MerchantShopScreen(m));
    }

    public static void shopState(Net.ShopState m) {
        if (Minecraft.getInstance().screen instanceof MerchantShopScreen s && s.entityId == m.id()) s.update(m);
    }

    public static void openEditor(Net.OpenEditor m) {
        Minecraft.getInstance().setScreen(new MerchantEditScreen(m));
    }

    public static void editorEntries(Net.EditorEntries m) {
        if (Minecraft.getInstance().screen instanceof MerchantEditScreen s && s.entityId == m.id()) s.updateEntries(m.entries(), m.select());
    }
}
