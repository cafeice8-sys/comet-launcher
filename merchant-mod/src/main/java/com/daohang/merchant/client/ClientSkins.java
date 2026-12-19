package com.daohang.merchant.client;

import com.daohang.merchant.DaohangMerchant;
import com.daohang.merchant.Net;
import com.daohang.merchant.SkinFiles;
import com.mojang.blaze3d.platform.NativeImage;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.fml.loading.FMLPaths;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Client cache of NPC skin textures keyed by the PNG's SHA-256. */
public final class ClientSkins {
    public record Tex(ResourceLocation rl, int w, int h, boolean slim) {}
    public record Preview(String hash, boolean slim) {}

    private static final Map<String, Tex> LOADED = new HashMap<>();
    private static final Set<String> REQUESTED = new HashSet<>();
    private static final Map<String, ByteArrayOutputStream> INCOMING = new HashMap<>();

    /** Skin shown on an NPC while its editor is open (entity id -> preview). */
    public static final Map<Integer, Preview> PREVIEW = new HashMap<>();
    /** Hides the floating name while the NPC is drawn inside a GUI. */
    public static boolean suppressName;

    private ClientSkins() {}

    public static Path cacheDir() {
        return FMLPaths.GAMEDIR.get().resolve(DaohangMerchant.MODID).resolve("cache");
    }

    public static Tex get(String hash) {
        if (hash == null || hash.isEmpty()) return null;
        Tex t = LOADED.get(hash);
        if (t != null) return t;
        if (!REQUESTED.add(hash)) return null;
        Path f = cacheDir().resolve(hash + ".png");
        if (Files.isRegularFile(f)) {
            try {
                byte[] b = Files.readAllBytes(f);
                if (SkinFiles.sha256(b).equals(hash)) {
                    Tex loaded = register(hash, b);
                    if (loaded != null) return loaded;
                }
            } catch (IOException ignored) {
            }
        }
        Net.toServer(new Net.RequestSkin(hash));
        return null;
    }

    /** Decodes and registers a skin texture (no network). Returns null when the image is not a usable skin. */
    public static Tex register(String hash, byte[] bytes) {
        Tex t = LOADED.get(hash);
        if (t != null) return t;
        if (SkinFiles.validate(bytes) != null) return null;
        NativeImage img;
        try {
            img = NativeImage.read(NativeImage.Format.RGBA, new ByteArrayInputStream(bytes));
        } catch (IOException | RuntimeException e) {
            return null;
        }
        img = SkinImages.normalize(img);
        if (img == null) return null;
        boolean slim = SkinImages.detectSlim(img);
        int w = img.getWidth(), h = img.getHeight();
        ResourceLocation rl = new ResourceLocation(DaohangMerchant.MODID, "npcskin/" + hash);
        Minecraft.getInstance().getTextureManager().register(rl, new DynamicTexture(img));
        t = new Tex(rl, w, h, slim);
        LOADED.put(hash, t);
        return t;
    }

    public static void onChunk(String hash, int total, byte[] data) {
        if (!SkinFiles.HASH.matcher(hash).matches() || total <= 0 || total > SkinFiles.MAX_BYTES) return;
        ByteArrayOutputStream buf = INCOMING.computeIfAbsent(hash, k -> new ByteArrayOutputStream());
        buf.writeBytes(data);
        if (buf.size() < total) return;
        INCOMING.remove(hash);
        byte[] bytes = buf.toByteArray();
        if (bytes.length != total || !SkinFiles.sha256(bytes).equals(hash)) {
            REQUESTED.remove(hash);
            return;
        }
        try {
            Files.createDirectories(cacheDir());
            Files.write(cacheDir().resolve(hash + ".png"), bytes);
        } catch (IOException ignored) {
        }
        register(hash, bytes);
    }
}
