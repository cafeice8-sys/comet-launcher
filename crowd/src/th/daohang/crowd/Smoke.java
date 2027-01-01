package th.daohang.crowd;

import java.lang.reflect.Field;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.particle.*;
import net.minecraft.core.particles.*;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.client.event.RegisterParticleProvidersEvent;

/** ควันกองไฟคำนวณชนกำแพงทุกก้อนทุก tick (เมืองที่มีปล่องไฟเยอะกินซีพียูราว 12%) ให้ลอยขึ้นเฉยๆ แทน */
final class Smoke {
    private static Field physics;
    static void register(RegisterParticleProvidersEvent e) {
        try { physics = Particle.class.getDeclaredField("f_107219_"); physics.setAccessible(true); } catch (Throwable t) { Crowd.LOG.warn("smoke: {}", t.toString()); return; }
        e.registerSpriteSet(ParticleTypes.f_123777_, s -> wrap(new CampfireSmokeParticle.CosyProvider(s)));
        e.registerSpriteSet(ParticleTypes.f_123778_, s -> wrap(new CampfireSmokeParticle.SignalProvider(s)));
    }
    private static ParticleProvider<SimpleParticleType> wrap(ParticleProvider<SimpleParticleType> in) {
        return (type, level, x, y, z, dx, dy, dz) -> {
            if (Crowd.light()) { Vec3 c = Minecraft.m_91087_().f_91063_.m_109153_().m_90583_(); if (c.m_82531_(x, y, z) > 40 * 40) return null; }
            Particle p = in.m_6966_(type, level, x, y, z, dx, dy, dz);
            if (p != null) try { physics.setBoolean(p, false); } catch (Throwable t) { /* ใช้แบบเดิม */ }
            return p;
        };
    }
}
