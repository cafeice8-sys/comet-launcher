package com.daohang.merchant.client;

import com.daohang.merchant.DaohangMerchant;
import com.daohang.merchant.Net;
import com.daohang.merchant.Shop;
import com.daohang.merchant.ShopEntry;
import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.Util;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.renderer.GameRenderer;
import net.minecraft.client.renderer.PostChain;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.ItemStack;
import org.lwjgl.glfw.GLFW;

import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.util.ArrayList;
import java.util.List;

/**
 * Shop window in the Sword Art Online menu style: blurred world, light frosted bars, orange active tab,
 * item list on the left, detail card on the right with round ◎ / ✕ buttons.
 */
public class MerchantShopScreen extends Screen {
    static final ResourceLocation FONT = new ResourceLocation(DaohangMerchant.MODID, "sao");
    private static final ResourceLocation OK = tex("btn_ok"), OK_HOVER = tex("btn_ok_hover"), OK_OFF = tex("btn_ok_off");
    private static final ResourceLocation X = tex("btn_x"), X_HOVER = tex("btn_x_hover");
    private static final ResourceLocation DISC = tex("disc"), DISC_SEL = tex("disc_sel");
    private static final ResourceLocation BLUR = new ResourceLocation("shaders/post/blur.json");

    // palette taken from the reference: frosted light grey, dark grey text, orange accent, red close
    private static final int BAR = 0xE6ECECEC;
    private static final int ROW = 0xD2E4E4E4;
    private static final int ROW_HOVER = 0xE8F0F0F0;
    private static final int ROW_SEL = 0xFAFFFFFF;
    private static final int CHIP = 0xC8D6D6D6;
    private static final int CARD_HEAD = 0xF2F3F3F3;
    private static final int CARD_BODY = 0xB4B8B8B8;
    private static final int INK = 0xFF4B4B4B;
    private static final int INK_SOFT = 0xFF8C8C8C;
    private static final int INK_ON_GREY = 0xFF5A5A5A;
    private static final int ORANGE = 0xFFF0A30A;
    private static final int RED = 0xFFE0485A;
    private static final int GREEN = 0xFF2E9E5B;

    private static final int ROW_H = 24, ROW_GAP = 4;
    private static final List<Bought> LOG = new ArrayList<>();
    private static boolean blurOn;
    private static Method loadEffect;

    private record Bought(ItemStack stack, int count, long total) {}

    public final int entityId;
    private final Component npcName;
    private final boolean admin;
    private List<ShopEntry> entries;
    private long vault, coins;

    private int tab;
    private int selected = -1;
    private int qty = 1;
    private int mode = Shop.PAY_VAULT;
    private int page;
    private boolean pending;
    private Bought pendingBuy;
    private Component msg;
    private int msgColor = INK;
    private long msgUntil;
    private final long openedAt = Util.getMillis();

    // layout
    private int x0, y0, w, listW, px, pw, y1, ph, rowsPerPage;

    public MerchantShopScreen(Net.OpenShop m) {
        super(m.name());
        this.entityId = m.id();
        this.npcName = m.name();
        this.entries = m.entries();
        this.vault = m.vault();
        this.coins = m.coins();
        this.admin = m.admin();
    }

    private static ResourceLocation tex(String name) {
        return new ResourceLocation(DaohangMerchant.MODID, "textures/gui/sao/" + name + ".png");
    }

    // ---------------------------------------------------------------- state

    public void update(Net.ShopState s) {
        entries = s.entries();
        vault = s.vault();
        coins = s.coins();
        pending = false;
        if (s.ok() && pendingBuy != null) {
            LOG.add(0, pendingBuy);
            while (LOG.size() > 40) LOG.remove(LOG.size() - 1);
        }
        pendingBuy = null;
        if (selected >= entries.size()) selected = -1;
        clampQty();
        msg = s.msg();
        msgColor = s.ok() ? GREEN : RED;
        msgUntil = Util.getMillis() + 4000;
    }

    private ShopEntry sel() {
        return selected >= 0 && selected < entries.size() ? entries.get(selected) : null;
    }

    private long have() { return mode == Shop.PAY_COINS ? coins : vault; }
    private long total() { ShopEntry e = sel(); return e == null ? 0 : e.price * qty; }

    private void clampQty() {
        ShopEntry e = sel();
        int cap = e != null && e.stock > 0 ? Math.min(64, e.stock) : 64;
        qty = Math.max(1, Math.min(qty, cap));
    }

    private int maxQty() {
        ShopEntry e = sel();
        if (e == null) return 1;
        int max = e.stock > 0 ? Math.min(64, e.stock) : 64;
        if (e.price > 0) max = (int) Math.max(1, Math.min(max, have() / e.price));
        return max;
    }

    private boolean canBuy() {
        ShopEntry e = sel();
        return e != null && !pending && !e.soldOut() && have() >= total();
    }

    private int pages() {
        int n = tab == 0 ? entries.size() : LOG.size();
        return Math.max(1, (n + rowsPerPage - 1) / rowsPerPage);
    }

    // ---------------------------------------------------------------- lifecycle

    @Override
    protected void init() {
        w = Math.min(470, width - 24);
        x0 = (width - w) / 2;
        ph = Math.min(196, height - 62);
        y0 = Math.max(6, (height - (52 + ph)) / 2);
        y1 = y0 + 50;
        listW = Math.round(w * 0.6F);
        px = x0 + listW + 8;
        pw = w - listW - 8;
        rowsPerPage = Math.max(2, (ph - 16) / (ROW_H + ROW_GAP));
        page = Math.min(page, pages() - 1);
        for (ResourceLocation rl : List.of(OK, OK_HOVER, OK_OFF, X, X_HOVER, DISC, DISC_SEL)) {
            Minecraft.getInstance().getTextureManager().getTexture(rl).setFilter(true, false);
        }
        setBlur(true);
    }

    @Override
    public void removed() {
        setBlur(false);
        super.removed();
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    /** Blurs the world behind the window with vanilla's blur post shader (skipped if another effect is active). */
    private static void setBlur(boolean on) {
        GameRenderer gr = Minecraft.getInstance().gameRenderer;
        try {
            if (on) {
                if (blurOn || gr.currentEffect() != null) return;
                if (loadEffect == null) {
                    for (Method m : GameRenderer.class.getDeclaredMethods()) {
                        if (!Modifier.isStatic(m.getModifiers()) && m.getReturnType() == void.class
                                && m.getParameterCount() == 1 && m.getParameterTypes()[0] == ResourceLocation.class) {
                            m.setAccessible(true);
                            loadEffect = m;
                            break;
                        }
                    }
                }
                if (loadEffect != null) {
                    loadEffect.invoke(gr, BLUR);
                    blurOn = true;
                }
            } else if (blurOn) {
                blurOn = false;
                PostChain pc = gr.currentEffect();
                if (pc != null && pc.getName().endsWith("blur.json")) gr.shutdownEffect();
            }
        } catch (Throwable t) {
            blurOn = false;
        }
    }

    // ---------------------------------------------------------------- text helpers

    private static Component f(Component c) {
        return c.copy().withStyle(s -> s.withFont(FONT));
    }

    private static Component tr(String key, Object... args) {
        return f(Component.translatable(key, args));
    }

    private static Component lit(String s) {
        return f(Component.literal(s));
    }

    private Component fit(Component c, int maxW) {
        Component styled = f(c);
        if (font.width(styled) <= maxW) return styled;
        String s = c.getString();
        while (!s.isEmpty() && font.width(lit(s + "…")) > maxW) s = s.substring(0, s.length() - 1);
        return lit(s + "…");
    }

    private void str(GuiGraphics g, Component c, int x, int y, int color) {
        g.drawString(font, c, x, y, color, false);
    }

    private void centered(GuiGraphics g, Component c, int cx, int y, int color) {
        g.drawString(font, c, cx - font.width(c) / 2, y, color, false);
    }

    private void right(GuiGraphics g, Component c, int rx, int y, int color) {
        g.drawString(font, c, rx - font.width(c), y, color, false);
    }

    private static void icon(GuiGraphics g, ResourceLocation rl, int x, int y, int size) {
        RenderSystem.enableBlend();
        g.blit(rl, x, y, size, size, 0.0F, 0.0F, 96, 96, 96, 96);
        RenderSystem.disableBlend();
    }

    private static boolean in(double mx, double my, int x, int y, int w, int h) {
        return mx >= x && mx < x + w && my >= y && my < y + h;
    }

    private static float ease(float t) {
        t = Math.max(0, Math.min(1, t));
        return 1 - (1 - t) * (1 - t) * (1 - t);
    }

    // ---------------------------------------------------------------- rects

    private int closeX() { return x0 + w - 18; }
    private int tabX(int i) { return x0 + i * 74; }
    private int tabY() { return y0 + 27; }
    private int payChipX() { return x0 + w - 104; }
    private int bagChipX() { return payChipX() - 88; }
    private int rowY(int r) { return y1 + r * (ROW_H + ROW_GAP); }
    private int pagerY() { return y1 + ph - 11; }
    private int footY() { return y1 + ph - 30; }
    private int okX() { return px + pw / 3 - 11; }
    private int xX() { return px + 2 * pw / 3 - 11; }
    private int qtyY() { return y1 + 108; }

    // ---------------------------------------------------------------- render

    @Override
    public void renderBackground(GuiGraphics g) {
        g.fill(0, 0, width, height, blurOn ? 0x30101418 : 0x90101418);
    }

    @Override
    public void render(GuiGraphics g, int mx, int my, float pt) {
        renderBackground(g);
        long t = Util.getMillis() - openedAt;
        float pBar = ease(t / 180F);
        float pBody = ease((t - 110) / 230F);

        // top bar: grows from the centre, like the SAO menu opening
        int bw = Math.round(w * (0.3F + 0.7F * pBar));
        int bx = x0 + (w - bw) / 2;
        g.fill(bx, y0, bx + bw, y0 + 20, BAR);
        if (pBar >= 0.98F) renderTopBar(g, mx, my);

        if (pBody > 0) {
            g.pose().pushPose();
            g.pose().translate(0, (1 - pBody) * 10, 0);
            renderTabs(g, mx, my);
            if (tab == 0) renderList(g, mx, my); else renderLog(g);
            renderPager(g, mx, my);
            renderCard(g, mx, my);
            g.pose().popPose();
        }

        if (admin) {
            Component hint = tr("daohangmerchant.shop.admin_hint");
            centered(g, hint, width / 2, Math.min(height - 10, y1 + ph + 5), 0xFFDDDDDD);
        }

        if (pBody >= 1) renderTooltips(g, mx, my);
        super.render(g, mx, my, pt);
    }

    private void renderTopBar(GuiGraphics g, int mx, int my) {
        g.pose().pushPose();
        g.pose().translate(x0 + 8, y0 + 6, 0);
        g.pose().scale(1.1F, 1.1F, 1);
        str(g, fit(npcName, (int) ((w * 0.5F) / 1.1F)), 0, 0, INK);
        g.pose().popPose();

        Component bal = lit(Shop.fmt(have()) + " UCR");
        right(g, bal, closeX() - 8, y0 + 6, INK_SOFT);

        boolean hov = in(mx, my, closeX() - 2, y0 + 3, 16, 14);
        Component x = Component.literal("✕");
        g.drawString(font, x, closeX() + 6 - font.width(x) / 2, y0 + 6, hov ? 0xFFFF2E44 : RED, false);
    }

    private void renderTabs(GuiGraphics g, int mx, int my) {
        Component[] labels = {tr("daohangmerchant.sao.tab_shop"), tr("daohangmerchant.sao.tab_log")};
        for (int i = 0; i < 2; i++) {
            int x = tabX(i), y = tabY();
            boolean active = tab == i;
            boolean hov = in(mx, my, x, y, 72, 15);
            g.fill(x, y, x + 72, y + 15, active ? ORANGE : hov ? 0xE0E4E4E4 : CHIP);
            centered(g, labels[i], x + 36, y + 4, active ? 0xFFFFFFFF : INK_ON_GREY);
        }

        // right side chips: bag usage + payment source (click to switch)
        int used = 0;
        if (minecraft != null && minecraft.player != null) {
            Inventory inv = minecraft.player.getInventory();
            for (int i = 0; i < 36; i++) if (!inv.getItem(i).isEmpty()) used++;
        }
        int bx = bagChipX(), y = tabY();
        g.fill(bx, y, bx + 84, y + 15, CHIP);
        str(g, tr("daohangmerchant.sao.bag"), bx + 6, y + 4, INK_SOFT);
        right(g, lit(used + "/36"), bx + 78, y + 4, INK);

        int cx = payChipX();
        boolean hov = in(mx, my, cx, y, 104, 15);
        g.fill(cx, y, cx + 104, y + 15, hov ? 0xE0E4E4E4 : CHIP);
        str(g, tr("daohangmerchant.sao.pay"), cx + 6, y + 4, INK_SOFT);
        Component m = mode == Shop.PAY_COINS ? Component.translatable("daohangmerchant.sao.coins_short") : Component.literal("Vault");
        right(g, f(m.copy().append(" ⇄")), cx + 98, y + 4, mode == Shop.PAY_COINS ? 0xFFB07800 : INK);
    }

    private void renderList(GuiGraphics g, int mx, int my) {
        if (entries.isEmpty()) {
            g.fill(x0, y1, x0 + listW, y1 + ROW_H, ROW);
            centered(g, tr("daohangmerchant.shop.empty"), x0 + listW / 2, y1 + 8, INK_SOFT);
            return;
        }
        for (int r = 0; r < rowsPerPage; r++) {
            int i = page * rowsPerPage + r;
            if (i >= entries.size()) break;
            ShopEntry e = entries.get(i);
            int y = rowY(r);
            boolean isSel = i == selected;
            boolean hov = in(mx, my, x0, y, listW, ROW_H);
            g.fill(x0, y, x0 + listW, y + ROW_H, isSel ? ROW_SEL : hov ? ROW_HOVER : ROW);
            if (isSel) g.fill(x0, y, x0 + 3, y + ROW_H, ORANGE);

            icon(g, isSel ? DISC_SEL : DISC, x0 + 6, y + 2, 20);
            g.renderItem(e.stack, x0 + 8, y + 4);

            Component price = e.soldOut() ? tr("daohangmerchant.shop.soldout")
                    : e.price == 0 ? tr("daohangmerchant.shop.free") : lit(Shop.fmt(e.price) + " UCR");
            int priceW = font.width(price);
            right(g, price, x0 + listW - 8, y + 8, e.soldOut() ? RED : INK);

            int textW = listW - 34 - priceW - 14;
            str(g, fit(e.stack.getHoverName(), textW), x0 + 32, y + 3, INK);
            Component left = e.stock < 0 ? Component.literal("∞") : Component.literal(Shop.fmt(e.stock));
            str(g, fit(Component.translatable("daohangmerchant.sao.sub", e.stack.getCount(), left), textW), x0 + 32, y + 13, INK_SOFT);
        }
    }

    private void renderLog(GuiGraphics g) {
        if (LOG.isEmpty()) {
            g.fill(x0, y1, x0 + listW, y1 + ROW_H, ROW);
            centered(g, tr("daohangmerchant.sao.log_empty"), x0 + listW / 2, y1 + 8, INK_SOFT);
            return;
        }
        for (int r = 0; r < rowsPerPage; r++) {
            int i = page * rowsPerPage + r;
            if (i >= LOG.size()) break;
            Bought b = LOG.get(i);
            int y = rowY(r);
            g.fill(x0, y, x0 + listW, y + ROW_H, ROW);
            icon(g, DISC, x0 + 6, y + 2, 20);
            g.renderItem(b.stack(), x0 + 8, y + 4);
            Component line = tr("daohangmerchant.sao.log_line", b.count(), Shop.fmt(b.total()));
            right(g, line, x0 + listW - 8, y + 8, INK_SOFT);
            str(g, fit(b.stack().getHoverName(), listW - 50 - font.width(line)), x0 + 32, y + 8, INK);
        }
    }

    private void renderPager(GuiGraphics g, int mx, int my) {
        int n = pages();
        int y = pagerY();
        int dots = Math.min(n, 9);
        int span = dots * 8 + 28;
        int sx = x0 + (listW - span) / 2;
        boolean lh = in(mx, my, sx, y, 11, 10), rh = in(mx, my, sx + span - 11, y, 11, 10);
        g.fill(sx, y, sx + 11, y + 10, lh && page > 0 ? 0xF0F0F0F0 : CHIP);
        centered(g, Component.literal("‹"), sx + 6, y + 1, page > 0 ? INK : INK_SOFT);
        g.fill(sx + span - 11, y, sx + span, y + 10, rh && page < n - 1 ? 0xF0F0F0F0 : CHIP);
        centered(g, Component.literal("›"), sx + span - 5, y + 1, page < n - 1 ? INK : INK_SOFT);
        int first = Math.max(0, Math.min(page - 4, n - dots));
        for (int d = 0; d < dots; d++) {
            int dx = sx + 15 + d * 8;
            g.fill(dx, y + 3, dx + 4, y + 7, first + d == page ? ORANGE : 0xC8BDBDBD);
        }
    }

    private void renderCard(GuiGraphics g, int mx, int my) {
        ShopEntry e = sel();
        // header with title + divider + notch
        g.fill(px, y1, px + pw, y1 + 28, CARD_HEAD);
        Component title = e == null ? tr("daohangmerchant.sao.none_title") : fit(e.stack.getHoverName(), (int) ((pw - 16) / 1.15F));
        g.pose().pushPose();
        g.pose().translate(px + pw / 2F, y1 + 8, 0);
        g.pose().scale(1.15F, 1.15F, 1);
        g.drawString(font, title, -font.width(title) / 2, 0, INK, false);
        g.pose().popPose();
        g.fill(px + 8, y1 + 23, px + pw - 8, y1 + 24, 0xFFA8A8A8);
        // body
        int by = y1 + 28, bh = footY() - by;
        g.fill(px, by, px + pw, by + bh, CARD_BODY);
        for (int i = 0; i < 5; i++) g.fill(px + 12 + i, by + i, px + 21 - i, by + i + 1, CARD_HEAD);

        int cx = px + pw / 2;
        if (e == null) {
            centered(g, tr("daohangmerchant.sao.pick"), cx, by + bh / 2 - 4, INK_ON_GREY);
        } else {
            icon(g, DISC_SEL, cx - 20, by + 8, 40);
            g.pose().pushPose();
            g.pose().translate(cx - 16, by + 12, 0);
            g.pose().scale(2, 2, 1);
            g.renderItem(e.stack, 0, 0);
            g.pose().popPose();

            Component price = e.price == 0 ? tr("daohangmerchant.shop.free") : lit(Shop.fmt(e.price) + " UCR");
            centered(g, price, cx, by + 52, 0xFF2F2F2F);
            Component left = e.soldOut() ? Component.translatable("daohangmerchant.shop.soldout")
                    : e.stock < 0 ? Component.translatable("daohangmerchant.shop.unlimited") : Component.literal(Shop.fmt(e.stock));
            Component sub = fit(Component.translatable("daohangmerchant.sao.per", e.stack.getCount()).append("  ·  ")
                    .append(Component.translatable("daohangmerchant.sao.left", left)), pw - 10);
            centered(g, sub, cx, by + 64, e.soldOut() ? RED : INK_ON_GREY);

            // qty stepper
            int qy = qtyY();
            int sx = cx - 54;
            stepBtn(g, mx, my, sx, qy, 16, lit("−"));
            g.fill(sx + 18, qy, sx + 54, qy + 14, 0xF2FFFFFF);
            centered(g, lit(String.valueOf(qty)), sx + 36, qy + 3, INK);
            stepBtn(g, mx, my, sx + 56, qy, 16, lit("+"));
            stepBtn(g, mx, my, sx + 74, qy, 34, lit("MAX"));

            centered(g, tr("daohangmerchant.shop.total", Shop.fmt(total())), cx, qy + 20, ORANGE);
            Component haveC = Component.translatable(mode == Shop.PAY_COINS ? "daohangmerchant.shop.have_coins" : "daohangmerchant.shop.have_vault", Shop.fmt(have()));
            centered(g, fit(haveC, pw - 8), cx, qy + 31, have() >= total() ? INK_ON_GREY : RED);
        }
        if (pending) {
            centered(g, tr("daohangmerchant.shop.wait"), cx, footY() - 12, INK_ON_GREY);
        } else if (msg != null && Util.getMillis() < msgUntil) {
            centered(g, fit(msg, pw - 8), cx, footY() - 12, msgColor);
        }

        // footer with round buttons
        g.fill(px, footY(), px + pw, y1 + ph, CARD_HEAD);
        boolean ok = canBuy();
        boolean okHov = ok && in(mx, my, okX(), footY() + 4, 22, 22);
        boolean xHov = in(mx, my, xX(), footY() + 4, 22, 22);
        icon(g, !ok ? OK_OFF : okHov ? OK_HOVER : OK, okX(), footY() + 4, 22);
        icon(g, xHov ? X_HOVER : X, xX(), footY() + 4, 22);
    }

    private void stepBtn(GuiGraphics g, int mx, int my, int x, int y, int bw, Component label) {
        boolean hov = in(mx, my, x, y, bw, 14);
        g.fill(x, y, x + bw, y + 14, hov ? 0xFFF7F7F7 : 0xE0E2E2E2);
        centered(g, label, x + bw / 2, y + 3, INK);
    }

    private void renderTooltips(GuiGraphics g, int mx, int my) {
        if (tab == 0) {
            for (int r = 0; r < rowsPerPage; r++) {
                int i = page * rowsPerPage + r;
                if (i >= entries.size()) break;
                if (in(mx, my, x0 + 6, rowY(r) + 2, 20, 20)) {
                    g.renderTooltip(font, entries.get(i).stack, mx, my);
                    return;
                }
            }
        }
        ShopEntry e = sel();
        if (e != null && in(mx, my, px + pw / 2 - 20, y1 + 36, 40, 40)) {
            g.renderTooltip(font, e.stack, mx, my);
            return;
        }
        if (canBuy() && in(mx, my, okX(), footY() + 4, 22, 22)) g.renderTooltip(font, tr("daohangmerchant.sao.buy_tip"), mx, my);
        else if (in(mx, my, xX(), footY() + 4, 22, 22)) g.renderTooltip(font, tr("daohangmerchant.sao.close_tip"), mx, my);
    }

    // ---------------------------------------------------------------- input

    private static void click() {
        Minecraft.getInstance().getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.0F));
    }

    private void buy() {
        ShopEntry e = sel();
        if (e == null || !canBuy()) return;
        pending = true;
        pendingBuy = new Bought(e.stack.copy(), e.stack.getCount() * qty, total());
        Net.toServer(new Net.Buy(entityId, selected, qty, mode, e.price));
    }

    @Override
    public boolean mouseClicked(double mx, double my, int button) {
        if (button != 0) return super.mouseClicked(mx, my, button);
        if (in(mx, my, closeX() - 2, y0 + 3, 16, 14) || in(mx, my, xX(), footY() + 4, 22, 22)) {
            click();
            onClose();
            return true;
        }
        if (in(mx, my, okX(), footY() + 4, 22, 22)) {
            if (canBuy()) { click(); buy(); }
            return true;
        }
        for (int i = 0; i < 2; i++) {
            if (in(mx, my, tabX(i), tabY(), 72, 15)) {
                if (tab != i) { tab = i; page = 0; click(); }
                return true;
            }
        }
        if (in(mx, my, payChipX(), tabY(), 104, 15)) {
            mode = mode == Shop.PAY_VAULT ? Shop.PAY_COINS : Shop.PAY_VAULT;
            click();
            return true;
        }
        // pager arrows
        int n = pages(), dots = Math.min(n, 9), span = dots * 8 + 28, sx = x0 + (listW - span) / 2;
        if (in(mx, my, sx, pagerY(), 11, 10)) { if (page > 0) { page--; click(); } return true; }
        if (in(mx, my, sx + span - 11, pagerY(), 11, 10)) { if (page < n - 1) { page++; click(); } return true; }
        // list rows
        if (tab == 0) {
            for (int r = 0; r < rowsPerPage; r++) {
                int i = page * rowsPerPage + r;
                if (i >= entries.size()) break;
                if (in(mx, my, x0, rowY(r), listW, ROW_H)) {
                    if (selected != i) { selected = i; qty = 1; }
                    click();
                    return true;
                }
            }
        }
        // qty stepper
        if (sel() != null) {
            int qy = qtyY(), sx2 = px + pw / 2 - 54;
            if (in(mx, my, sx2, qy, 16, 14)) { qty--; clampQty(); click(); return true; }
            if (in(mx, my, sx2 + 56, qy, 16, 14)) { qty++; clampQty(); click(); return true; }
            if (in(mx, my, sx2 + 74, qy, 34, 14)) { qty = maxQty(); click(); return true; }
        }
        return super.mouseClicked(mx, my, button);
    }

    @Override
    public boolean mouseScrolled(double mx, double my, double delta) {
        if (mx < x0 + listW + 4) {
            page = Math.max(0, Math.min(pages() - 1, page - (int) Math.signum(delta)));
        } else if (sel() != null) {
            qty += (int) Math.signum(delta);
            clampQty();
        }
        return true;
    }

    @Override
    public boolean keyPressed(int key, int scan, int mods) {
        if (minecraft != null && minecraft.options.keyInventory.matches(key, scan)) {
            onClose();
            return true;
        }
        if ((key == GLFW.GLFW_KEY_ENTER || key == GLFW.GLFW_KEY_KP_ENTER) && canBuy()) {
            click();
            buy();
            return true;
        }
        return super.keyPressed(key, scan, mods);
    }
}
