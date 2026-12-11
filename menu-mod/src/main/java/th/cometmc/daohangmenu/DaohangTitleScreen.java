package th.cometmc.daohangmenu;

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.BufferUploader;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.Tesselator;
import com.mojang.blaze3d.vertex.VertexFormat;
import net.minecraft.client.OptionInstance;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.ConfirmScreen;
import net.minecraft.client.gui.screens.ConnectScreen;
import net.minecraft.client.gui.screens.OptionsScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.client.multiplayer.ServerData;
import net.minecraft.client.multiplayer.resolver.ServerAddress;
import net.minecraft.client.renderer.GameRenderer;
import net.minecraft.client.renderer.texture.AbstractTexture;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraftforge.client.gui.ModListScreen;
import net.minecraftforge.fml.ModList;
import net.minecraftforge.fml.loading.FMLPaths;
import org.joml.Matrix4f;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * หน้าเมนูหลัก DAOHANG (ตามดีไซน์ daohang_main_menu_ui.html)
 * - ท้องฟ้ากลางคืน ดาวกระพริบ ฝุ่นดาว ดาวหางพุ่ง วาดสดทุกเฟรม
 * - การ์ด PLAY / SINGLEPLAYER / MODS เลื่อน+เรืองแสงเมื่อชี้ มีแสงกวาด และประกายดาว
 * - ปุ่ม MUSIC / SETTINGS / QUIT มุมขวาบน
 * ทุกอย่างวางในพิกัดดีไซน์ 1920x1080 แล้วย่อขยายตามความสูงจอ
 */
public class DaohangTitleScreen extends Screen {
    // ไม่ฝัง IP ไว้ในมอด (กันคนแกะไฟล์เห็น) — Comet Launcher จะเขียน config/daohangmenu-server.txt ให้ตอนเปิดเกม
    private static final String DEFAULT_SERVER = "";
    private static final float DH = 1080f;

    private static ResourceLocation tex(String name) {
        return new ResourceLocation(DaohangMenu.MODID, "textures/gui/menu/" + name + ".png");
    }

    private static final ResourceLocation SKY = tex("sky");
    private static final ResourceLocation MOUNTAINS = tex("mountains");
    private static final ResourceLocation VIGNETTE = tex("vignette");
    private static final ResourceLocation DISC = tex("disc");
    private static final ResourceLocation LOGO = tex("logo");
    private static final ResourceLocation LOGO_HEAD = tex("logo_head");
    private static final ResourceLocation FOOTER = tex("footer");
    private static final ResourceLocation GLYPHS = tex("glyphs");
    private static final ResourceLocation MUSIC_OFF = tex("hud_music_off");
    private static final ResourceLocation MUSIC_OFF_H = tex("hud_music_offh");
    private static final ResourceLocation MUSIC_ON = tex("hud_music_on");
    private static final ResourceLocation MUSIC_ON_H = tex("hud_music_onh");

    private enum Anchor { LEFT, RIGHT }

    /** ปุ่มหนึ่งปุ่มบนหน้าเมนู */
    private static final class Item {
        final String id;
        final float[] clip;
        final float[] box;
        final Anchor anchor;
        final boolean card;
        final boolean gold;
        final ResourceLocation normal;
        final ResourceLocation hover;
        float t;            // 0..1 สถานะชี้ (นุ่มนวล)
        boolean hovered;
        float sweepTime = -1f; // วินาทีตั้งแต่เริ่มแสงกวาด

        Item(String id, float[] clip, float[] box, Anchor anchor, boolean card, boolean gold, String texName) {
            this.id = id;
            this.clip = clip;
            this.box = box;
            this.anchor = anchor;
            this.card = card;
            this.gold = gold;
            this.normal = texName == null ? null : tex(texName + "_n");
            this.hover = texName == null ? null : tex(texName + "_h");
        }

        float shift() {
            return card ? (gold ? 16f : 14f) : 0f;
        }
    }

    private final Item play = new Item("play", MenuLayout.CARD_PLAY, MenuLayout.CARD_PLAY_BOX, Anchor.LEFT, true, true, "card_play");
    private final Item single = new Item("singleplayer", MenuLayout.CARD_SINGLE, MenuLayout.CARD_SINGLE_BOX, Anchor.LEFT, true, false, "card_single");
    private final Item mods = new Item("mods", MenuLayout.CARD_MODS, MenuLayout.CARD_MODS_BOX, Anchor.LEFT, true, false, "card_mods");
    private final Item music = new Item("music", MenuLayout.HUD_MUSIC, MenuLayout.HUD_MUSIC_BOX, Anchor.RIGHT, false, false, null);
    private final Item settings = new Item("settings", MenuLayout.HUD_SETTINGS, MenuLayout.HUD_SETTINGS_BOX, Anchor.RIGHT, false, false, "hud_settings");
    private final Item quit = new Item("quit", MenuLayout.HUD_QUIT, MenuLayout.HUD_QUIT_BOX, Anchor.RIGHT, false, true, "hud_quit");
    private final Item[] items = {play, single, mods, music, settings, quit};

    // ---------- ฉากท้องฟ้า ----------
    private static final class Star { float x, y, r, base, speed, phase; int color; }
    private static final class Particle { float x, y, vx, vy, size, alpha; int color; }
    private static final class Comet { float x, y, vx, vy, length, radius, life, maxLife; boolean gold; }
    private static final class Spark { float x, y, vx, vy, size, alpha; int color; }

    private final Random rnd = new Random();
    private final List<Star> stars = new ArrayList<>();
    private final List<Particle> particles = new ArrayList<>();
    private final List<Comet> comets = new ArrayList<>();
    private final List<Spark> sparks = new ArrayList<>();
    private float skyW = -1f;
    private float spawnTimer = 0f;
    private float clock = 0f;
    private long lastNanos = 0L;
    private boolean texturesReady = false;

    private double lastMusicVolume = 1.0;
    private String server = DEFAULT_SERVER;
    private int modCount = 0;

    public DaohangTitleScreen() {
        super(Component.literal("Daohang"));
    }

    @Override
    protected void init() {
        super.init();
        this.server = serverAddress();
        try {
            this.modCount = ModList.get().getMods().size();
        } catch (Exception e) {
            this.modCount = 0;
        }
        if (comets.isEmpty()) spawnComet(true, designWidth());
    }

    @Override
    public boolean shouldCloseOnEsc() {
        return false;
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    // ---------- พิกัด ----------
    private float k() {
        return this.height / DH;
    }

    private float designWidth() {
        return this.width / k();
    }

    private float ax(Item it, float x, float w) {
        return it.anchor == Anchor.RIGHT ? w - (1920f - x) : x;
    }

    private boolean inside(Item it, float mx, float my, float w) {
        float x = ax(it, it.box[0], w);
        float right = x + it.box[2] + (it.card ? it.shift() : 0f);
        return mx >= x && mx <= right && my >= it.box[1] && my <= it.box[1] + it.box[3];
    }

    private Item itemAt(float mx, float my, float w) {
        for (Item it : items) {
            if (inside(it, mx, my, w)) return it;
        }
        return null;
    }

    // ---------- ฉาก ----------
    private static int rgb(String hex) {
        return Integer.parseInt(hex.substring(1), 16);
    }

    private void createStars(float w) {
        stars.clear();
        particles.clear();
        int count = (int) (w * DH / 4800f);
        for (int i = 0; i < count; i++) {
            Star s = new Star();
            s.x = rnd.nextFloat() * w;
            s.y = rnd.nextFloat() * DH * 0.88f;
            s.r = rnd.nextFloat() * 1.45f + 0.25f;
            s.base = rnd.nextFloat() * 0.75f + 0.2f;
            s.speed = rnd.nextFloat() * 0.02f + 0.005f;
            s.phase = rnd.nextFloat() * (float) Math.PI * 2f;
            s.color = rnd.nextFloat() > 0.75f ? rgb("#fde68a") : rnd.nextFloat() > 0.45f ? rgb("#bae6fd") : 0xFFFFFF;
            stars.add(s);
        }
        for (int i = 0; i < 42; i++) {
            Particle p = new Particle();
            p.x = rnd.nextFloat() * w;
            p.y = rnd.nextFloat() * DH;
            p.vx = (rnd.nextFloat() - 0.5f) * 0.22f;
            p.vy = -rnd.nextFloat() * 0.28f - 0.06f;
            p.size = rnd.nextFloat() * 1.8f + 0.6f;
            p.alpha = rnd.nextFloat() * 0.5f + 0.15f;
            p.color = rnd.nextFloat() > 0.5f ? rgb("#f4c462") : rgb("#38d2eb");
            particles.add(p);
        }
        skyW = w;
    }

    private void spawnComet(boolean hero, float w) {
        Comet c = new Comet();
        c.x = hero ? w * 0.86f : w * (0.45f + rnd.nextFloat() * 0.6f);
        c.y = hero ? DH * 0.12f : rnd.nextFloat() * DH * 0.38f;
        float speed = hero ? 3.2f : 4.5f + rnd.nextFloat() * 3.5f;
        double angle = Math.PI * (0.76 + rnd.nextFloat() * 0.08);
        c.vx = (float) Math.cos(angle) * speed;
        c.vy = (float) Math.sin(angle) * speed;
        c.length = hero ? 290f : 150f + rnd.nextFloat() * 120f;
        c.radius = hero ? 3.6f : 2.1f;
        c.maxLife = hero ? 240f : 110f;
        c.gold = hero || rnd.nextFloat() > 0.4f;
        comets.add(c);
    }

    private void spawnSparks(float x, float y, boolean gold) {
        for (int i = 0; i < 14; i++) {
            Spark s = new Spark();
            s.x = x + (rnd.nextFloat() - 0.5f) * 80f;
            s.y = y + (rnd.nextFloat() - 0.5f) * 34f;
            s.vx = 1.2f + rnd.nextFloat() * 2.8f;
            s.vy = (rnd.nextFloat() - 0.5f) * 1.4f;
            s.size = rnd.nextFloat() * 2.2f + 0.8f;
            s.alpha = 1f;
            s.color = gold ? rgb("#fde68a") : rgb("#7dd3fc");
            sparks.add(s);
        }
    }

    private void update(float frames, float seconds, float w, float mx, float my) {
        clock += seconds;
        for (Star s : stars) s.phase += s.speed * frames;
        for (Particle p : particles) {
            p.x += p.vx * frames;
            p.y += p.vy * frames;
            if (p.y < -10f) {
                p.y = DH + 10f;
                p.x = rnd.nextFloat() * w;
            }
        }
        for (int i = comets.size() - 1; i >= 0; i--) {
            Comet c = comets.get(i);
            c.x += c.vx * frames;
            c.y += c.vy * frames;
            c.life += frames;
            if (c.life >= c.maxLife) comets.remove(i);
        }
        for (int i = sparks.size() - 1; i >= 0; i--) {
            Spark s = sparks.get(i);
            s.x += s.vx * frames;
            s.y += s.vy * frames;
            s.alpha -= 0.025f * frames;
            if (s.alpha <= 0f) sparks.remove(i);
        }
        spawnTimer += seconds;
        if (spawnTimer >= 3.2f) {
            spawnTimer = 0f;
            if (comets.size() < 3) spawnComet(rnd.nextFloat() > 0.65f, w);
        }

        Item over = itemAt(mx, my, w);
        float ease = 1f - (float) Math.exp(-seconds / 0.11f);
        for (Item it : items) {
            boolean h = it == over;
            if (h && !it.hovered) onHoverEnter(it, w);
            it.hovered = h;
            it.t += ((h ? 1f : 0f) - it.t) * ease;
            if (it.sweepTime >= 0f) {
                it.sweepTime += seconds;
                if (it.sweepTime > 0.75f) it.sweepTime = -1f;
            }
        }
    }

    private void onHoverEnter(Item it, float w) {
        if (this.minecraft == null) return;
        if (it.card) {
            it.sweepTime = 0f;
            spawnSparks(ax(it, it.box[0], w) + it.t * it.shift() + 44f, it.box[1] + it.box[3] / 2f, it.gold);
            this.minecraft.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.NOTE_BLOCK_CHIME.value(), 1.5F, 0.22F));
        } else {
            this.minecraft.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.NOTE_BLOCK_CHIME.value(), 1.7F, 0.15F));
        }
    }

    // ---------- วาด ----------
    private void prepareTextures() {
        if (texturesReady || this.minecraft == null) return;
        ResourceLocation[] all = {SKY, MOUNTAINS, VIGNETTE, DISC, LOGO, LOGO_HEAD, FOOTER, GLYPHS,
            MUSIC_OFF, MUSIC_OFF_H, MUSIC_ON, MUSIC_ON_H,
            play.normal, play.hover, single.normal, single.hover, mods.normal, mods.hover,
            settings.normal, settings.hover, quit.normal, quit.hover};
        for (ResourceLocation rl : all) {
            AbstractTexture texture = this.minecraft.getTextureManager().getTexture(rl);
            texture.setFilter(true, false);
            texture.bind();
            RenderSystem.texParameter(3553, 10242, 33071); // GL_TEXTURE_WRAP_S = CLAMP_TO_EDGE
            RenderSystem.texParameter(3553, 10243, 33071); // GL_TEXTURE_WRAP_T = CLAMP_TO_EDGE
        }
        texturesReady = true;
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        prepareTextures();
        long now = System.nanoTime();
        float seconds = lastNanos == 0L ? 1f / 60f : Math.min(0.05f, (now - lastNanos) / 1.0e9f);
        lastNanos = now;
        float frames = seconds * 60f;

        float k = k();
        float w = designWidth();
        float mx = mouseX / k;
        float my = mouseY / k;
        if (Math.abs(w - skyW) > 0.5f) createStars(w);
        update(frames, seconds, w, mx, my);

        g.flush();
        PoseStack ps = g.pose();
        ps.pushPose();
        ps.scale(k, k, 1f);
        Matrix4f m = ps.last().pose();

        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        RenderSystem.disableDepthTest();
        RenderSystem.disableCull();

        // 1) ท้องฟ้า + เนบิวลา
        drawTex(m, SKY, 0f, 0f, w, DH, 1f);

        // 2) ดาว + ฝุ่นดาว
        float px = DH / Math.max(1f, (float) (this.minecraft != null ? this.minecraft.getWindow().getHeight() : DH)); // ขนาด 1 พิกเซลจริงในหน่วยดีไซน์
        beginDiscs();
        BufferBuilder bb = Tesselator.getInstance().getBuilder();
        for (Star s : stars) {
            float a = s.base * (0.65f + 0.35f * (float) Math.sin(s.phase));
            disc(bb, m, s.x, s.y, s.r, a, s.color, px);
        }
        for (Particle p : particles) disc(bb, m, p.x, p.y, p.size, p.alpha, p.color, px);
        BufferUploader.drawWithShader(bb.end());

        // 3) ดาวหาง
        drawComets(m, px);

        // 4) ประกายตอนชี้การ์ด
        if (!sparks.isEmpty()) {
            beginDiscs();
            for (Spark s : sparks) disc(bb, m, s.x, s.y, s.size, s.alpha, s.color, px);
            BufferUploader.drawWithShader(bb.end());
        }

        // 5) ภูเขา + หอดูดาว, ขอบมืด
        drawTex(m, MOUNTAINS, 0f, MenuLayout.MOUNTAINS_TOP, w, MenuLayout.MOUNTAINS_H, 1f);
        drawTex(m, VIGNETTE, 0f, 0f, w, DH, 1f);

        // 6) โลโก้ (หัวดาวหางเต้นเบา ๆ)
        drawClip(m, LOGO, MenuLayout.LOGO, 0f, 0f, 1f);
        float pulse = 0.5f - 0.5f * (float) Math.cos(clock / 3.2f * Math.PI * 2f);
        float hs = 1f + 0.08f * pulse;
        float[] hc = MenuLayout.LOGO_HEAD;
        float cx = hc[0] + hc[2] / 2f;
        float cy = hc[1] + hc[3] / 2f;
        drawTex(m, LOGO_HEAD, cx - hc[2] * hs / 2f, cy - hc[3] * hs / 2f, hc[2] * hs, hc[3] * hs, 0.85f + 0.15f * pulse);

        // 7) การ์ดเมนู
        for (Item it : new Item[] {play, single, mods}) drawCard(g, m, it, w, k);
        drawModCount(m);

        // 8) ปุ่มมุมขวาบน
        boolean musicOn = !musicOff();
        drawHud(m, music, w, musicOn ? MUSIC_ON : MUSIC_OFF, musicOn ? MUSIC_ON_H : MUSIC_OFF_H);
        drawHud(m, settings, w, settings.normal, settings.hover);
        drawHud(m, quit, w, quit.normal, quit.hover);

        // 9) ท้ายจอ
        float[] f = MenuLayout.FOOTER;
        drawTex(m, FOOTER, w / 2f - (960f - f[0]), f[1], f[2], f[3], 1f);

        RenderSystem.enableCull();
        RenderSystem.enableDepthTest();
        RenderSystem.setShaderColor(1f, 1f, 1f, 1f);
        ps.popPose();

        super.render(g, mouseX, mouseY, partialTick);
    }

    private void drawCard(GuiGraphics g, Matrix4f m, Item it, float w, float k) {
        float off = it.t * it.shift();
        float x = ax(it, it.clip[0], w) + off;
        if (it.t < 0.999f) drawTex(m, it.normal, x, it.clip[1], it.clip[2], it.clip[3], 1f - it.t);
        if (it.t > 0.001f) drawTex(m, it.hover, x, it.clip[1], it.clip[2], it.clip[3], it.t);

        if (it.sweepTime >= 0f) {
            float p = Math.min(1f, it.sweepTime / 0.75f);
            float e = 1f - (1f - p) * (1f - p) * (1f - p);
            float bx = ax(it, it.box[0], w) + off;
            float by = it.box[1];
            float bw = it.box[2];
            float bh = it.box[3];
            float left = bx + (-1.10f + 2.50f * e) * bw;
            float band = 0.9f * bw;
            float sk = 0.4452f * bh / 2f; // skewX(-24deg)
            g.enableScissor((int) Math.floor(bx * k), (int) Math.floor(by * k), (int) Math.ceil((bx + bw) * k), (int) Math.ceil((by + bh) * k));
            RenderSystem.setShader(GameRenderer::getPositionColorShader);
            BufferBuilder bb = Tesselator.getInstance().getBuilder();
            bb.begin(VertexFormat.Mode.QUADS, DefaultVertexFormat.POSITION_COLOR);
            float mid = left + band / 2f;
            float right = left + band;
            float a = 0.22f;
            // ครึ่งซ้าย (ใส → ขาว)
            bb.vertex(m, left + sk, by, 0f).color(1f, 1f, 1f, 0f).endVertex();
            bb.vertex(m, left - sk, by + bh, 0f).color(1f, 1f, 1f, 0f).endVertex();
            bb.vertex(m, mid - sk, by + bh, 0f).color(1f, 1f, 1f, a).endVertex();
            bb.vertex(m, mid + sk, by, 0f).color(1f, 1f, 1f, a).endVertex();
            // ครึ่งขวา (ขาว → ใส)
            bb.vertex(m, mid + sk, by, 0f).color(1f, 1f, 1f, a).endVertex();
            bb.vertex(m, mid - sk, by + bh, 0f).color(1f, 1f, 1f, a).endVertex();
            bb.vertex(m, right - sk, by + bh, 0f).color(1f, 1f, 1f, 0f).endVertex();
            bb.vertex(m, right + sk, by, 0f).color(1f, 1f, 1f, 0f).endVertex();
            BufferUploader.drawWithShader(bb.end());
            g.disableScissor();
        }
    }

    /** ตัวเลข "NN ACTIVE" ในป้ายของการ์ด MODS (นับมอดจริงที่โหลดอยู่) */
    private void drawModCount(Matrix4f m) {
        String digits = Integer.toString(Math.max(0, modCount));
        float textW = MenuLayout.SPACE_W + MenuLayout.ACTIVE_W;
        for (char ch : digits.toCharArray()) textW += MenuLayout.GLYPH_W[ch - '0'];
        float[] pill = MenuLayout.MODS_PILL;
        float contentX = pill[0] + 9f;
        float contentW = pill[2] - 18f;
        float x = contentX + (contentW - textW) / 2f + mods.t * mods.shift();
        float y = pill[1] + 3f;
        float gh = MenuLayout.GLYPHS_H;
        for (char ch : digits.toCharArray()) {
            int d = ch - '0';
            float gw = MenuLayout.GLYPH_W[d];
            glyph(m, x, y, MenuLayout.GLYPH_X[d], gw + 1f, gh);
            x += gw;
        }
        x += MenuLayout.SPACE_W;
        glyph(m, x, y, MenuLayout.ACTIVE_X, MenuLayout.ACTIVE_W + 1f, gh);
    }

    private void glyph(Matrix4f m, float x, float y, float srcX, float srcW, float h) {
        float u0 = srcX / MenuLayout.GLYPHS_W;
        float u1 = (srcX + srcW) / MenuLayout.GLYPHS_W;
        drawTexUV(m, GLYPHS, x, y, srcW, h, u0, 0f, u1, 1f, 1f);
    }

    private void drawHud(Matrix4f m, Item it, float w, ResourceLocation normal, ResourceLocation hover) {
        float x = ax(it, it.clip[0], w);
        float y = it.clip[1] - 3f * it.t;
        if (it.t < 0.999f) drawTex(m, normal, x, y, it.clip[2], it.clip[3], 1f - it.t);
        if (it.t > 0.001f) drawTex(m, hover, x, y, it.clip[2], it.clip[3], it.t);
    }

    private void drawComets(Matrix4f m, float px) {
        if (comets.isEmpty()) return;
        RenderSystem.setShader(GameRenderer::getPositionColorShader);
        BufferBuilder bb = Tesselator.getInstance().getBuilder();
        bb.begin(VertexFormat.Mode.QUADS, DefaultVertexFormat.POSITION_COLOR);
        for (Comet c : comets) {
            float a = cometAlpha(c);
            float len = (float) Math.hypot(c.vx, c.vy);
            float dx = c.vx / len;
            float dy = c.vy / len;
            float nx = -dy * c.radius * 1.05f;
            float ny = dx * c.radius * 1.05f;
            float[] stops;
            float[][] cols;
            if (c.gold) {
                stops = new float[] {0f, 0.28f, 0.68f, 1f};
                cols = new float[][] {{255, 250, 224, 0.95f * a}, {244, 196, 98, 0.55f * a}, {56, 210, 235, 0.18f * a}, {56, 210, 235, 0f}};
            } else {
                stops = new float[] {0f, 0.32f, 1f};
                cols = new float[][] {{230, 252, 255, 0.95f * a}, {56, 210, 235, 0.52f * a}, {56, 210, 235, 0f}};
            }
            for (int i = 0; i < stops.length - 1; i++) {
                float x0 = c.x - dx * c.length * stops[i];
                float y0 = c.y - dy * c.length * stops[i];
                float x1 = c.x - dx * c.length * stops[i + 1];
                float y1 = c.y - dy * c.length * stops[i + 1];
                float[] c0 = cols[i];
                float[] c1 = cols[i + 1];
                bb.vertex(m, x0 + nx, y0 + ny, 0f).color(c0[0] / 255f, c0[1] / 255f, c0[2] / 255f, c0[3]).endVertex();
                bb.vertex(m, x0 - nx, y0 - ny, 0f).color(c0[0] / 255f, c0[1] / 255f, c0[2] / 255f, c0[3]).endVertex();
                bb.vertex(m, x1 - nx, y1 - ny, 0f).color(c1[0] / 255f, c1[1] / 255f, c1[2] / 255f, c1[3]).endVertex();
                bb.vertex(m, x1 + nx, y1 + ny, 0f).color(c1[0] / 255f, c1[1] / 255f, c1[2] / 255f, c1[3]).endVertex();
            }
        }
        BufferUploader.drawWithShader(bb.end());

        beginDiscs();
        for (Comet c : comets) {
            float a = cometAlpha(c);
            disc(bb, m, c.x, c.y, c.radius * 2.8f, 0.32f * a, c.gold ? rgb("#f4c462") : rgb("#38d2eb"), px);
            disc(bb, m, c.x, c.y, c.radius, a, 0xFFFFFF, px);
        }
        BufferUploader.drawWithShader(bb.end());
    }

    private static float cometAlpha(Comet c) {
        float ratio = c.life / c.maxLife;
        float a = ratio < 0.18f ? ratio / 0.18f : 1f - (ratio - 0.18f) / 0.82f;
        return Math.max(0f, Math.min(1f, a));
    }

    private void beginDiscs() {
        RenderSystem.setShader(GameRenderer::getPositionTexColorShader);
        RenderSystem.setShaderTexture(0, DISC);
        Tesselator.getInstance().getBuilder().begin(VertexFormat.Mode.QUADS, DefaultVertexFormat.POSITION_TEX_COLOR);
    }

    /** วงกลมนุ่ม รัศมี r (หน่วยดีไซน์) — เล็กสุด ~1.5 พิกเซลจริงเพื่อไม่ให้ดาวหายหรือกระพริบเพี้ยน */
    private static void disc(BufferBuilder bb, Matrix4f m, float x, float y, float r, float alpha, int color, float px) {
        if (alpha <= 0.003f) return;
        // ภาพ disc มีขอบใส 1/32 ทุกด้าน: ขยายเล็กน้อยให้ขนาดวงกลมตรงกับรัศมี
        float d = r * 2f * (32f / 30f);
        float min = px * 1.6f;
        if (d < min) {
            alpha *= (d * d) / (min * min);
            d = min;
        }
        float h = d / 2f;
        float cr = ((color >> 16) & 0xFF) / 255f;
        float cg = ((color >> 8) & 0xFF) / 255f;
        float cb = (color & 0xFF) / 255f;
        float a = Math.min(1f, alpha);
        bb.vertex(m, x - h, y - h, 0f).uv(0f, 0f).color(cr, cg, cb, a).endVertex();
        bb.vertex(m, x - h, y + h, 0f).uv(0f, 1f).color(cr, cg, cb, a).endVertex();
        bb.vertex(m, x + h, y + h, 0f).uv(1f, 1f).color(cr, cg, cb, a).endVertex();
        bb.vertex(m, x + h, y - h, 0f).uv(1f, 0f).color(cr, cg, cb, a).endVertex();
    }

    private void drawClip(Matrix4f m, ResourceLocation rl, float[] clip, float dx, float dy, float alpha) {
        drawTex(m, rl, clip[0] + dx, clip[1] + dy, clip[2], clip[3], alpha);
    }

    private static void drawTex(Matrix4f m, ResourceLocation rl, float x, float y, float w, float h, float alpha) {
        drawTexUV(m, rl, x, y, w, h, 0f, 0f, 1f, 1f, alpha);
    }

    private static void drawTexUV(Matrix4f m, ResourceLocation rl, float x, float y, float w, float h,
                                  float u0, float v0, float u1, float v1, float alpha) {
        if (alpha <= 0.002f) return;
        RenderSystem.setShader(GameRenderer::getPositionTexColorShader);
        RenderSystem.setShaderTexture(0, rl);
        BufferBuilder bb = Tesselator.getInstance().getBuilder();
        bb.begin(VertexFormat.Mode.QUADS, DefaultVertexFormat.POSITION_TEX_COLOR);
        float a = Math.min(1f, alpha);
        bb.vertex(m, x, y, 0f).uv(u0, v0).color(1f, 1f, 1f, a).endVertex();
        bb.vertex(m, x, y + h, 0f).uv(u0, v1).color(1f, 1f, 1f, a).endVertex();
        bb.vertex(m, x + w, y + h, 0f).uv(u1, v1).color(1f, 1f, 1f, a).endVertex();
        bb.vertex(m, x + w, y, 0f).uv(u1, v0).color(1f, 1f, 1f, a).endVertex();
        BufferUploader.drawWithShader(bb.end());
    }

    // ---------- คลิก ----------
    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button == 0 && this.minecraft != null) {
            float k = k();
            Item it = itemAt((float) (mouseX / k), (float) (mouseY / k), designWidth());
            if (it != null) {
                this.minecraft.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, 1.0F));
                activate(it.id);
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
                if (addr == null || addr.isEmpty()) break; // ยังไม่มี IP (ต้องเปิดผ่าน Comet Launcher) — ไม่ทำอะไร
                ServerData data = new ServerData("Daohang", addr, false);
                ConnectScreen.startConnecting(this, this.minecraft, ServerAddress.parseString(addr), data, false);
            }
            case "singleplayer" -> this.minecraft.setScreen(new SelectWorldScreen(this));
            case "mods" -> this.minecraft.setScreen(new ModListScreen(this));
            case "settings" -> this.minecraft.setScreen(new OptionsScreen(this, this.minecraft.options));
            case "music" -> toggleMusic();
            case "quit" -> this.minecraft.setScreen(new ConfirmScreen(ok -> {
                if (ok) this.minecraft.stop();
                else this.minecraft.setScreen(this);
            }, Component.literal("Exit Daohang?"),
                Component.literal("Are you sure you want to leave the observatory and return to desktop?"),
                Component.literal("EXIT GAME"), Component.literal("CANCEL")));
            default -> {
            }
        }
    }

    private boolean musicOff() {
        return this.minecraft != null && this.minecraft.options.getSoundSourceOptionInstance(SoundSource.MUSIC).get() <= 0.0;
    }

    private void toggleMusic() {
        OptionInstance<Double> musicVol = this.minecraft.options.getSoundSourceOptionInstance(SoundSource.MUSIC);
        double current = musicVol.get();
        if (current > 0.0) {
            lastMusicVolume = current;
            musicVol.set(0.0);
        } else {
            musicVol.set(lastMusicVolume > 0.0 ? lastMusicVolume : 1.0);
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
            }
        } catch (Exception ignored) {
        }
        return DEFAULT_SERVER;
    }
}
