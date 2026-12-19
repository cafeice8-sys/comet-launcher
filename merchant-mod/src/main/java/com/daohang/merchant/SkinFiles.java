package com.daohang.merchant;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.regex.Pattern;

/** Shared helpers for skin PNGs in the Dao Hang Skin / MagicSkin format (plain PNG, 64px or HD, 1:1 or legacy 2:1). */
public final class SkinFiles {
    public static final int MAX_BYTES = 5 * 1024 * 1024;
    public static final int MAX_WIDTH = 2048;
    public static final Pattern HASH = Pattern.compile("[0-9a-f]{64}");

    private SkinFiles() {}

    public static String sha256(byte[] data) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-256").digest(data);
            StringBuilder sb = new StringBuilder(64);
            for (byte b : d) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** @return null when the bytes look like a usable skin, otherwise a short reason. */
    public static String validate(byte[] b) {
        if (b == null || b.length < 33) return "empty";
        if (b.length > MAX_BYTES) return "over 5 MB";
        int[] sig = {0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};
        for (int i = 0; i < 8; i++) if ((b[i] & 0xFF) != sig[i]) return "not a PNG";
        int w = readInt(b, 16), h = readInt(b, 20);
        return checkSize(w, h);
    }

    public static String checkSize(int w, int h) {
        if (w < 64 || w > MAX_WIDTH || w % 64 != 0) return "width " + w + " (needs 64, 128, 256 ...)";
        if (h != w && h * 2 != w) return "size " + w + "x" + h;
        return null;
    }

    private static int readInt(byte[] b, int o) {
        return ((b[o] & 0xFF) << 24) | ((b[o + 1] & 0xFF) << 16) | ((b[o + 2] & 0xFF) << 8) | (b[o + 3] & 0xFF);
    }
}
