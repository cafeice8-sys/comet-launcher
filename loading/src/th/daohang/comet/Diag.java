package th.daohang.comet;

import java.util.*;

/** เปิดด้วย -Ddaohang.diag=true: จดว่าเธรดเกมติดงานอะไรอยู่ตอนที่ค้างเกิน 250 ms */
final class Diag {
    private static volatile long last; private static volatile boolean run; private static Thread main; private static final Map<String, Integer> HIT = new HashMap<>();
    static void beat() { last = System.nanoTime(); }
    static void start() {
        beat(); if (!Boolean.getBoolean("daohang.diag")) return; main = Thread.currentThread(); run = true; Thread t = new Thread(() -> {
            long stallFrom = 0; while (run) { try { Thread.sleep(40); } catch (InterruptedException e) { return; }
                if (System.nanoTime() - last < 250_000_000L) continue; StackTraceElement[] s = main.getStackTrace(); Set<String> seen = new LinkedHashSet<>();
                for (StackTraceElement e : s) { String c = e.getClassName(); if (c.startsWith("java.") || c.startsWith("jdk.") || c.startsWith("sun.")) continue; seen.add(c + "." + e.getMethodName()); } for (String k : seen) HIT.merge(k, 1, Integer::sum); }
        }, "daohang-diag"); t.setDaemon(true); t.start();
    }
    static void stop() { if (!run) return; run = false; List<Map.Entry<String, Integer>> l = new ArrayList<>(HIT.entrySet()); l.sort((a, b) -> b.getValue() - a.getValue()); StringBuilder b = new StringBuilder(); for (int i = 0; i < Math.min(140, l.size()); i++) b.append("\nSTALL ").append(String.format("%5.1fs ", l.get(i).getValue() * .04)).append(l.get(i).getKey()); CometWindow.LOG.info("stalls{}", b); }
}
