package th.cometmc.daohangmenu;

import net.minecraft.client.OptionInstance;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ConnectScreen;
import net.minecraft.client.gui.screens.OptionsScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.client.multiplayer.ServerData;
import net.minecraft.client.multiplayer.resolver.ServerAddress;
import net.minecraft.client.renderer.texture.AbstractTexture;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraftforge.client.gui.ModListScreen;
import net.minecraftforge.fml.loading.FMLPaths;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * หน้าเมนูหลัก DAOHANG: วาดภาพพื้นหลังเต็มจอ (ตัดขอบให้พอดีทุกขนาดจอ)
 * แล้ววางพื้นที่กดทับปุ่มที่วาดไว้ในภาพ
 */
public class DaohangTitleScreen extends Screen {
    private static final ResourceLocation BG = new ResourceLocation(DaohangMenu.MODID, "textures/gui/title_bg.png");
    private static final int IMG_W = 1376;
    private static final int IMG_H = 768;
    private static final String DEFAULT_SERVER = "play.mcsv.me:11827";

    private record Hotspot(String id, int x1, int y1, int x2, int y2) {}

    // พิกัดในภาพต้นฉบับ (1376x768)
    private static final Hotspot[] HOTSPOTS = {
        new Hotspot("play", 495, 455, 770, 615),
        new Hotspot("singleplayer", 775, 465, 1105, 645),
        new Hotspot("mods", 1140, 530, 1250, 690),
        new Hotspot("music", 1050, 40, 1140, 145),
        new Hotspot("settings", 1145, 40, 1245, 145),
        new Hotspot("quit", 1250, 40, 1345, 145)
    };

    private boolean filterApplied = false;
    private double lastMusicVolume = 1.0;
    private String server = DEFAULT_SERVER;

    @Override
    protected void init() {
        super.init();
        this.server = serverAddress();
    }

    public DaohangTitleScreen() {
        super(Component.literal("Daohang"));
    }

    @Override
    public boolean shouldCloseOnEsc() {
        return false;
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    private double scale() {
        return Math.max(this.width / (double) IMG_W, this.height / (double) IMG_H);
    }

    private double offsetX() {
        return (this.width - IMG_W * scale()) / 2.0;
    }

    private double offsetY() {
        return (this.height - IMG_H * scale()) / 2.0;
    }

    private int[] toScreen(Hotspot h) {
        double s = scale();
        return new int[] {
            (int) Math.round(offsetX() + h.x1() * s), (int) Math.round(offsetY() + h.y1() * s),
            (int) Math.round(offsetX() + h.x2() * s), (int) Math.round(offsetY() + h.y2() * s)
        };
    }

    private Hotspot hotspotAt(double mouseX, double mouseY) {
        double s = scale();
        double ix = (mouseX - offsetX()) / s;
        double iy = (mouseY - offsetY()) / s;
        for (Hotspot h : HOTSPOTS) {
            if (ix >= h.x1() && ix <= h.x2() && iy >= h.y1() && iy <= h.y2()) return h;
        }
        return null;
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        if (!filterApplied && this.minecraft != null) {
            // ให้ภาพเนียนตอนขยาย (ไม่เป็นพิกเซลแตก)
            AbstractTexture texture = this.minecraft.getTextureManager().getTexture(BG);
            texture.setFilter(true, false);
            filterApplied = true;
        }
        g.fill(0, 0, this.width, this.height, 0xFF05070E);
        double s = scale();
        int x = (int) Math.floor(offsetX());
        int y = (int) Math.floor(offsetY());
        int w = (int) Math.ceil(IMG_W * s) + 1;
        int h = (int) Math.ceil(IMG_H * s) + 1;
        g.blit(BG, x, y, w, h, 0.0F, 0.0F, IMG_W, IMG_H, IMG_W, IMG_H);

        Hotspot hover = hotspotAt(mouseX, mouseY);
        if (hover != null) {
            int[] r = toScreen(hover);
            g.fill(r[0], r[1], r[2], r[3], 0x22FFFFFF);
        }

        if (musicOff()) {
            int[] r = toScreen(HOTSPOTS[3]);
            String off = "OFF";
            g.drawString(this.font, off, (r[0] + r[2]) / 2 - this.font.width(off) / 2, r[3] + 2, 0xFFFF6B6B, true);
        }

        String info = "Minecraft 1.20.1  |  " + this.server;
        g.drawString(this.font, info, 4, this.height - 12, 0x99FFFFFF, true);
        super.render(g, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button == 0) {
            Hotspot h = hotspotAt(mouseX, mouseY);
            if (h != null && this.minecraft != null) {
                this.minecraft.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.0F));
                activate(h.id());
                return true;
            }
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    private void activate(String id) {
        switch (id) {
            case "play" -> {
                String addr = serverAddress();
                this.server = addr;
                ServerData data = new ServerData("Daohang", addr, false);
                ConnectScreen.startConnecting(this, this.minecraft, ServerAddress.parseString(addr), data, false);
            }
            case "singleplayer" -> this.minecraft.setScreen(new SelectWorldScreen(this));
            case "mods" -> this.minecraft.setScreen(new ModListScreen(this));
            case "settings" -> this.minecraft.setScreen(new OptionsScreen(this, this.minecraft.options));
            case "music" -> toggleMusic();
            case "quit" -> this.minecraft.stop();
            default -> {}
        }
    }

    private boolean musicOff() {
        return this.minecraft != null && this.minecraft.options.getSoundSourceOptionInstance(SoundSource.MUSIC).get() <= 0.0;
    }

    private void toggleMusic() {
        OptionInstance<Double> music = this.minecraft.options.getSoundSourceOptionInstance(SoundSource.MUSIC);
        double current = music.get();
        if (current > 0.0) {
            lastMusicVolume = current;
            music.set(0.0);
        } else {
            music.set(lastMusicVolume > 0.0 ? lastMusicVolume : 1.0);
        }
        this.minecraft.options.save();
    }

    /** อ่าน IP เซิร์ฟจาก config/daohangmenu-server.txt (แอดมินแก้ได้) */
    private static String serverAddress() {
        try {
            Path file = FMLPaths.CONFIGDIR.get().resolve("daohangmenu-server.txt");
            if (Files.exists(file)) {
                for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                    String t = line.trim();
                    if (!t.isEmpty() && !t.startsWith("#")) return t;
                }
            } else {
                Files.writeString(file, "# IP เซิร์ฟเวอร์ที่ปุ่ม PLAY จะพาเข้า\n" + DEFAULT_SERVER + "\n", StandardCharsets.UTF_8);
            }
        } catch (Exception ignored) {
        }
        return DEFAULT_SERVER;
    }
}
