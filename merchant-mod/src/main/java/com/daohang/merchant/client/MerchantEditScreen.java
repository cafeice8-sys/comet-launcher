package com.daohang.merchant.client;

import com.daohang.merchant.DaohangMerchant;
import com.daohang.merchant.MerchantEntity;
import com.daohang.merchant.Net;
import com.daohang.merchant.ServerSkins;
import com.daohang.merchant.Shop;
import com.daohang.merchant.ShopEntry;
import com.daohang.merchant.SkinFiles;
import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.Util;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.inventory.InventoryScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.fml.loading.FMLPaths;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;

/** Admin editor (Shift + right-click): shop items/prices and the NPC's name, skin and arm model. */
public class MerchantEditScreen extends HoloScreen {
    private static final int W = 380, H = 238;
    private static final int TAB_SHOP = 0, TAB_LOOK = 1;
    private static final int LIST_ROWS = 5, ROW_H = 18;
    private static final int SKIN_ROW_H = 20, SKIN_ROWS = 9;

    public final int entityId;
    private List<ShopEntry> entries;
    private int tab = TAB_SHOP;
    private int selected = -1;
    private int listScroll;

    private String nameVal;
    private String currentSkin;
    private String selHash;
    private boolean selSlim;
    private LocalSkin selLocal;
    private final List<SkinRow> skinRows = new ArrayList<>();
    private int skinScroll;

    private String priceVal = "", stockVal = "", countVal = "";
    private EditBox nameBox, priceBox, stockBox, countBox;
    private long removeArmedUntil;
    private Component msg;
    private int msgColor = TEXT;
    private long msgUntil;

    private int left, top;

    private static final class LocalSkin {
        final Path path;
        final String name;
        byte[] bytes;
        String hash;
        ClientSkins.Tex tex;
        boolean tried, bad;

        LocalSkin(Path path) {
            this.path = path;
            String f = path.getFileName().toString();
            this.name = f.toLowerCase(Locale.ROOT).endsWith(".png") ? f.substring(0, f.length() - 4) : f;
        }

        void load() {
            if (tried) return;
            tried = true;
            try {
                if (Files.size(path) > SkinFiles.MAX_BYTES) { bad = true; return; }
                bytes = Files.readAllBytes(path);
                hash = SkinFiles.sha256(bytes);
                tex = ClientSkins.register(hash, bytes);
                bad = tex == null;
            } catch (IOException e) {
                bad = true;
            }
        }
    }

    private record SkinRow(Component label, String hash, LocalSkin local) {}

    public MerchantEditScreen(Net.OpenEditor m) {
        super(Component.translatable("daohangmerchant.edit.title"));
        this.entityId = m.id();
        this.entries = m.entries();
        this.nameVal = m.name();
        this.currentSkin = m.skin();
        this.selHash = m.skin();
        this.selSlim = m.slim();
        if (!entries.isEmpty()) select(0);
        scanSkins();
        pushPreview();
    }

    // ---------------------------------------------------------------- data

    public void updateEntries(List<ShopEntry> list, int select) {
        this.entries = list;
        select(select);
    }

    private ShopEntry sel() {
        return selected >= 0 && selected < entries.size() ? entries.get(selected) : null;
    }

    private void select(int i) {
        selected = i >= 0 && i < entries.size() ? i : -1;
        ShopEntry e = sel();
        if (e != null) {
            priceVal = String.valueOf(e.price);
            stockVal = String.valueOf(e.stock);
            countVal = String.valueOf(e.stack.getCount());
            if (priceBox != null) { priceBox.setValue(priceVal); stockBox.setValue(stockVal); countBox.setValue(countVal); }
            if (selected < listScroll) listScroll = selected;
            if (selected >= listScroll + LIST_ROWS) listScroll = selected - LIST_ROWS + 1;
        }
    }

    private static Path ownSkinDir() {
        return FMLPaths.GAMEDIR.get().resolve(DaohangMerchant.MODID).resolve("skins");
    }

    private static List<Path> skinDirs() {
        List<Path> dirs = new ArrayList<>();
        String root = System.getProperty("magicskin.skinstorage.rootDir");
        Path ms = root != null && !root.isBlank() ? Path.of(root) : FMLPaths.GAMEDIR.get().resolve("magicskin");
        dirs.add(ms.resolve("wardrobe"));
        dirs.add(ownSkinDir());
        return dirs;
    }

    private void scanSkins() {
        skinRows.clear();
        skinRows.add(new SkinRow(Component.translatable("daohangmerchant.edit.default_skin"), "", null));
        if (!currentSkin.isEmpty()) skinRows.add(new SkinRow(Component.translatable("daohangmerchant.edit.current_skin"), currentSkin, null));
        List<Path> files = new ArrayList<>();
        for (Path d : skinDirs()) {
            if (!Files.isDirectory(d)) continue;
            try (Stream<Path> s = Files.list(d)) {
                s.filter(p -> p.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".png") && Files.isRegularFile(p)).forEach(files::add);
            } catch (IOException ignored) {
            }
        }
        files.sort(Comparator.comparingLong((Path p) -> {
            try { return Files.getLastModifiedTime(p).toMillis(); } catch (IOException e) { return 0L; }
        }).reversed());
        for (Path p : files) {
            LocalSkin ls = new LocalSkin(p);
            skinRows.add(new SkinRow(Component.literal(ls.name), null, ls));
        }
    }

    private void pushPreview() {
        ClientSkins.PREVIEW.put(entityId, new ClientSkins.Preview(selHash, selSlim));
    }

    private void toast(Component c, int color) {
        msg = c;
        msgColor = color;
        msgUntil = Util.getMillis() + 4000;
    }

    // ---------------------------------------------------------------- layout

    @Override
    protected void init() {
        left = (width - W) / 2;
        top = (height - H) / 2;
        buttons.clear();

        Btn close = button(left + W - 18, top + 5, 13, 13, Component.literal("✕"), this::onClose);
        close.accent = RED;
        Btn tShop = button(left + 120, top + 4, 70, 15, Component.translatable("daohangmerchant.edit.tab_shop"), () -> tab = TAB_SHOP);
        tShop.activeIf = () -> tab == TAB_SHOP;
        Btn tLook = button(left + 194, top + 4, 80, 15, Component.translatable("daohangmerchant.edit.tab_look"), () -> tab = TAB_LOOK);
        tLook.activeIf = () -> tab == TAB_LOOK;

        // shop tab
        int rx = left + 222;
        priceBox = box(rx, top + 62, 144, priceVal, s -> priceVal = s, "\\d{0,10}");
        stockBox = box(rx, top + 92, 144, stockVal, s -> stockVal = s, "-?\\d{0,7}");
        countBox = box(rx, top + 122, 144, countVal, s -> countVal = s, "\\d{0,2}");
        Btn apply = button(rx, top + 142, 144, 16, Component.translatable("daohangmerchant.edit.apply"), this::applyEntry);
        apply.accent = GREEN;
        Btn up = button(rx, top + 162, 30, 16, Component.literal("▲"), () -> move(-1));
        Btn down = button(rx + 34, top + 162, 30, 16, Component.literal("▼"), () -> move(1));
        Btn del = button(rx + 68, top + 162, 76, 16, Component.translatable("daohangmerchant.edit.delete"), this::removeEntry);
        del.accent = RED;
        for (Btn b : List.of(apply, up, down, del)) {
            b.visibleIf = () -> tab == TAB_SHOP && sel() != null;
        }

        // look tab
        int mx = left + 118;
        nameBox = box(mx + 1, top + 44, 134, nameVal, s -> nameVal = s, null);
        nameBox.setMaxLength(40);
        Btn wide = button(mx, top + 78, 66, 16, Component.translatable("daohangmerchant.edit.wide"), () -> { selSlim = false; pushPreview(); });
        wide.activeIf = () -> !selSlim;
        Btn slim = button(mx + 70, top + 78, 66, 16, Component.translatable("daohangmerchant.edit.slim"), () -> { selSlim = true; pushPreview(); });
        slim.activeIf = () -> selSlim;
        Btn folder = button(mx, top + 102, 136, 16, Component.translatable("daohangmerchant.edit.folder"), this::openFolder);
        Btn save = button(mx, top + 184, 136, 20, Component.translatable("daohangmerchant.edit.save"), this::saveLook);
        save.accent = GREEN;
        Btn remove = button(mx, top + 210, 136, 16, Component.translatable("daohangmerchant.edit.remove"), this::removeNpc);
        remove.accent = RED;
        for (Btn b : List.of(wide, slim, folder, save, remove)) b.visibleIf = () -> tab == TAB_LOOK;
        remove.label = Component.translatable("daohangmerchant.edit.remove");
    }

    private EditBox box(int x, int y, int w, String value, java.util.function.Consumer<String> responder, String pattern) {
        EditBox b = new EditBox(font, x, y, w, 14, Component.empty());
        b.setMaxLength(40);
        if (pattern != null) b.setFilter(s -> s.matches(pattern));
        b.setValue(value);
        b.setResponder(responder);
        addRenderableWidget(b);
        return b;
    }

    private void syncWidgets() {
        boolean shop = tab == TAB_SHOP && sel() != null;
        for (EditBox b : List.of(priceBox, stockBox, countBox)) {
            b.setVisible(shop);
            if (!shop && b.isFocused()) b.setFocused(false);
        }
        nameBox.setVisible(tab == TAB_LOOK);
        if (tab != TAB_LOOK && nameBox.isFocused()) nameBox.setFocused(false);
    }

    // ---------------------------------------------------------------- actions

    private static long parseLong(String s, long def) {
        try { return s.isBlank() ? def : Long.parseLong(s.trim()); } catch (NumberFormatException e) { return def; }
    }

    private void applyEntry() {
        ShopEntry e = sel();
        if (e == null) return;
        long price = Math.min(parseLong(priceVal, 0), ShopEntry.MAX_PRICE);
        int stock = (int) Math.max(-1, Math.min(parseLong(stockVal, -1), 1_000_000));
        int count = (int) Math.max(1, Math.min(parseLong(countVal, 1), 64));
        Net.toServer(new Net.EditEntry(entityId, Net.OP_UPDATE, selected, ItemStack.EMPTY, price, stock, count));
    }

    private void move(int dir) {
        if (sel() == null) return;
        Net.toServer(new Net.EditEntry(entityId, Net.OP_MOVE, selected, ItemStack.EMPTY, 0, 0, dir));
    }

    private void removeEntry() {
        if (sel() == null) return;
        Net.toServer(new Net.EditEntry(entityId, Net.OP_REMOVE, selected, ItemStack.EMPTY, 0, 0, 0));
    }

    private void addFromInventory(int slot) {
        if (minecraft == null || minecraft.player == null) return;
        ItemStack s = minecraft.player.getInventory().getItem(slot);
        if (s.isEmpty()) return;
        Net.toServer(new Net.EditEntry(entityId, Net.OP_ADD, -1, s.copy(), 100, -1, s.getCount()));
    }

    private void openFolder() {
        try {
            Files.createDirectories(ownSkinDir());
        } catch (IOException ignored) {
        }
        Util.getPlatform().openFile(ownSkinDir().toFile());
    }

    private void saveLook() {
        String hash = selHash == null ? "" : selHash;
        if (selLocal != null && selLocal.bytes != null && hash.equals(selLocal.hash) && !hash.equals(currentSkin)) {
            byte[] b = selLocal.bytes;
            Net.toServer(new Net.UploadStart(hash, b.length));
            for (int off = 0; off < b.length; off += ServerSkins.UP_CHUNK) {
                int n = Math.min(ServerSkins.UP_CHUNK, b.length - off);
                byte[] part = new byte[n];
                System.arraycopy(b, off, part, 0, n);
                Net.toServer(new Net.UploadChunk(hash, part));
            }
            toast(Component.translatable("daohangmerchant.edit.uploading"), DIM);
        }
        Net.toServer(new Net.SaveLook(entityId, nameVal == null ? "" : nameVal, hash, selSlim));
        if (!hash.equals(currentSkin)) {
            currentSkin = hash;
            scanSkins();
        }
    }

    private void removeNpc() {
        long now = Util.getMillis();
        if (now < removeArmedUntil) {
            Net.toServer(new Net.RemoveNpc(entityId));
            onClose();
            return;
        }
        removeArmedUntil = now + 3000;
        toast(Component.translatable("daohangmerchant.edit.remove_confirm"), RED);
    }

    private void pickSkin(SkinRow row) {
        if (row.local() != null) {
            LocalSkin ls = row.local();
            ls.load();
            if (ls.bad) {
                toast(Component.translatable("daohangmerchant.edit.bad_file"), RED);
                return;
            }
            selLocal = ls;
            selHash = ls.hash;
            selSlim = ls.tex.slim();
        } else {
            selLocal = null;
            selHash = row.hash();
            if (!row.hash().isEmpty()) {
                ClientSkins.Tex t = ClientSkins.get(row.hash());
                if (t != null) selSlim = t.slim();
            }
        }
        pushPreview();
    }

    @Override
    public void onFilesDrop(List<Path> paths) {
        int added = 0;
        Path firstCopy = null;
        try {
            Files.createDirectories(ownSkinDir());
        } catch (IOException e) {
            return;
        }
        for (Path p : paths) {
            if (!p.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".png")) continue;
            try {
                if (Files.size(p) > SkinFiles.MAX_BYTES) continue;
                byte[] b = Files.readAllBytes(p);
                if (SkinFiles.validate(b) != null) continue;
                String base = p.getFileName().toString();
                base = base.substring(0, base.length() - 4).replaceAll("[\\\\/:*?\"<>|]", "_");
                Path dest = ownSkinDir().resolve(base + ".png");
                for (int i = 2; Files.exists(dest); i++) dest = ownSkinDir().resolve(base + "-" + i + ".png");
                Files.write(dest, b);
                if (firstCopy == null) firstCopy = dest;
                added++;
            } catch (IOException ignored) {
            }
        }
        if (added == 0) {
            toast(Component.translatable("daohangmerchant.edit.bad_file"), RED);
            return;
        }
        tab = TAB_LOOK;
        scanSkins();
        for (int i = 0; i < skinRows.size(); i++) {
            SkinRow r = skinRows.get(i);
            if (r.local() != null && r.local().path.equals(firstCopy)) {
                pickSkin(r);
                skinScroll = Math.max(0, Math.min(i, skinRows.size() - SKIN_ROWS));
                break;
            }
        }
        toast(Component.translatable("daohangmerchant.edit.imported", added), GREEN);
    }

    @Override
    public void removed() {
        ClientSkins.PREVIEW.remove(entityId);
        super.removed();
    }

    // ---------------------------------------------------------------- render

    @Override
    public void render(GuiGraphics g, int mx, int my, float pt) {
        syncWidgets();
        renderBackground(g);
        panel(g, left, top, W, H);
        header(g, left, top, W, 22);
        g.drawString(font, title, left + 9, top + 8, TEXT, false);
        if (tab == TAB_SHOP) renderShopTab(g, mx, my);
        else renderLookTab(g, mx, my);
        renderButtons(g, mx, my);
        if (msg != null && Util.getMillis() < msgUntil) {
            Component m = msg;
            int x = left + (W - font.width(m)) / 2;
            g.fill(x - 4, top + H + 3, x + font.width(m) + 4, top + H + 15, 0xD0060C16);
            g.drawString(font, m, x, top + H + 5, msgColor, false);
        }
        super.render(g, mx, my, pt);
        if (tab == TAB_SHOP) {
            ItemStack hover = hoveredStack(mx, my);
            if (!hover.isEmpty()) g.renderTooltip(font, hover, mx, my);
        }
    }

    private int listX() { return left + 10; }
    private int listY() { return top + 30; }
    private int invX() { return left + 10; }
    private int invY() { return top + 142; }

    private int listRowAt(double mx, double my) {
        if (mx < listX() || mx >= listX() + 200 || my < listY() || my >= listY() + LIST_ROWS * ROW_H) return -1;
        int i = listScroll + (int) (my - listY()) / ROW_H;
        return i < entries.size() ? i : -1;
    }

    private int invSlotAt(double mx, double my) {
        int x0 = invX(), y0 = invY();
        if (mx < x0 || mx >= x0 + 9 * 18) return -1;
        int c = (int) (mx - x0) / 18;
        if (my >= y0 && my < y0 + 3 * 18) return 9 + ((int) (my - y0) / 18) * 9 + c;
        int hy = y0 + 3 * 18 + 4;
        if (my >= hy && my < hy + 18) return c;
        return -1;
    }

    private ItemStack hoveredStack(double mx, double my) {
        int r = listRowAt(mx, my);
        if (r >= 0) return entries.get(r).stack;
        int s = invSlotAt(mx, my);
        if (s >= 0 && minecraft != null && minecraft.player != null) return minecraft.player.getInventory().getItem(s);
        return ItemStack.EMPTY;
    }

    private void renderShopTab(GuiGraphics g, int mx, int my) {
        int lx = listX(), ly = listY();
        inset(g, lx - 2, ly - 2, 204, LIST_ROWS * ROW_H + 4);
        if (entries.isEmpty()) {
            g.drawString(font, Component.translatable("daohangmerchant.edit.none"), lx + 6, ly + 36, DIM, false);
        }
        int hover = listRowAt(mx, my);
        for (int r = 0; r < LIST_ROWS; r++) {
            int i = listScroll + r;
            if (i >= entries.size()) break;
            ShopEntry e = entries.get(i);
            int y = ly + r * ROW_H;
            int bg = i == selected ? 0xC0124A66 : i == hover ? 0x80123448 : 0;
            if (bg != 0) g.fill(lx, y, lx + 200, y + ROW_H, bg);
            g.renderItem(e.stack, lx + 2, y + 1);
            g.renderItemDecorations(font, e.stack, lx + 2, y + 1);
            String price = Shop.fmt(e.price) + " UCR";
            int pw = font.width(price);
            text(g, font, e.stack.getHoverName(), lx + 22, y + 5, TEXT, 196 - 26 - pw);
            g.drawString(font, price, lx + 198 - pw, y + 5, GOLD, false);
        }
        if (entries.size() > LIST_ROWS) {
            int track = LIST_ROWS * ROW_H;
            int barH = Math.max(10, track * LIST_ROWS / entries.size());
            int barY = ly + (track - barH) * listScroll / (entries.size() - LIST_ROWS);
            g.fill(lx + 201, barY, lx + 203, barY + barH, CYAN);
        }

        // editor panel
        int rx = left + 222;
        inset(g, rx - 4, top + 26, 152, 158);
        ShopEntry e = sel();
        if (e == null) {
            wrapped(g, font, Component.translatable("daohangmerchant.edit.select"), rx, top + 40, DIM, 140);
        } else {
            g.renderItem(e.stack, rx, top + 31);
            text(g, font, e.stack.getHoverName(), rx + 20, top + 35, TEXT, 124);
            g.drawString(font, Component.translatable("daohangmerchant.edit.price"), rx, top + 52, DIM, false);
            g.drawString(font, Component.translatable("daohangmerchant.edit.stock"), rx, top + 82, DIM, false);
            g.drawString(font, Component.translatable("daohangmerchant.edit.count"), rx, top + 112, DIM, false);
        }

        // inventory picker
        g.drawString(font, Component.translatable("daohangmerchant.edit.add_hint"), invX(), invY() - 11, CYAN, false);
        int x0 = invX(), y0 = invY();
        int hs = invSlotAt(mx, my);
        if (minecraft != null && minecraft.player != null) {
            for (int slot = 0; slot < 36; slot++) {
                int col = slot % 9;
                int x = x0 + col * 18;
                int y = slot < 9 ? y0 + 3 * 18 + 4 : y0 + ((slot - 9) / 9) * 18;
                g.fill(x, y, x + 17, y + 17, slot == hs ? 0xA0124A66 : 0x80101C2A);
                border(g, x, y, 17, 17, 0x401EC8FF);
                ItemStack s = minecraft.player.getInventory().getItem(slot);
                if (!s.isEmpty()) {
                    g.renderItem(s, x + 1, y + 1);
                    g.renderItemDecorations(font, s, x + 1, y + 1);
                }
            }
        }
    }

    private void renderLookTab(GuiGraphics g, int mx, int my) {
        // preview
        int px = left + 10, py = top + 28;
        inset(g, px, py, 100, 200);
        if (minecraft != null && minecraft.level != null) {
            Entity ent = minecraft.level.getEntity(entityId);
            if (ent instanceof MerchantEntity m) {
                int cx = px + 50, cy = py + 178;
                ClientSkins.suppressName = true;
                try {
                    InventoryScreen.renderEntityInInventoryFollowsMouse(g, cx, cy, 72, cx - mx, cy - 120 - my, m);
                } finally {
                    ClientSkins.suppressName = false;
                }
            }
        }

        int midX = left + 118;
        g.drawString(font, Component.translatable("daohangmerchant.edit.name"), midX, top + 32, DIM, false);
        g.drawString(font, Component.translatable("daohangmerchant.edit.model"), midX, top + 66, DIM, false);
        wrapped(g, font, Component.translatable("daohangmerchant.edit.drop"), midX, top + 126, CYAN, 136);

        // skin list
        int sx = left + 262, sy = top + 40;
        g.drawString(font, Component.translatable("daohangmerchant.edit.skins"), sx, top + 28, CYAN, false);
        inset(g, sx - 2, sy - 2, 112, SKIN_ROWS * SKIN_ROW_H + 4);
        int loads = 0;
        for (int r = 0; r < SKIN_ROWS; r++) {
            int i = skinScroll + r;
            if (i >= skinRows.size()) break;
            SkinRow row = skinRows.get(i);
            int y = sy + r * SKIN_ROW_H;
            boolean chosen = row.local() != null ? row.local() == selLocal : (selLocal == null && row.hash().equals(selHash));
            boolean hov = mx >= sx && mx < sx + 108 && my >= y && my < y + SKIN_ROW_H;
            if (chosen || hov) g.fill(sx, y, sx + 108, y + SKIN_ROW_H, chosen ? 0xC0124A66 : 0x80123448);
            ClientSkins.Tex tex = null;
            if (row.local() != null) {
                if (!row.local().tried && loads < 2) { row.local().load(); loads++; }
                tex = row.local().tex;
            } else if (!row.hash().isEmpty()) {
                tex = ClientSkins.get(row.hash());
            }
            drawFace(g, tex, sx + 2, y + 2);
            int color = row.local() != null && row.local().bad ? RED : TEXT;
            text(g, font, row.label(), sx + 22, y + 6, color, 84);
        }
        if (skinRows.size() > SKIN_ROWS) {
            int track = SKIN_ROWS * SKIN_ROW_H;
            int barH = Math.max(10, track * SKIN_ROWS / skinRows.size());
            int barY = sy + (track - barH) * skinScroll / (skinRows.size() - SKIN_ROWS);
            g.fill(sx + 109, barY, sx + 111, barY + barH, CYAN);
        }
    }

    private void drawFace(GuiGraphics g, ClientSkins.Tex tex, int x, int y) {
        if (tex == null) {
            g.fill(x, y, x + 16, y + 16, 0xFF243444);
            border(g, x, y, 16, 16, 0x601EC8FF);
            return;
        }
        int s = tex.w() / 64;
        RenderSystem.enableBlend();
        g.blit(tex.rl(), x, y, 16, 16, 8 * s, 8 * s, 8 * s, 8 * s, tex.w(), tex.h());
        g.blit(tex.rl(), x, y, 16, 16, 40 * s, 8 * s, 8 * s, 8 * s, tex.w(), tex.h());
        RenderSystem.disableBlend();
    }

    // ---------------------------------------------------------------- input

    @Override
    public boolean mouseClicked(double mx, double my, int button) {
        if (button == 0) {
            if (tab == TAB_SHOP) {
                int r = listRowAt(mx, my);
                if (r >= 0) { select(r); click(); return true; }
                int s = invSlotAt(mx, my);
                if (s >= 0) { addFromInventory(s); click(); return true; }
            } else {
                int sx = left + 262, sy = top + 40;
                if (mx >= sx && mx < sx + 108 && my >= sy && my < sy + SKIN_ROWS * SKIN_ROW_H) {
                    int i = skinScroll + (int) (my - sy) / SKIN_ROW_H;
                    if (i < skinRows.size()) { pickSkin(skinRows.get(i)); click(); return true; }
                }
            }
        }
        return super.mouseClicked(mx, my, button);
    }

    @Override
    public boolean mouseScrolled(double mx, double my, double delta) {
        int d = -(int) Math.signum(delta);
        if (tab == TAB_SHOP) {
            listScroll = Math.max(0, Math.min(Math.max(0, entries.size() - LIST_ROWS), listScroll + d));
        } else {
            skinScroll = Math.max(0, Math.min(Math.max(0, skinRows.size() - SKIN_ROWS), skinScroll + d));
        }
        return true;
    }
}
