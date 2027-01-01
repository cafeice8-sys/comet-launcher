package th.daohang.crowd;

import java.lang.reflect.*;
import java.util.*;
import java.util.function.BooleanSupplier;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.*;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.*;
import net.minecraftforge.common.*;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.*;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.config.ModConfig;
import net.minecraftforge.fml.*;
import net.minecraftforge.fml.loading.FMLEnvironment;
import org.slf4j.*;

/** คนเยอะแล้ว fps ตก: คนใกล้สุดวาดเต็ม คนไกลออกไปวาดแบบเบา ทำเฉพาะตอน fps ต่ำกว่าเป้า */
@Mod("daohangcrowd")
public class Crowd {
    static final Logger LOG = LoggerFactory.getLogger("DaohangCrowd");
    static final ForgeConfigSpec SPEC; static final ForgeConfigSpec.BooleanValue ON, LIGHT; static final ForgeConfigSpec.IntValue TARGET, START, SCALE;
    static {
        ForgeConfigSpec.Builder b = new ForgeConfigSpec.Builder();
        ON = b.comment("เปิด/ปิดการลดภาระตอนคนเยอะ").define("enabled", true);
        TARGET = b.comment("fps ที่อยากได้ ต่ำกว่านี้จะเริ่มลดรายละเอียดของคนที่อยู่ไกล").defineInRange("targetFps", 75, 20, 240);
        START = b.comment("เริ่มทำงานเมื่อมีคนอื่นใกล้ๆ ตั้งแต่กี่คน").defineInRange("minPlayers", 8, 2, 100);
        LIGHT = b.comment("เครื่องสเปกต่ำ: ลดควันและเอฟเฟกต์รอบตัว (รันเชอร์ตั้งให้ตามโหมดความลื่น)").define("lightMode", false);
        SCALE = b.comment("ความละเอียดฉาก 3D เป็น % ของจอ (0 = อัตโนมัติ: โหมดลื่นใช้ 75 เครื่องปกติใช้ 100)").defineInRange("renderScale", 0, 0, 100);
        SPEC = b.build();
    }
    // ต่อระดับ 0-4: จำนวนคนที่วาดท่า Epic Fight เต็ม, เงาเชดเดอร์, ป้ายชื่อ, จำนวนคนที่ยังวาดเมื่อไกลเกิน 40 บล็อก, fps ท่าทางคนไกล
    private static final int[] FULL = {999, 20, 12, 7, 4}, SHADOW = {999, 24, 12, 6, 3}, NAME = {999, 40, 24, 14, 10}, FAR = {999, 999, 60, 40, 25}, ANIM = {60, 20, 15, 12, 10};
    private static final double NEAR = 7;   // คนในระยะประชิดวาดท่าเต็มเสมอ จะได้เห็นจังหวะตี
    private int level, slow, fast, tick, crowd;
    private Map<Integer, Integer> rank = Map.of(); private Map<Integer, Double> dist = Map.of();
    private BooleanSupplier shadowPass = () -> false;
    private final Knob vanillaDist = new Knob("VANILLA_MODEL_DISTANCE"), fullAnim = new Knob("FULL_ANIMATION_DISTANCE"), animFps = new Knob("DISTANT_ANIMATION_FPS"), trail = new Knob("SWING_TRAIL_DISTANCE"), after = new Knob("AFTERIMAGE_DISTANCE");

    private static Method pack; private static Object packApi;
    static boolean shaderPack() { try { return pack != null && (boolean) pack.invoke(packApi); } catch (Throwable t) { return false; } }
    public static boolean light() { return SPEC.isLoaded() && LIGHT.get(); }

    public Crowd() {
        if (FMLEnvironment.dist != Dist.CLIENT) return;
        ModLoadingContext.get().registerConfig(ModConfig.Type.CLIENT, SPEC, "daohangcrowd-client.toml");
        try { Class<?> k = Class.forName("net.irisshaders.iris.shadows.ShadowRenderingState"); Method m = k.getMethod("areShadowsCurrentlyBeingRendered"); shadowPass = () -> { try { return (boolean) m.invoke(null); } catch (Throwable t) { return false; } }; } catch (Throwable ignored) { }
        try { Class<?> k = Class.forName("net.irisshaders.iris.api.v0.IrisApi"); packApi = k.getMethod("getInstance").invoke(null); pack = k.getMethod("isShaderPackInUse"); } catch (Throwable t) { pack = null; }
        net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext.get().getModEventBus().addListener(Smoke::register); net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext.get().getModEventBus().addListener(Layers::register);
        MinecraftForge.EVENT_BUS.register(this);
    }

    /** ปรับค่าของ Epic Fight FPS Optimizer ชั่วคราวในหน่วยความจำ ไม่เขียนทับไฟล์ตั้งค่าของผู้เล่น */
    private static final class Knob {
        private ForgeConfigSpec.ConfigValue<Object> v; private Field cache; private boolean mine;
        @SuppressWarnings("unchecked") Knob(String n) {
            try { v = (ForgeConfigSpec.ConfigValue<Object>) Class.forName("com.lordyelbegen.epicfightoptimizer.OptimizerConfig").getField(n).get(null); cache = ForgeConfigSpec.ConfigValue.class.getDeclaredField("cachedValue"); cache.setAccessible(true); }
            catch (Throwable t) { v = null; }
        }
        double base() { if (v == null) return 0; if (mine) v.clearCache(); return ((Number) v.get()).doubleValue(); }
        void put(double d) { if (v == null) return; try { cache.set(v, v.getDefault() instanceof Integer ? (Object) (int) d : (Object) d); mine = true; } catch (Throwable t) { v = null; } }
        void reset() { if (v != null && mine) { v.clearCache(); mine = false; } }
    }

    @SubscribeEvent public void frame(TickEvent.RenderTickEvent e) { if (e.phase == TickEvent.Phase.START) Watch.beat(); }
    @SubscribeEvent public void tick(TickEvent.ClientTickEvent e) {
        if (e.phase != TickEvent.Phase.END || ++tick % 5 != 0) return;
        Minecraft mc = Minecraft.m_91087_(); LocalPlayer me = mc.f_91074_; if (tick % 20 == 0 && me != null && mc.f_91080_ == null) Boost.second(mc.m_260875_());
        if (mc.f_91073_ == null || me == null || !SPEC.isLoaded() || !ON.get()) { if (crowd != 0) off(); return; }
        Vec3 c = mc.f_91063_.m_109153_().m_90583_(); List<Map.Entry<Integer, Double>> l = new ArrayList<>();
        for (AbstractClientPlayer p : mc.f_91073_.m_6907_()) if (p != me) l.add(Map.entry(p.m_19879_(), p.m_20238_(c)));
        l.sort(Map.Entry.comparingByValue()); int near = 0; for (var x : l) if (x.getValue() < 64 * 64) near++;
        if (near < START.get()) { if (crowd != 0) off(); return; }
        crowd = near; Map<Integer, Integer> r = new HashMap<>(); Map<Integer, Double> ds = new HashMap<>(); for (int i = 0; i < l.size(); i++) { r.put(l.get(i).getKey(), i); ds.put(l.get(i).getKey(), l.get(i).getValue()); } rank = r; dist = ds;
        if (tick % 20 == 0) {
            int cap = mc.f_91066_.m_232035_().m_231551_(), fps = mc.m_260875_(); double want = Math.min(TARGET.get(), cap * .85);
            if (fps < want * .97) { fast = 0; if (++slow >= 2 && level < 4) { level++; slow = 0; } }
            else { slow = 0; if (fps > want * 1.5) { if (++fast >= 8 && level > 0) { level--; fast = 0; } } else fast = 0; }
        }
        if (level == 0) { reset(); return; }
        double b = vanillaDist.base(), d = l.size() > FULL[level] ? Math.sqrt(l.get(FULL[level]).getValue()) : b; vanillaDist.put(Math.min(b, Math.max(NEAR, d)));
        fullAnim.put(Math.min(fullAnim.base(), Math.max(NEAR, d * .6))); animFps.put(Math.min(animFps.base(), ANIM[level])); trail.put(Math.min(trail.base(), Math.max(8, 28 - level * 5))); after.put(Math.min(after.base(), Math.max(6, 28 - level * 6)));
    }
    private void reset() { vanillaDist.reset(); fullAnim.reset(); animFps.reset(); trail.reset(); after.reset(); }
    private void off() { crowd = 0; level = slow = fast = 0; rank = Map.of(); dist = Map.of(); reset(); }

    private boolean skip(Entity p) {
        if (level == 0 || crowd == 0) return false; Minecraft mc = Minecraft.m_91087_(); if (p == mc.f_91074_ || p == mc.f_91076_) return false;
        Integer r = rank.get(p.m_19879_()); if (r == null) return false;
        if (shadowPass.getAsBoolean()) return r >= SHADOW[level];
        return r >= FAR[level] && dist.getOrDefault(p.m_19879_(), 0d) > 40 * 40;
    }
    @SubscribeEvent(priority = EventPriority.HIGHEST) public void render(RenderLivingEvent.Pre<?, ?> e) { if (e.getEntity() instanceof Player p && skip(p)) e.setCanceled(true); }
    @SubscribeEvent(priority = EventPriority.HIGHEST) public void name(RenderNameTagEvent e) {
        if (level == 0 || crowd == 0 || !(e.getEntity() instanceof Player p)) return; Integer r = rank.get(p.m_19879_());
        if (r != null && r >= NAME[level] && p != Minecraft.m_91087_().f_91076_) { e.setResult(Event.Result.DENY); }
    }
}
