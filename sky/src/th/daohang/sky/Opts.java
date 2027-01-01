package th.daohang.sky;

import java.io.*;
import java.nio.file.*;
import java.util.Properties;
import net.minecraftforge.fml.loading.FMLPaths;

/** ค่าที่ผู้เล่นเลือก เก็บใน config/daohangsky.properties */
final class Opts {
    static boolean day = true, aurora = true; static int style = 0, quality = 0, glow = 1; // style 0 = เปลี่ยนทุกคืน, quality 0 = ตามเครื่อง 1 น้อยสุด 2 ปกติ 3 สวยสุด
    private static Path file() { return FMLPaths.CONFIGDIR.get().resolve("daohangsky.properties"); }
    static void load() {
        Properties p = new Properties(); try (Reader r = Files.newBufferedReader(file())) { p.load(r); } catch (IOException e) { return; }
        day = !"false".equals(p.getProperty("day")); aurora = !"false".equals(p.getProperty("aurora")); style = num(p, "style", 0, 6); quality = num(p, "quality", 0, 3); glow = num(p, "glow", 1, 2);
    }
    private static int num(Properties p, String k, int d, int max) { try { int v = Integer.parseInt(p.getProperty(k).trim()); return v < 0 || v > max ? d : v; } catch (Exception e) { return d; } }
    static void save() {
        Properties p = new Properties(); p.setProperty("day", "" + day); p.setProperty("aurora", "" + aurora); p.setProperty("style", "" + style); p.setProperty("quality", "" + quality); p.setProperty("glow", "" + glow);
        try (Writer w = Files.newBufferedWriter(file())) { p.store(w, "DAOHANG sky: quality 0=auto 1=lowest 2=normal 3=best"); } catch (IOException e) { Sky.LOG.warn("save", e); }
    }
}
