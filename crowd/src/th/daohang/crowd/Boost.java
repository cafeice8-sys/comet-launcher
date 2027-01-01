package th.daohang.crowd;

import com.mojang.blaze3d.pipeline.*;
import net.minecraft.client.*;
import org.lwjgl.opengl.GL30C;

/**
 * เครื่องการ์ดจออ่อน: วาดฉาก 3D ลงภาพที่เล็กกว่าจอ แล้วขยายขึ้นจอ ตัวหนังสือ เมนู และแถบของยังวาดเต็มความละเอียด
 * อัตโนมัติ: เริ่ม 75% ถ้ายังต่ำกว่า 38 fps ลอง 60% แล้วดูผล ถ้าไม่ได้ช่วย (ติดที่ซีพียู) กลับไป 75%
 */
public final class Boost {
    public static RenderTarget active; private static TextureTarget buf; private static RenderTarget real; private static boolean dead;
    private static float auto = .75f; private static int wait = 0, sum = 0, n = 0, before = 0; private static boolean tried, trying;

    private static float want() {
        if (!Crowd.SPEC.isLoaded()) return 1; int c = Crowd.SCALE.get(); return c > 0 ? Math.max(40, c) / 100f : Crowd.light() ? auto : 1;
    }
    public static void begin() {
        if (active != null || dead) return; Minecraft mc = Minecraft.m_91087_(); float s = want(); if (s > .97f || mc.f_91073_ == null || Crowd.shaderPack() || Minecraft.m_91085_()) return;
        try {
            real = mc.m_91385_(); int w = Math.max(320, Math.round(real.f_83915_ * s)), h = Math.max(180, Math.round(real.f_83916_ * s)); if (w >= real.f_83915_ || h >= real.f_83916_) return;
            if (buf == null) { buf = new TextureTarget(w, h, true, Minecraft.f_91002_); buf.m_83936_(9729); } else if (buf.f_83915_ != w || buf.f_83916_ != h) { buf.m_83941_(w, h, Minecraft.f_91002_); buf.m_83936_(9729); }
            if (real.isStencilEnabled() && !buf.isStencilEnabled()) buf.enableStencil();
            active = buf; buf.m_83947_(true);
        } catch (Throwable t) { dead = true; active = null; Crowd.LOG.error("render scale off", t); real.m_83947_(true); }
    }
    public static void end() {
        if (active == null) return; active = null;
        GL30C.glBindFramebuffer(GL30C.GL_READ_FRAMEBUFFER, buf.f_83920_); GL30C.glBindFramebuffer(GL30C.GL_DRAW_FRAMEBUFFER, real.f_83920_); GL30C.glDisable(GL30C.GL_SCISSOR_TEST);
        GL30C.glBlitFramebuffer(0, 0, buf.f_83915_, buf.f_83916_, 0, 0, real.f_83915_, real.f_83916_, GL30C.GL_COLOR_BUFFER_BIT, GL30C.GL_LINEAR); real.m_83947_(true);
    }
    /** เรียกทุกวินาที: ลองลดอีกขั้นเมื่อยังไม่ลื่น */
    static void second(int fps) {
        if (tried || want() > .97f || Crowd.SCALE.get() > 0) return; if (++wait < 20) return; sum += fps; if (++n < 8) return; int avg = sum / n; sum = n = 0;
        if (!trying) { if (avg < 38) { before = avg; trying = true; auto = .6f; wait = 16; } else wait = 0; }
        else { trying = false; if (avg < before * 1.1) auto = .75f; tried = true; Crowd.LOG.info("render scale {} ({} -> {} fps)", auto, before, avg); }
    }
}
