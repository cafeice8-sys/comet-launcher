package com.daohang.merchant;

import com.hyperphone.ModItems;
import com.hyperphone.WalletData;
import com.hyperphone.YenItem;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Server-side buying, paid in UCR through Daohang Orbit (Vault balance or coins carried). */
public final class Shop {
    public static final int PAY_VAULT = 0;
    public static final int PAY_COINS = 1;

    private Shop() {}

    public static String fmt(long v) {
        return String.format(Locale.US, "%,d", v);
    }

    public static long vault(ServerPlayer p) {
        return WalletData.get(p.getServer()).balanceOf(p.getUUID());
    }

    public static long coins(ServerPlayer p) {
        long sum = 0;
        Inventory inv = p.getInventory();
        for (int i = 0; i < inv.getContainerSize(); i++) {
            ItemStack s = inv.getItem(i);
            if (s.getItem() instanceof YenItem y) sum += (long) y.value * s.getCount();
        }
        return sum;
    }

    public static void buy(ServerPlayer p, MerchantEntity npc, int index, int qty, int mode, long expectPrice) {
        if (p.distanceToSqr(npc) > 100) {
            Net.sendState(p, npc, Component.translatable("daohangmerchant.msg.too_far").withStyle(ChatFormatting.RED), false);
            return;
        }
        if (index < 0 || index >= npc.shop.size()) {
            Net.sendState(p, npc, Component.translatable("daohangmerchant.msg.changed").withStyle(ChatFormatting.RED), false);
            return;
        }
        ShopEntry e = npc.shop.get(index);
        if (e.price != expectPrice) {
            Net.sendState(p, npc, Component.translatable("daohangmerchant.msg.changed").withStyle(ChatFormatting.RED), false);
            return;
        }
        if (e.soldOut()) {
            Net.sendState(p, npc, Component.translatable("daohangmerchant.msg.soldout").withStyle(ChatFormatting.RED), false);
            return;
        }
        qty = Math.max(1, Math.min(qty, 64));
        if (e.stock > 0) qty = Math.min(qty, e.stock);
        long total = e.price * qty;

        if (total > 0) {
            if (mode == PAY_COINS) {
                long have = coins(p);
                if (have < total) {
                    fail(p, npc, Component.translatable("daohangmerchant.msg.no_coins", fmt(total), fmt(have)));
                    return;
                }
                payCoins(p, total);
            } else {
                WalletData w = WalletData.get(p.getServer());
                long have = w.balanceOf(p.getUUID());
                if (have < total) {
                    fail(p, npc, Component.translatable("daohangmerchant.msg.no_vault", fmt(total), fmt(have)));
                    return;
                }
                if (!w.spend(p.getServer(), p.getUUID(), total, "Merchant: " + npc.nameString())) {
                    fail(p, npc, Component.translatable("daohangmerchant.msg.pay_failed"));
                    return;
                }
            }
        }

        if (e.stock > 0) e.stock -= qty;
        give(p, e.stack, e.stack.getCount() * qty);
        p.playNotifySound(SoundEvents.EXPERIENCE_ORB_PICKUP, SoundSource.PLAYERS, 0.6F, 1.25F);
        Net.sendState(p, npc, Component.translatable("daohangmerchant.msg.bought",
                e.stack.getHoverName(), e.stack.getCount() * qty, fmt(total)).withStyle(ChatFormatting.GREEN), true);
    }

    private static void fail(ServerPlayer p, MerchantEntity npc, Component msg) {
        p.playNotifySound(SoundEvents.VILLAGER_NO, SoundSource.PLAYERS, 0.5F, 1.0F);
        Net.sendState(p, npc, msg.copy().withStyle(ChatFormatting.RED), false);
    }

    /** Takes coins (smallest first) until the total is covered, then hands back change. */
    private static void payCoins(ServerPlayer p, long total) {
        Inventory inv = p.getInventory();
        List<Integer> slots = new ArrayList<>();
        for (int i = 0; i < inv.getContainerSize(); i++) {
            if (inv.getItem(i).getItem() instanceof YenItem) slots.add(i);
        }
        slots.sort((a, b) -> Integer.compare(((YenItem) inv.getItem(a).getItem()).value, ((YenItem) inv.getItem(b).getItem()).value));
        long paid = 0;
        for (int slot : slots) {
            ItemStack s = inv.getItem(slot);
            int value = ((YenItem) s.getItem()).value;
            while (paid < total && !s.isEmpty()) {
                s.shrink(1);
                paid += value;
            }
            if (paid >= total) break;
        }
        inv.setChanged();
        long change = paid - total;
        if (change > 0) giveChange(p, change);
    }

    private static void giveChange(ServerPlayer p, long amount) {
        int[] counts = YenItem.breakdown(amount);
        for (int i = counts.length - 1; i >= 0; i--) {
            int n = counts[i];
            if (n <= 0) continue;
            Item coin = ModItems.yenItem(i);
            while (n > 0) {
                int take = Math.min(n, coin.getMaxStackSize());
                give(p, new ItemStack(coin, take), take);
                n -= take;
            }
        }
    }

    private static void give(ServerPlayer p, ItemStack template, int count) {
        int max = Math.max(1, template.getMaxStackSize());
        while (count > 0) {
            int n = Math.min(count, max);
            ItemStack s = template.copy();
            s.setCount(n);
            if (!p.getInventory().add(s) && !s.isEmpty()) p.drop(s, false);
            count -= n;
        }
    }
}
