package th.daohang.crowd;

import java.util.*;
import net.minecraft.client.Minecraft;

/** สมุดจดอาการค้าง: ภาพหยุดเกิน .4 วิเมื่อไร จดลง log ว่าเธรดวาดภาพติดงานอะไรอยู่ (ตอนลื่นไม่ทำอะไรเลย) */
final class Watch {
    private static final long LIMIT = Long.getLong("daohang.stall", 400) * 1_000_000L; private static volatile long last; private static Thread main; private static int told;
    static void beat() { last = System.nanoTime(); if (main == null) { main = Thread.currentThread(); Thread t = new Thread(Watch::loop, "daohang-watch"); t.setDaemon(true); t.setPriority(Thread.MAX_PRIORITY - 1); t.start(); } }

    private static void loop() {
        while (told < 60) try {
            Thread.sleep(60); long at = last; if (System.nanoTime() - at < LIMIT / 2) continue;
            Map<String, Integer> who = new HashMap<>(); int n = 0;
            while (last == at && main.isAlive()) { add(who, main.getStackTrace()); n++; Thread.sleep(n < 200 ? 30 : 200); }
            long took = last - at; if (took < LIMIT) continue; told++;
            List<Map.Entry<String, Integer>> l = new ArrayList<>(who.entrySet()); l.sort((a, b) -> b.getValue() - a.getValue()); StringBuilder b = new StringBuilder(); int k = 0;
            for (var e : l) { if (k++ >= 14 || e.getValue() * 12 < n) break; b.append(" | ").append(e.getValue() * 100 / n).append("% ").append(e.getKey()); }
            var s = Minecraft.m_91087_().f_91080_; Crowd.LOG.info("froze {} ms on {}{}", took / 1_000_000, s == null ? "game" : s.getClass().getSimpleName(), b);
        } catch (InterruptedException e) { return; } catch (Throwable ignored) { }
    }
    private static void add(Map<String, Integer> who, StackTraceElement[] st) {
        Set<String> seen = new LinkedHashSet<>(); int mc = 0;
        for (StackTraceElement e : st) {
            String c = e.getClassName(); if (c.startsWith("java.") || c.startsWith("jdk.") || c.startsWith("sun.") || c.startsWith("cpw.") || c.contains("minecraft.client.main") || c.endsWith("BlockableEventLoop") || c.startsWith("net.minecraftforge.fml.loading")) continue;
            boolean v = c.startsWith("net.minecraft.") || c.startsWith("com.mojang."); if (v && mc++ >= 7) continue; if (seen.size() >= 16) break;
            int lam = c.indexOf("$$Lambda"); if (lam >= 0) continue; seen.add(c.substring(c.lastIndexOf('.') + 1) + "." + e.getMethodName());
        }
        for (String k : seen) who.merge(k, 1, Integer::sum);
    }
}
