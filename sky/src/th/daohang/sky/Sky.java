package th.daohang.sky;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.brigadier.builder.LiteralArgumentBuilder;
import java.lang.reflect.Method;
import net.minecraft.client.*;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.DimensionSpecialEffects;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.level.material.FogType;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.*;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.*;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.fml.loading.FMLEnvironment;
import org.joml.Matrix4f;
import org.slf4j.*;

/** ท้องฟ้าของ DAOHANG: กลางวันฟ้าเข้มเมฆปุย เย็นส้มม่วง กลางคืนแสงเหนือ (ฝั่งผู้เล่นอย่างเดียว เซิร์ฟไม่ต้องลง) */
@Mod("daohangsky")
public class Sky {
    static final Logger LOG = LoggerFactory.getLogger("DaohangSky");
    static final Painter PAINT = new Painter(); static boolean openSoon; private static Method iris, light; private static Object irisApi; private static int lightSeen = -1;

    public Sky() {
        if (FMLEnvironment.dist != Dist.CLIENT) return;
        Opts.load(); FMLJavaModLoadingContext.get().getModEventBus().addListener(this::effects); MinecraftForge.EVENT_BUS.register(this); MinecraftForge.EVENT_BUS.register(new Menu.Button());
        try { Class<?> k = Class.forName("net.irisshaders.iris.api.v0.IrisApi"); irisApi = k.getMethod("getInstance").invoke(null); iris = k.getMethod("isShaderPackInUse"); } catch (Throwable t) { iris = null; }
        try { light = Class.forName("th.daohang.crowd.Crowd").getMethod("light"); } catch (Throwable t) { light = null; }
    }
    static boolean pack() { try { return iris != null && (boolean) iris.invoke(irisApi); } catch (Throwable t) { return false; } }
    /** เครื่องสเปกต่ำ: โหมดลื่นของรันเชอร์ หรือการ์ดจอในซีพียู */
    static boolean lightPc() {
        try { if (light != null && (boolean) light.invoke(null)) return true; } catch (Throwable t) { light = null; }
        if (lightSeen < 0) { String g = String.valueOf(org.lwjgl.opengl.GL11C.glGetString(org.lwjgl.opengl.GL11C.GL_RENDERER)).toLowerCase(); lightSeen = g.contains("intel") && !g.contains("arc") || g.contains("llvmpipe") || g.contains("radeon(tm) graphics") || g.contains("vega") ? 1 : 0; } return lightSeen == 1;
    }
    /** โลกที่มีฟ้าปกติ มองออกไปเห็นฟ้าจริง และไม่ได้ตาบอด/มืด */
    private static boolean clear(ClientLevel w) {
        Minecraft mc = Minecraft.m_91087_(); return w != null && mc.f_91074_ != null && w.m_104583_().m_108883_() == DimensionSpecialEffects.SkyType.NORMAL && mc.f_91063_.m_109153_().m_167685_() == FogType.NONE && !mc.f_91074_.m_21023_(MobEffects.f_19610_) && !mc.f_91074_.m_21023_(MobEffects.f_216964_);
    }
    static boolean full(ClientLevel w) { return Opts.day && clear(w) && !pack(); }

    private void effects(RegisterDimensionSpecialEffectsEvent e) { e.register(new ResourceLocation("minecraft", "overworld"), new Effects()); }
    static final class Effects extends DimensionSpecialEffects.OverworldEffects {
        @Override public boolean renderSky(ClientLevel w, int ticks, float pt, PoseStack ps, Camera cam, Matrix4f proj, boolean foggy, Runnable fog) { return !foggy && full(w) && PAINT.sky(w, pt, ps.m_85850_().m_252922_(), proj); }
        @Override public boolean renderClouds(ClientLevel w, int ticks, float pt, PoseStack ps, double x, double y, double z, Matrix4f proj) { return full(w); }
    }
    /** มีเชดเดอร์แพ็ก หรือปิดฟ้ากลางวัน: เติมแค่แสงเหนือทับฟ้าที่วาดเสร็จแล้ว */
    @SubscribeEvent public void after(RenderLevelStageEvent e) {
        if (e.getStage() == RenderLevelStageEvent.Stage.AFTER_CUTOUT_BLOCKS) { PAINT.blocksDone(Minecraft.m_91087_().f_91073_, e.getPartialTick(), e.getPoseStack().m_85850_().m_252922_(), e.getProjectionMatrix()); return; }
        if (e.getStage() != RenderLevelStageEvent.Stage.AFTER_LEVEL || !Opts.aurora) return; ClientLevel w = Minecraft.m_91087_().f_91073_; if (!clear(w) || full(w)) return;
        if (Painter.Look.of(w, e.getPartialTick(), true).night < .01f) return; PAINT.over(w, e.getPartialTick(), e.getPoseStack().m_85850_().m_252922_(), e.getProjectionMatrix());
    }
    /** หมอกขอบแมพสีเดียวกับขอบฟ้า ภูเขาไกลๆ จะได้กลืนไม่เป็นขอบตัด */
    @SubscribeEvent public void fog(ViewportEvent.ComputeFogColor e) {
        ClientLevel w = Minecraft.m_91087_().f_91073_; if (!full(w)) return; var l = Painter.Look.of(w, (float) e.getPartialTick(), false); var v = e.getCamera().m_253058_(); float[] c = Painter.horizon(l, v.x(), v.z(), true); e.setRed(c[0]); e.setGreen(c[1]); e.setBlue(c[2]);
    }
    @SubscribeEvent public void command(RegisterClientCommandsEvent e) { for (String n : new String[]{"sky", "aurora"}) e.getDispatcher().register(LiteralArgumentBuilder.<CommandSourceStack>literal(n).executes(c -> { openSoon = true; return 1; })); }
    @SubscribeEvent public void tick(TickEvent.ClientTickEvent e) { if (e.phase != TickEvent.Phase.END) return; Minecraft mc = Minecraft.m_91087_(); if (openSoon && mc.f_91080_ == null) { openSoon = false; mc.m_91152_(new Menu(null)); } }
    static void changed() { Opts.save(); PAINT.restart(); if (!Opts.day && !Opts.aurora) com.mojang.blaze3d.systems.RenderSystem.recordRenderCall(PAINT::free); }
}
