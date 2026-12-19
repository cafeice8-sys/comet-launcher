package com.daohang.merchant.client;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.FormattedCharSequence;

import java.util.ArrayList;
import java.util.List;
import java.util.function.BooleanSupplier;

/** Shared sci-fi hologram look for the merchant screens (cyan glass panels, corner brackets, flat buttons). */
public abstract class HoloScreen extends Screen {
    public static final int CYAN = 0xFF1EC8FF;
    public static final int CYAN_SOFT = 0x801EC8FF;
    public static final int TEXT = 0xFFE6F6FF;
    public static final int DIM = 0xFF7F96AA;
    public static final int GOLD = 0xFFFFD45E;
    public static final int RED = 0xFFFF5D6C;
    public static final int GREEN = 0xFF5DFFA8;

    protected final List<Btn> buttons = new ArrayList<>();

    protected HoloScreen(Component title) {
        super(title);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    protected Btn button(int x, int y, int w, int h, Component label, Runnable action) {
        Btn b = new Btn(x, y, w, h, label, action);
        buttons.add(b);
        return b;
    }

    protected void renderButtons(GuiGraphics g, int mx, int my) {
        for (Btn b : buttons) if (b.visible()) b.render(g, font, mx, my);
    }

    @Override
    public boolean mouseClicked(double mx, double my, int button) {
        if (button == 0) {
            for (Btn b : buttons) {
                if (b.visible() && b.enabled() && b.hit(mx, my)) {
                    click();
                    b.action.run();
                    return true;
                }
            }
        }
        return super.mouseClicked(mx, my, button);
    }

    public static void click() {
        Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.0F));
    }

    // ---------------------------------------------------------------- drawing

    public static void panel(GuiGraphics g, int x, int y, int w, int h) {
        g.fill(x, y, x + w, y + h, 0xEE060C16);
        for (int yy = y + 1; yy < y + h; yy += 3) g.fill(x, yy, x + w, yy + 1, 0x0C1EC8FF);
        border(g, x, y, w, h, CYAN_SOFT);
        corners(g, x, y, w, h, 0xFF62E8FF);
    }

    public static void inset(GuiGraphics g, int x, int y, int w, int h) {
        g.fill(x, y, x + w, y + h, 0x9008121E);
        border(g, x, y, w, h, 0x401EC8FF);
    }

    public static void header(GuiGraphics g, int x, int y, int w, int h) {
        g.fillGradient(x + 1, y + 1, x + w - 1, y + h, 0xFF0D2E4A, 0xFF071624);
        g.fill(x + 1, y + h, x + w - 1, y + h + 1, CYAN);
    }

    public static void border(GuiGraphics g, int x, int y, int w, int h, int c) {
        g.fill(x, y, x + w, y + 1, c);
        g.fill(x, y + h - 1, x + w, y + h, c);
        g.fill(x, y, x + 1, y + h, c);
        g.fill(x + w - 1, y, x + w, y + h, c);
    }

    public static void corners(GuiGraphics g, int x, int y, int w, int h, int c) {
        int l = 7;
        g.fill(x - 1, y - 1, x + l, y + 1, c);
        g.fill(x - 1, y - 1, x + 1, y + l, c);
        g.fill(x + w - l, y - 1, x + w + 1, y + 1, c);
        g.fill(x + w - 1, y - 1, x + w + 1, y + l, c);
        g.fill(x - 1, y + h - 1, x + l, y + h + 1, c);
        g.fill(x - 1, y + h - l, x + 1, y + h + 1, c);
        g.fill(x + w - l, y + h - 1, x + w + 1, y + h + 1, c);
        g.fill(x + w - 1, y + h - l, x + w + 1, y + h + 1, c);
    }

    public static void text(GuiGraphics g, Font font, Component c, int x, int y, int color, int maxWidth) {
        List<FormattedCharSequence> lines = font.split(c, Math.max(10, maxWidth));
        if (!lines.isEmpty()) g.drawString(font, lines.get(0), x, y, color, false);
    }

    public static int wrapped(GuiGraphics g, Font font, Component c, int x, int y, int color, int maxWidth) {
        for (FormattedCharSequence line : font.split(c, Math.max(10, maxWidth))) {
            g.drawString(font, line, x, y, color, false);
            y += 10;
        }
        return y;
    }

    // ---------------------------------------------------------------- button

    public static class Btn {
        public int x, y, w, h;
        public Component label;
        public final Runnable action;
        public int accent = CYAN;
        public BooleanSupplier enabledIf = () -> true;
        public BooleanSupplier activeIf = () -> false;
        public BooleanSupplier visibleIf = () -> true;

        Btn(int x, int y, int w, int h, Component label, Runnable action) {
            this.x = x; this.y = y; this.w = w; this.h = h; this.label = label; this.action = action;
        }

        public boolean enabled() { return enabledIf.getAsBoolean(); }
        public boolean visible() { return visibleIf.getAsBoolean(); }

        public boolean hit(double mx, double my) {
            return mx >= x && mx < x + w && my >= y && my < y + h;
        }

        void render(GuiGraphics g, Font font, int mx, int my) {
            boolean on = enabled();
            boolean hov = on && hit(mx, my);
            boolean act = activeIf.getAsBoolean();
            int rgb = accent & 0x00FFFFFF;
            int bg = !on ? 0x60101820 : act ? (0xB0000000 | (rgb & 0x3F3F3F)) : hov ? 0xA0123A52 : 0x80101C2A;
            g.fill(x, y, x + w, y + h, bg);
            if (hov || act) g.fill(x + 1, y + h - 2, x + w - 1, y + h - 1, 0xFF000000 | rgb);
            border(g, x, y, w, h, !on ? 0x40FFFFFF : (hov || act) ? (0xFF000000 | rgb) : (0x90000000 | rgb));
            int color = !on ? 0xFF5C6670 : act ? 0xFFFFFFFF : TEXT;
            List<FormattedCharSequence> lines = font.split(label, Math.max(10, w - 6));
            if (!lines.isEmpty()) {
                FormattedCharSequence s = lines.get(0);
                g.drawString(font, s, x + (w - font.width(s)) / 2, y + (h - 8) / 2, color, false);
            }
        }
    }
}
