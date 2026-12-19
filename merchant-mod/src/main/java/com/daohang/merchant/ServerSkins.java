package com.daohang.merchant;

import com.mojang.logging.LogUtils;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.storage.LevelResource;
import org.slf4j.Logger;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/** Stores NPC skins in the world folder (daohangmerchant/skins/<sha256>.png) and serves them to clients. */
public final class ServerSkins {
    private static final Logger LOG = LogUtils.getLogger();
    public static final int UP_CHUNK = 30000;      // client -> server payloads must stay under 32 KB
    public static final int DOWN_CHUNK = 262144;   // server -> client

    private static final Map<UUID, Upload> UPLOADS = new HashMap<>();

    private static final class Upload {
        final String hash;
        final int total;
        final ByteArrayOutputStream buf = new ByteArrayOutputStream();
        Upload(String hash, int total) { this.hash = hash; this.total = total; }
    }

    private ServerSkins() {}

    public static Path dir(MinecraftServer server) throws IOException {
        Path d = server.getWorldPath(LevelResource.ROOT).resolve("daohangmerchant").resolve("skins");
        Files.createDirectories(d);
        return d;
    }

    public static boolean has(MinecraftServer server, String hash) {
        if (!SkinFiles.HASH.matcher(hash).matches()) return false;
        try {
            return Files.isRegularFile(dir(server).resolve(hash + ".png"));
        } catch (IOException e) {
            return false;
        }
    }

    public static void forget(UUID id) {
        UPLOADS.remove(id);
    }

    public static void start(ServerPlayer p, String hash, int total) {
        if (!p.hasPermissions(2)) return;
        if (!SkinFiles.HASH.matcher(hash).matches() || total <= 0 || total > SkinFiles.MAX_BYTES) return;
        UPLOADS.put(p.getUUID(), new Upload(hash, total));
    }

    public static void chunk(ServerPlayer p, String hash, byte[] data) {
        Upload u = UPLOADS.get(p.getUUID());
        if (u == null || !u.hash.equals(hash)) return;
        u.buf.writeBytes(data);
        if (u.buf.size() > u.total) {
            UPLOADS.remove(p.getUUID());
            return;
        }
        if (u.buf.size() < u.total) return;
        UPLOADS.remove(p.getUUID());
        byte[] bytes = u.buf.toByteArray();
        String err = SkinFiles.sha256(bytes).equals(hash) ? SkinFiles.validate(bytes) : "corrupted upload";
        if (err != null) {
            p.displayClientMessage(Component.translatable("daohangmerchant.msg.skin_bad", err).withStyle(ChatFormatting.RED), true);
            return;
        }
        try {
            Files.write(dir(p.getServer()).resolve(hash + ".png"), bytes);
        } catch (IOException e) {
            LOG.warn("Could not save merchant skin {}", hash, e);
        }
    }

    public static void serve(ServerPlayer p, String hash) {
        if (!SkinFiles.HASH.matcher(hash).matches()) return;
        byte[] bytes;
        try {
            Path f = dir(p.getServer()).resolve(hash + ".png");
            if (!Files.isRegularFile(f) || Files.size(f) > SkinFiles.MAX_BYTES) return;
            bytes = Files.readAllBytes(f);
        } catch (IOException e) {
            return;
        }
        for (int off = 0; off < bytes.length; off += DOWN_CHUNK) {
            int n = Math.min(DOWN_CHUNK, bytes.length - off);
            byte[] part = new byte[n];
            System.arraycopy(bytes, off, part, 0, n);
            Net.toPlayer(p, new Net.SkinChunk(hash, bytes.length, part));
        }
    }
}
