package com.daohang.merchant;

import net.minecraft.ChatFormatting;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkEvent;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.PacketDistributor;
import net.minecraftforge.network.simple.SimpleChannel;

import java.util.List;
import java.util.function.Supplier;

public final class Net {
    private static final String VERSION = "1";
    public static final SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(
            new ResourceLocation(DaohangMerchant.MODID, "main"), () -> VERSION, VERSION::equals, VERSION::equals);

    private Net() {}

    public static void register() {
        int id = 0;
        CHANNEL.messageBuilder(OpenShop.class, id++, NetworkDirection.PLAY_TO_CLIENT)
                .encoder(OpenShop::encode).decoder(OpenShop::decode).consumerMainThread(OpenShop::handle).add();
        CHANNEL.messageBuilder(ShopState.class, id++, NetworkDirection.PLAY_TO_CLIENT)
                .encoder(ShopState::encode).decoder(ShopState::decode).consumerMainThread(ShopState::handle).add();
        CHANNEL.messageBuilder(Buy.class, id++, NetworkDirection.PLAY_TO_SERVER)
                .encoder(Buy::encode).decoder(Buy::decode).consumerMainThread(Buy::handle).add();
        CHANNEL.messageBuilder(OpenEditor.class, id++, NetworkDirection.PLAY_TO_CLIENT)
                .encoder(OpenEditor::encode).decoder(OpenEditor::decode).consumerMainThread(OpenEditor::handle).add();
        CHANNEL.messageBuilder(EditorEntries.class, id++, NetworkDirection.PLAY_TO_CLIENT)
                .encoder(EditorEntries::encode).decoder(EditorEntries::decode).consumerMainThread(EditorEntries::handle).add();
        CHANNEL.messageBuilder(EditEntry.class, id++, NetworkDirection.PLAY_TO_SERVER)
                .encoder(EditEntry::encode).decoder(EditEntry::decode).consumerMainThread(EditEntry::handle).add();
        CHANNEL.messageBuilder(SaveLook.class, id++, NetworkDirection.PLAY_TO_SERVER)
                .encoder(SaveLook::encode).decoder(SaveLook::decode).consumerMainThread(SaveLook::handle).add();
        CHANNEL.messageBuilder(RemoveNpc.class, id++, NetworkDirection.PLAY_TO_SERVER)
                .encoder(RemoveNpc::encode).decoder(RemoveNpc::decode).consumerMainThread(RemoveNpc::handle).add();
        CHANNEL.messageBuilder(UploadStart.class, id++, NetworkDirection.PLAY_TO_SERVER)
                .encoder(UploadStart::encode).decoder(UploadStart::decode).consumerMainThread(UploadStart::handle).add();
        CHANNEL.messageBuilder(UploadChunk.class, id++, NetworkDirection.PLAY_TO_SERVER)
                .encoder(UploadChunk::encode).decoder(UploadChunk::decode).consumerMainThread(UploadChunk::handle).add();
        CHANNEL.messageBuilder(RequestSkin.class, id++, NetworkDirection.PLAY_TO_SERVER)
                .encoder(RequestSkin::encode).decoder(RequestSkin::decode).consumerMainThread(RequestSkin::handle).add();
        CHANNEL.messageBuilder(SkinChunk.class, id++, NetworkDirection.PLAY_TO_CLIENT)
                .encoder(SkinChunk::encode).decoder(SkinChunk::decode).consumerMainThread(SkinChunk::handle).add();
    }

    public static void toPlayer(ServerPlayer p, Object msg) {
        CHANNEL.send(PacketDistributor.PLAYER.with(() -> p), msg);
    }

    public static void toServer(Object msg) {
        CHANNEL.sendToServer(msg);
    }

    // ---------------------------------------------------------------- server helpers

    public static void openShop(ServerPlayer p, MerchantEntity m) {
        toPlayer(p, new OpenShop(m.getId(), m.getDisplayName(), m.shop, Shop.vault(p), Shop.coins(p), p.hasPermissions(2)));
    }

    public static void sendState(ServerPlayer p, MerchantEntity m, Component msg, boolean ok) {
        toPlayer(p, new ShopState(m.getId(), m.shop, Shop.vault(p), Shop.coins(p), msg, ok));
    }

    public static void openEditor(ServerPlayer p, MerchantEntity m) {
        toPlayer(p, new OpenEditor(m.getId(), m.nameString(), m.getSkin(), m.isSlim(), m.shop));
    }

    private static MerchantEntity find(ServerPlayer p, int id, boolean admin) {
        if (p == null) return null;
        if (admin && !p.hasPermissions(2)) return null;
        Entity e = p.level().getEntity(id);
        if (!(e instanceof MerchantEntity m)) return null;
        if (p.distanceToSqr(m) > (admin ? 400 : 100)) return null;
        return m;
    }

    // ---------------------------------------------------------------- packets

    public record OpenShop(int id, Component name, List<ShopEntry> entries, long vault, long coins, boolean admin) {
        void encode(FriendlyByteBuf b) {
            b.writeVarInt(id); b.writeComponent(name); ShopEntry.writeList(b, entries);
            b.writeLong(vault); b.writeLong(coins); b.writeBoolean(admin);
        }
        static OpenShop decode(FriendlyByteBuf b) {
            return new OpenShop(b.readVarInt(), b.readComponent(), ShopEntry.readList(b), b.readLong(), b.readLong(), b.readBoolean());
        }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> com.daohang.merchant.client.ClientHandlers.openShop(this));
        }
    }

    public record ShopState(int id, List<ShopEntry> entries, long vault, long coins, Component msg, boolean ok) {
        void encode(FriendlyByteBuf b) {
            b.writeVarInt(id); ShopEntry.writeList(b, entries); b.writeLong(vault); b.writeLong(coins);
            b.writeComponent(msg); b.writeBoolean(ok);
        }
        static ShopState decode(FriendlyByteBuf b) {
            return new ShopState(b.readVarInt(), ShopEntry.readList(b), b.readLong(), b.readLong(), b.readComponent(), b.readBoolean());
        }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> com.daohang.merchant.client.ClientHandlers.shopState(this));
        }
    }

    public record Buy(int id, int index, int qty, int mode, long price) {
        void encode(FriendlyByteBuf b) {
            b.writeVarInt(id); b.writeVarInt(index); b.writeVarInt(qty); b.writeVarInt(mode); b.writeLong(price);
        }
        static Buy decode(FriendlyByteBuf b) {
            return new Buy(b.readVarInt(), b.readVarInt(), b.readVarInt(), b.readVarInt(), b.readLong());
        }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            ServerPlayer p = ctx.get().getSender();
            MerchantEntity m = find(p, id, false);
            if (m != null) Shop.buy(p, m, index, qty, mode, price);
            else if (p != null) p.displayClientMessage(Component.translatable("daohangmerchant.msg.too_far").withStyle(ChatFormatting.RED), true);
        }
    }

    public record OpenEditor(int id, String name, String skin, boolean slim, List<ShopEntry> entries) {
        void encode(FriendlyByteBuf b) {
            b.writeVarInt(id); b.writeUtf(name, 64); b.writeUtf(skin, 64); b.writeBoolean(slim); ShopEntry.writeList(b, entries);
        }
        static OpenEditor decode(FriendlyByteBuf b) {
            return new OpenEditor(b.readVarInt(), b.readUtf(64), b.readUtf(64), b.readBoolean(), ShopEntry.readList(b));
        }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> com.daohang.merchant.client.ClientHandlers.openEditor(this));
        }
    }

    public record EditorEntries(int id, List<ShopEntry> entries, int select) {
        void encode(FriendlyByteBuf b) {
            b.writeVarInt(id); ShopEntry.writeList(b, entries); b.writeVarInt(select + 1);
        }
        static EditorEntries decode(FriendlyByteBuf b) {
            return new EditorEntries(b.readVarInt(), ShopEntry.readList(b), b.readVarInt() - 1);
        }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> com.daohang.merchant.client.ClientHandlers.editorEntries(this));
        }
    }

    public static final int OP_ADD = 0, OP_UPDATE = 1, OP_REMOVE = 2, OP_MOVE = 3;

    public record EditEntry(int id, int op, int index, ItemStack stack, long price, int stock, int count) {
        void encode(FriendlyByteBuf b) {
            b.writeVarInt(id); b.writeVarInt(op); b.writeVarInt(index + 1); b.writeItem(stack);
            b.writeLong(price); b.writeInt(stock); b.writeVarInt(count);
        }
        static EditEntry decode(FriendlyByteBuf b) {
            return new EditEntry(b.readVarInt(), b.readVarInt(), b.readVarInt() - 1, b.readItem(), b.readLong(), b.readInt(), b.readVarInt());
        }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            ServerPlayer p = ctx.get().getSender();
            MerchantEntity m = find(p, id, true);
            if (m == null) return;
            List<ShopEntry> shop = m.shop;
            long pr = Math.max(0, Math.min(price, ShopEntry.MAX_PRICE));
            int st = Math.max(-1, Math.min(stock, 1_000_000));
            int select = index;
            switch (op) {
                case OP_ADD -> {
                    if (stack.isEmpty() || shop.size() >= ShopEntry.MAX_ENTRIES) return;
                    ItemStack s = stack.copy();
                    s.setCount(Math.max(1, Math.min(s.getCount(), s.getMaxStackSize())));
                    shop.add(new ShopEntry(s, pr, st));
                    select = shop.size() - 1;
                }
                case OP_UPDATE -> {
                    if (index < 0 || index >= shop.size()) return;
                    ShopEntry e = shop.get(index);
                    e.price = pr;
                    e.stock = st;
                    e.stack.setCount(Math.max(1, Math.min(count, e.stack.getMaxStackSize())));
                }
                case OP_REMOVE -> {
                    if (index < 0 || index >= shop.size()) return;
                    shop.remove(index);
                    select = Math.min(index, shop.size() - 1);
                }
                case OP_MOVE -> {
                    int to = index + (count < 0 ? -1 : 1);
                    if (index < 0 || index >= shop.size() || to < 0 || to >= shop.size()) return;
                    ShopEntry e = shop.remove(index);
                    shop.add(to, e);
                    select = to;
                }
                default -> { return; }
            }
            toPlayer(p, new EditorEntries(id, shop, select));
        }
    }

    public record SaveLook(int id, String name, String skin, boolean slim) {
        void encode(FriendlyByteBuf b) {
            b.writeVarInt(id); b.writeUtf(name, 64); b.writeUtf(skin, 64); b.writeBoolean(slim);
        }
        static SaveLook decode(FriendlyByteBuf b) {
            return new SaveLook(b.readVarInt(), b.readUtf(64), b.readUtf(64), b.readBoolean());
        }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            ServerPlayer p = ctx.get().getSender();
            MerchantEntity m = find(p, id, true);
            if (m == null) return;
            if (!skin.isEmpty() && !ServerSkins.has(p.getServer(), skin)) {
                p.displayClientMessage(Component.translatable("daohangmerchant.msg.skin_missing").withStyle(ChatFormatting.RED), true);
                return;
            }
            String n = name.strip();
            if (n.length() > 40) n = n.substring(0, 40);
            if (!n.isEmpty() && !n.equals(m.nameString())) m.setCustomName(Component.literal(n));
            m.setCustomNameVisible(true);
            m.setSkin(skin);
            m.setSlim(slim);
            p.displayClientMessage(Component.translatable("daohangmerchant.msg.saved").withStyle(ChatFormatting.AQUA), true);
        }
    }

    public record RemoveNpc(int id) {
        void encode(FriendlyByteBuf b) { b.writeVarInt(id); }
        static RemoveNpc decode(FriendlyByteBuf b) { return new RemoveNpc(b.readVarInt()); }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            ServerPlayer p = ctx.get().getSender();
            MerchantEntity m = find(p, id, true);
            if (m == null) return;
            m.discard();
            p.displayClientMessage(Component.translatable("daohangmerchant.msg.removed").withStyle(ChatFormatting.YELLOW), true);
        }
    }

    public record UploadStart(String hash, int total) {
        void encode(FriendlyByteBuf b) { b.writeUtf(hash, 64); b.writeVarInt(total); }
        static UploadStart decode(FriendlyByteBuf b) { return new UploadStart(b.readUtf(64), b.readVarInt()); }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            ServerPlayer p = ctx.get().getSender();
            if (p != null) ServerSkins.start(p, hash, total);
        }
    }

    public record UploadChunk(String hash, byte[] data) {
        void encode(FriendlyByteBuf b) { b.writeUtf(hash, 64); b.writeByteArray(data); }
        static UploadChunk decode(FriendlyByteBuf b) { return new UploadChunk(b.readUtf(64), b.readByteArray(ServerSkins.UP_CHUNK)); }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            ServerPlayer p = ctx.get().getSender();
            if (p != null) ServerSkins.chunk(p, hash, data);
        }
    }

    public record RequestSkin(String hash) {
        void encode(FriendlyByteBuf b) { b.writeUtf(hash, 64); }
        static RequestSkin decode(FriendlyByteBuf b) { return new RequestSkin(b.readUtf(64)); }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            ServerPlayer p = ctx.get().getSender();
            if (p != null) ServerSkins.serve(p, hash);
        }
    }

    public record SkinChunk(String hash, int total, byte[] data) {
        void encode(FriendlyByteBuf b) { b.writeUtf(hash, 64); b.writeVarInt(total); b.writeByteArray(data); }
        static SkinChunk decode(FriendlyByteBuf b) { return new SkinChunk(b.readUtf(64), b.readVarInt(), b.readByteArray(ServerSkins.DOWN_CHUNK)); }
        void handle(Supplier<NetworkEvent.Context> ctx) {
            DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> com.daohang.merchant.client.ClientSkins.onChunk(hash, total, data));
        }
    }
}
