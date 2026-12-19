package com.daohang.merchant.client;

import com.daohang.merchant.Net;
import com.daohang.merchant.Shop;
import com.daohang.merchant.ShopEntry;
import net.minecraft.Util;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.network.chat.Component;

import java.util.List;

/** What players see when they right-click a merchant: item grid on the left, checkout on the right. */
public class MerchantShopScreen extends HoloScreen {
    private static final int W = 360, H = 222;
    private static final int COLS = 6, ROWS = 7, CELL = 24;

    public final int entityId;
    private final Component npcName;
    private final boolean admin;
    private List<ShopEntry> entries;
    private long vault, coins;

    private int selected = -1;
    private int qty = 1;
    private int mode = Shop.PAY_VAULT;
    private int scroll;
    private boolean pending;
    private Component msg;
    private int msgColor = TEXT;
    private long msgUntil;

    private int left, top;

    public MerchantShopScreen(Net.OpenShop m) {
        super(m.name());
        this.entityId = m.id();
        this.npcName = m.name();
        this.entries = m.entries();
        this.vault = m.vault();
        this.coins = m.coins();
        this.admin = m.admin();
        if (!entries.isEmpty()) selected = 0;
    }

    public void update(Net.ShopState s) {
        this.entries = s.entries();
        this.vault = s.vault();
        this.coins = s.coins();
        this.pending = false;
        if (selected >= entries.size()) selected = entries.isEmpty() ? -1 : entries.size() - 1;
        clampQty();
        this.msg = s.msg();
        this.msgColor = s.ok() ? GREEN : RED;
        this.msgUntil = Util.getMillis() + 4000;
    }

    private ShopEntry sel() {
        return selected >= 0 && selected < entries.size() ? entries.get(selected) : null;
    }

    private long total() {
        ShopEntry e = sel();
        return e == null ? 0 : e.price * qty;
    }

    private long have() {
        return mode == Shop.PAY_COINS ? coins : vault;
    }

    private int maxQty() {
        ShopEntry e = sel();
        if (e == null) return 1;
        int max = 64;
        if (e.stock > 0) max = Math.min(max, e.stock);
        if (e.price > 0) max = (int) Math.max(1, Math.min(max, have() / e.price));
        return max;
    }

    private void clampQty() {
        ShopEntry e = sel();
        int cap = e != null && e.stock > 0 ? Math.min(64, e.stock) : 64;
        qty = Math.max(1, Math.min(qty, cap));
    }

    @Override
    protected void init() {
        left = (width - W) / 2;
        top = (height - H) / 2;
        buttons.clear();
        int rx = left + 172;
        Btn close = button(left + W - 18, top + 5, 13, 13, Component.literal("✕"), this::onClose);
        close.accent = RED;

        Btn minus = button(rx + 50, top + 98, 18, 16, Component.literal("-"), () -> { qty--; clampQty(); });
        Btn plus = button(rx + 108, top + 98, 18, 16, Component.literal("+"), () -> { qty++; clampQty(); });
        Btn max = button(rx + 130, top + 98, 46, 16, Component.literal("MAX"), () -> qty = maxQty());
        for (Btn b : List.of(minus, plus, max)) b.enabledIf = () -> sel() != null;

        Btn vaultBtn = button(rx, top + 136, 86, 16, Component.translatable("daohangmerchant.shop.vault"), () -> { mode = Shop.PAY_VAULT; });
        vaultBtn.activeIf = () -> mode == Shop.PAY_VAULT;
        Btn coinBtn = button(rx + 90, top + 136, 86, 16, Component.translatable("daohangmerchant.shop.coins"), () -> { mode = Shop.PAY_COINS; });
        coinBtn.activeIf = () -> mode == Shop.PAY_COINS;
        coinBtn.accent = GOLD;

        Btn buy = button(rx, top + 172, 176, 22, Component.translatable("daohangmerchant.shop.buy"), this::buy);
        buy.accent = GREEN;
        buy.enabledIf = () -> {
            ShopEntry e = sel();
            return e != null && !pending && !e.soldOut() && have() >= total();
        };
    }

    private void buy() {
        ShopEntry e = sel();
        if (e == null) return;
        pending = true;
        Net.toServer(new Net.Buy(entityId, selected, qty, mode, e.price));
    }

    @Override
    public void render(GuiGraphics g, int mx, int my, float pt) {
        renderBackground(g);
        panel(g, left, top, W, H);
        header(g, left, top, W, 22);
        text(g, font, npcName, left + 9, top + 8, TEXT, 200);
        Component brand = Component.translatable("daohangmerchant.brand");
        g.drawString(font, brand, left + W - 24 - font.width(brand), top + 8, CYAN, false);

        renderGrid(g, mx, my);
        renderCheckout(g);
        renderButtons(g, mx, my);

        if (pending) {
            Component w = Component.translatable("daohangmerchant.shop.wait");
            g.drawString(font, w, left + 172 + (176 - font.width(w)) / 2, top + 160, DIM, false);
        }
        if (msg != null && Util.getMillis() < msgUntil) {
            text(g, font, msg, left + 172, top + 204, msgColor, 180);
        } else if (admin) {
            text(g, font, Component.translatable("daohangmerchant.shop.admin_hint"), left + 172, top + 204, DIM, 180);
        }

        int hover = cellAt(mx, my);
        if (hover >= 0) g.renderTooltip(font, entries.get(hover).stack, mx, my);
        super.render(g, mx, my, pt);
    }

    private int gridX() { return left + 10; }
    private int gridY() { return top + 30; }

    private int cellAt(double mx, double my) {
        int gx = gridX(), gy = gridY();
        if (mx < gx || my < gy || mx >= gx + COLS * CELL || my >= gy + ROWS * CELL) return -1;
        int c = (int) (mx - gx) / CELL, r = (int) (my - gy) / CELL;
        int i = (r + scroll) * COLS + c;
        return i < entries.size() ? i : -1;
    }

    private void renderGrid(GuiGraphics g, int mx, int my) {
        int gx = gridX(), gy = gridY();
        inset(g, gx - 3, gy - 3, COLS * CELL + 6, ROWS * CELL + 6);
        if (entries.isEmpty()) {
            wrapped(g, font, Component.translatable("daohangmerchant.shop.empty"), gx + 6, gy + 70, DIM, COLS * CELL - 12);
            return;
        }
        int hover = cellAt(mx, my);
        for (int r = 0; r < ROWS; r++) {
            for (int c = 0; c < COLS; c++) {
                int i = (r + scroll) * COLS + c;
                if (i >= entries.size()) break;
                ShopEntry e = entries.get(i);
                int x = gx + c * CELL, y = gy + r * CELL;
                int bg = i == selected ? 0xC0124A66 : i == hover ? 0x90123448 : 0x70101C2A;
                g.fill(x + 1, y + 1, x + CELL - 1, y + CELL - 1, bg);
                border(g, x + 1, y + 1, CELL - 2, CELL - 2, i == selected ? CYAN : 0x301EC8FF);
                g.renderItem(e.stack, x + 4, y + 4);
                g.renderItemDecorations(font, e.stack, x + 4, y + 4);
                if (e.soldOut()) g.fill(x + 2, y + 2, x + CELL - 2, y + CELL - 2, 0x90400010);
            }
        }
        int rows = (entries.size() + COLS - 1) / COLS;
        if (rows > ROWS) {
            int trackH = ROWS * CELL;
            int barH = Math.max(12, trackH * ROWS / rows);
            int barY = gy + (trackH - barH) * scroll / (rows - ROWS);
            g.fill(gx + COLS * CELL + 1, barY, gx + COLS * CELL + 3, barY + barH, CYAN);
        }
    }

    private void renderCheckout(GuiGraphics g) {
        int rx = left + 172, ry = top + 30;
        inset(g, rx - 3, ry - 3, 182, 60);
        ShopEntry e = sel();
        if (e == null) {
            wrapped(g, font, Component.translatable(entries.isEmpty() ? "daohangmerchant.shop.empty" : "daohangmerchant.shop.pick"), rx + 4, ry + 20, DIM, 170);
            return;
        }
        g.pose().pushPose();
        g.pose().translate(rx + 2, ry + 4, 0);
        g.pose().scale(2.0F, 2.0F, 1.0F);
        g.renderItem(e.stack, 0, 0);
        g.pose().popPose();
        text(g, font, e.stack.getHoverName(), rx + 40, ry + 4, TEXT, 134);
        g.drawString(font, Component.translatable("daohangmerchant.shop.per", e.stack.getCount()), rx + 40, ry + 16, DIM, false);
        Component price = e.price == 0 ? Component.translatable("daohangmerchant.shop.free")
                : Component.translatable("daohangmerchant.shop.price", Shop.fmt(e.price));
        g.drawString(font, price, rx + 40, ry + 28, GOLD, false);
        Component stock = e.soldOut() ? Component.translatable("daohangmerchant.shop.soldout")
                : Component.translatable("daohangmerchant.shop.stock",
                e.stock < 0 ? Component.translatable("daohangmerchant.shop.unlimited") : Component.literal(Shop.fmt(e.stock)));
        g.drawString(font, stock, rx + 40, ry + 40, e.soldOut() ? RED : DIM, false);

        g.drawString(font, Component.translatable("daohangmerchant.shop.qty"), rx, top + 102, DIM, false);
        String q = String.valueOf(qty);
        inset(g, rx + 70, top + 98, 36, 16);
        g.drawString(font, q, rx + 88 - font.width(q) / 2, top + 102, TEXT, false);

        Component tot = Component.translatable("daohangmerchant.shop.total", Shop.fmt(total()));
        g.drawString(font, tot, rx, top + 122, GOLD, false);

        Component haveC = Component.translatable(mode == Shop.PAY_COINS ? "daohangmerchant.shop.have_coins" : "daohangmerchant.shop.have_vault", Shop.fmt(have()));
        text(g, font, haveC, rx, top + 157, have() >= total() ? DIM : RED, 176);
    }

    @Override
    public boolean mouseClicked(double mx, double my, int button) {
        int i = cellAt(mx, my);
        if (i >= 0 && button == 0) {
            if (i != selected) { selected = i; qty = 1; }
            click();
            return true;
        }
        return super.mouseClicked(mx, my, button);
    }

    @Override
    public boolean mouseScrolled(double mx, double my, double delta) {
        int rows = (entries.size() + COLS - 1) / COLS;
        int maxScroll = Math.max(0, rows - ROWS);
        if (mx < left + 168) {
            scroll = Math.max(0, Math.min(maxScroll, scroll - (int) Math.signum(delta)));
            return true;
        }
        if (sel() != null) {
            qty += (int) Math.signum(delta);
            clampQty();
            return true;
        }
        return super.mouseScrolled(mx, my, delta);
    }

    @Override
    public boolean keyPressed(int key, int scan, int mods) {
        if (minecraft != null && minecraft.options.keyInventory.matches(key, scan)) {
            onClose();
            return true;
        }
        return super.keyPressed(key, scan, mods);
    }
}
