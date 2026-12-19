package com.daohang.merchant;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.world.item.ItemStack;

import java.util.ArrayList;
import java.util.List;

/** One thing a merchant sells: the stack handed over per purchase, its UCR price and stock (-1 = unlimited). */
public class ShopEntry {
    public static final int MAX_ENTRIES = 120;
    public static final long MAX_PRICE = 1_000_000_000L;

    public ItemStack stack;
    public long price;
    public int stock;

    public ShopEntry(ItemStack stack, long price, int stock) {
        this.stack = stack;
        this.price = price;
        this.stock = stock;
    }

    public CompoundTag save() {
        CompoundTag t = new CompoundTag();
        t.put("Item", stack.save(new CompoundTag()));
        t.putLong("Price", price);
        t.putInt("Stock", stock);
        return t;
    }

    public static ShopEntry load(CompoundTag t) {
        return new ShopEntry(ItemStack.of(t.getCompound("Item")), t.getLong("Price"), t.contains("Stock") ? t.getInt("Stock") : -1);
    }

    public void write(FriendlyByteBuf buf) {
        buf.writeItem(stack);
        buf.writeLong(price);
        buf.writeInt(stock);
    }

    public static ShopEntry read(FriendlyByteBuf buf) {
        return new ShopEntry(buf.readItem(), buf.readLong(), buf.readInt());
    }

    public static void writeList(FriendlyByteBuf buf, List<ShopEntry> list) {
        int n = Math.min(list.size(), MAX_ENTRIES);
        buf.writeVarInt(n);
        for (int i = 0; i < n; i++) list.get(i).write(buf);
    }

    public static List<ShopEntry> readList(FriendlyByteBuf buf) {
        int n = Math.min(buf.readVarInt(), MAX_ENTRIES);
        List<ShopEntry> out = new ArrayList<>(n);
        for (int i = 0; i < n; i++) out.add(read(buf));
        return out;
    }

    public boolean soldOut() {
        return stock == 0;
    }
}
