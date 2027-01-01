package th.daohang.crowd;

import java.util.*;
import java.util.concurrent.*;
import net.minecraft.resources.*;
import net.minecraft.server.packs.resources.*;
import net.minecraft.util.profiling.ProfilerFiller;
import net.minecraftforge.client.event.RegisterClientReloadListenersEvent;

/**
 * Epic Fight ไล่เปิดดูไฟล์ในทุกแพ็กใหม่ต่อมอนหนึ่งชนิด (หลายร้อยรอบ) ทั้งตอนเปิดเกมและทุกครั้งที่ออกจากเซิร์ฟ ค้างรอบละ 3-4 วิ
 * ที่นี่ดูรอบเดียวแล้วจำไว้ ล้างทุกครั้งที่โหลดแพ็กใหม่
 */
public final class Layers {
    private static volatile Map<ResourceLocation, Resource> all; private static volatile ResourceManager of;
    private static final String ROOT = "animated_layers";

    public static Map<ResourceLocation, Resource> list(String p, ResourceManager rm) {
        try {
            Map<ResourceLocation, Resource> a = all; if (a == null || of != rm) { a = rm.m_214159_(ROOT, l -> l.m_135815_().endsWith(".json")); of = rm; all = a; Crowd.LOG.info("epic fight layers: {} files", a.size()); }
            Map<ResourceLocation, Resource> r = new TreeMap<>(); for (var e : a.entrySet()) if (e.getKey().m_135815_().startsWith(p)) r.put(e.getKey(), e.getValue()); return r;
        } catch (Throwable t) { Crowd.LOG.warn("layers", t); return null; }
    }
    static void register(RegisterClientReloadListenersEvent e) {
        e.registerReloadListener((PreparableReloadListener) (b, rm, p1, p2, x1, x2) -> { all = null; of = null; return b.m_6769_(net.minecraft.util.Unit.INSTANCE).thenRunAsync(() -> { }, x2); });
    }
}
