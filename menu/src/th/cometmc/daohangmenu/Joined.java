package th.cometmc.daohangmenu;

import net.minecraftforge.fml.loading.FMLPaths;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/** remembers (on this PC) which player names have already entered the server once */
final class Joined {
    private Joined() {}
    private static Set<String> cache;

    private static Path file() { return FMLPaths.CONFIGDIR.get().resolve("daohangmenu-joined.txt"); }

    private static Set<String> load() {
        if (cache != null) return cache;
        cache = new HashSet<>();
        try {
            Path p = file();
            if (Files.exists(p)) for (String l : Files.readAllLines(p, StandardCharsets.UTF_8)) {
                String s = l.trim().toLowerCase(Locale.ROOT);
                if (!s.isEmpty() && !s.startsWith("#")) cache.add(s);
            }
        } catch (Throwable ignored) { }
        return cache;
    }

    static boolean has(String name) { return name != null && load().contains(name.toLowerCase(Locale.ROOT)); }

    static void mark(String name) {
        if (name == null || name.isEmpty() || has(name)) return;
        load().add(name.toLowerCase(Locale.ROOT));
        try {
            StringBuilder sb = new StringBuilder("# ชื่อผู้เล่นที่เคยเข้าเซิร์ฟแล้ว (ลบชื่อออกเพื่อดูคัตซีนผู้เล่นใหม่อีกครั้ง)\n");
            for (String s : cache) sb.append(s).append('\n');
            Files.writeString(file(), sb.toString(), StandardCharsets.UTF_8);
        } catch (Throwable ignored) { }
    }
}
