package com.daohang.merchant.client;

import com.daohang.merchant.SkinFiles;
import com.mojang.blaze3d.platform.NativeImage;

/** Image helpers that work for 64px and HD skins alike (every coordinate is scaled by width / 64). */
public final class SkinImages {
    private SkinImages() {}

    /** Turns legacy 2:1 skins into the modern 1:1 layout; returns null (and frees the image) when unusable. */
    public static NativeImage normalize(NativeImage img) {
        int w = img.getWidth(), h = img.getHeight();
        if (SkinFiles.checkSize(w, h) != null) {
            img.close();
            return null;
        }
        if (h == w) return img;
        int s = w / 64;
        NativeImage out = new NativeImage(w, w, true);
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
                out.setPixelRGBA(x, y, img.getPixelRGBA(x, y));
        img.close();
        out.fillRect(0, 32 * s, 64 * s, 32 * s, 0);
        int[][] ops = {
                {4, 16, 16, 32, 4, 4}, {8, 16, 16, 32, 4, 4}, {0, 20, 24, 32, 4, 12}, {4, 20, 16, 32, 4, 12},
                {8, 20, 8, 32, 4, 12}, {12, 20, 16, 32, 4, 12}, {44, 16, -8, 32, 4, 4}, {48, 16, -8, 32, 4, 4},
                {40, 20, 0, 32, 4, 12}, {44, 20, -8, 32, 4, 12}, {48, 20, -16, 32, 4, 12}, {52, 20, -8, 32, 4, 12}
        };
        for (int[] o : ops) {
            copyMirrored(out, o[0] * s, o[1] * s, o[2] * s, o[3] * s, o[4] * s, o[5] * s);
        }
        return out;
    }

    private static void copyMirrored(NativeImage img, int x0, int y0, int dx, int dy, int w, int h) {
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
                img.setPixelRGBA(x0 + dx + (w - 1 - x), y0 + dy + y, img.getPixelRGBA(x0 + x, y0 + y));
    }

    /** Slim (Alex) skins leave the last two columns of the right arm's back face empty. */
    public static boolean detectSlim(NativeImage img) {
        int s = img.getWidth() / 64;
        int x0 = 54 * s, y0 = 20 * s;
        for (int y = y0; y < y0 + 12 * s; y += Math.max(1, s)) {
            for (int x = x0; x < x0 + 2 * s; x++) {
                if (((img.getPixelRGBA(x, y) >>> 24) & 0xFF) != 0) return false;
            }
        }
        return true;
    }
}
