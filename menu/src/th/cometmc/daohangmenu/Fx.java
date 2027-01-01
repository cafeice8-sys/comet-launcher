package th.cometmc.daohangmenu;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.math.Axis;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.LivingEntity;
import net.minecraftforge.client.event.RenderPlayerEvent;
import net.minecraftforge.client.event.ViewportEvent;
import org.joml.Matrix3f;
import org.joml.Matrix4f;

/**
 * World-space part of the first-join spawn: the camera starts close in front of the player (narrow FOV) and pulls
 * back, the player materialises from a white glow with light streaks circling, then a blue ring spreads on the ground.
 */
final class Fx {
    private Fx() {}

    private static final ResourceLocation WHITE = new ResourceLocation("daohangmenu", "textures/fx/white.png");
    private static final ResourceLocation STREAK = new ResourceLocation("daohangmenu", "textures/fx/streak.png");
    private static final ResourceLocation RING = new ResourceLocation("daohangmenu", "textures/fx/ring.png");

    /** ms into the first-join exit while the cutscene camera is active, else -1 */
    static float t() { return Warp.cutsceneMs(); }

    static void onFov(ViewportEvent.ComputeFov e) {
        float t = t();
        if (t < 0f || !e.usedConfiguredFov()) return;
        double base = e.getFOV();
        float k = Gfx.smooth(Gfx.win(t, 700f, 3200f));
        e.setFOV(26.0 + (base - 26.0) * k);
    }

    static void onAngles(ViewportEvent.ComputeCameraAngles e) {
        if (t() < 0f) return;
        e.setPitch(4f); // level-ish view of the whole character from the front
    }

    static void onRenderPlayer(RenderPlayerEvent.Post e) {
        float t = t();
        if (t < 0f) return;
        Minecraft mc = Minecraft.m_91087_();
        LivingEntity p = e.getEntity();
        if (p != mc.f_91074_) return;
        PoseStack ps = e.getPoseStack();
        MultiBufferSource buf = e.getMultiBufferSource();
        float pt = e.getPartialTick();

        // 1) white materialise glow over the body
        float wa = 1f - Gfx.win(t, 1300f, 2200f);
        if (wa > 0.01f) {
            float bodyYaw = Mth.m_14189_(pt, p.f_20884_, p.f_20883_);
            ps.m_85836_();
            ps.m_252781_(Axis.f_252436_.m_252977_(180f - bodyYaw));
            ps.m_85841_(-1f, -1f, 1f);
            ps.m_85841_(0.9375f * 1.02f, 0.9375f * 1.02f, 0.9375f * 1.02f);
            ps.m_252880_(0f, -1.501f, 0f);
            net.minecraft.client.model.Model model = e.getRenderer().m_7200_();
            float c = 0.45f * wa;
            model.m_7695_(ps, buf.m_6299_(RenderType.m_110488_(WHITE)), LightTexture.f_173040_, OverlayTexture.f_118083_, c, c, c, 1f);
            ps.m_85849_();
        }

        // 2) light streaks circling the body
        VertexConsumer vs = buf.m_6299_(RenderType.m_110488_(STREAK));
        for (int i = 0; i < 5; i++) {
            float st = 450f + i * 170f, life = 1500f;
            float u = (t - st) / life;
            if (u <= 0f || u >= 1f) continue;
            float a = Gfx.win(u, 0f, 0.15f) * (1f - Gfx.win(u, 0.6f, 1f));
            float head = (float) Math.toRadians(i * 137.5 + t * 0.42);
            float y0 = 0.15f + 1.7f * ((i * 0.37f + u * 0.8f) % 1f);
            float r = 0.95f - 0.15f * u;
            ribbon(ps, vs, head, (float) Math.toRadians(120), r, y0, 0.45f * (i % 2 == 0 ? 1f : -1f), 0.06f, a);
        }

        // 3) blue ring spreading on the ground
        float rp = Gfx.win(t, 1700f, 3600f);
        float ra = Gfx.win(t, 1700f, 1950f) * (1f - Gfx.win(t, 2900f, 3800f));
        if (ra > 0.01f) {
            float R = 0.55f + 1.0f * Gfx.ease(rp);
            VertexConsumer vr = buf.m_6299_(RenderType.m_110488_(RING));
            Matrix4f m = ps.m_85850_().m_252922_();
            Matrix3f n = ps.m_85850_().m_252943_();
            float y = 0.03f;
            quad(vr, m, n, -R, y, -R, R, y, -R, R, y, R, -R, y, R, 0f, 0f, 1f, 1f, 0.85f * ra);
        }
    }

    /** a curved light ribbon along an arc of the circle around the player; u=0 tail, u=1 head */
    private static void ribbon(PoseStack ps, VertexConsumer v, float headAng, float span, float r, float yHead, float rise, float w, float a) {
        if (a <= 0.01f) return;
        Matrix4f m = ps.m_85850_().m_252922_();
        Matrix3f n = ps.m_85850_().m_252943_();
        int seg = 16;
        for (int k = 0; k < seg; k++) {
            float u0 = k / (float) seg, u1 = (k + 1) / (float) seg;
            float a0 = headAng - span * (1f - u0), a1 = headAng - span * (1f - u1);
            float y0 = yHead - rise * (1f - u0), y1 = yHead - rise * (1f - u1);
            float x0 = Mth.m_14089_(a0) * r, z0 = Mth.m_14031_(a0) * r;
            float x1 = Mth.m_14089_(a1) * r, z1 = Mth.m_14031_(a1) * r;
            quad(v, m, n, x0, y0 - w, z0, x1, y1 - w, z1, x1, y1 + w, z1, x0, y0 + w, z0, u0, 1f, u1, 0f, a);
        }
    }

    /** double-sided additive quad; brightness carried in the vertex colour */
    private static void quad(VertexConsumer v, Matrix4f m, Matrix3f n,
                             float x0, float y0, float z0, float x1, float y1, float z1,
                             float x2, float y2, float z2, float x3, float y3, float z3,
                             float ua, float va, float ub, float vb, float a) {
        int c = Math.max(0, Math.min(255, Math.round(a * 255f)));
        vtx(v, m, n, x0, y0, z0, ua, va, c); vtx(v, m, n, x1, y1, z1, ub, va, c);
        vtx(v, m, n, x2, y2, z2, ub, vb, c); vtx(v, m, n, x3, y3, z3, ua, vb, c);
        vtx(v, m, n, x3, y3, z3, ua, vb, c); vtx(v, m, n, x2, y2, z2, ub, vb, c);
        vtx(v, m, n, x1, y1, z1, ub, va, c); vtx(v, m, n, x0, y0, z0, ua, va, c);
    }

    private static void vtx(VertexConsumer v, Matrix4f m, Matrix3f n, float x, float y, float z, float u, float vv, int c) {
        v.m_252986_(m, x, y, z).m_6122_(c, c, c, 255).m_7421_(u, vv).m_86008_(OverlayTexture.f_118083_).m_85969_(LightTexture.f_173040_).m_252939_(n, 0f, 1f, 0f).m_5752_();
    }
}
