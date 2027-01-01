package th.daohang.comet;

import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.regex.*;

/** หาสกินที่ผู้เล่นใส่อยู่: ตู้สกินของ MagicSkin / Dao Hang Skin ก่อน แล้วค่อยสกินที่รันเชอร์ส่งมา */
final class Wear {
    final byte[] png; final boolean slim; final String from;
    private Wear(byte[] p, boolean s, String f) { png = p; slim = s; from = f; }
    static volatile String[] args = {};
    static volatile Path game = Paths.get("");

    private static String arg(String k) { for (int i = 0; i + 1 < args.length; i++) if (k.equals(args[i])) return args[i + 1]; return null; }
    private static String read(Path p) { try { return Files.isRegularFile(p) ? Files.readString(p, StandardCharsets.UTF_8) : ""; } catch (Exception e) { return ""; } }
    private static byte[] png(Path p) {
        try {
            if (!Files.isRegularFile(p) || Files.size(p) > 8L << 20) return null; byte[] b = Files.readAllBytes(p); if (b.length < 30 || (b[0] & 255) != 0x89 || b[1] != 'P') return null;
            int w = be(b, 16), h = be(b, 20); return w >= 64 && w <= 4096 && w % 64 == 0 && (h == w || h * 2 == w) ? b : null;
        } catch (Exception e) { return null; }
    }
    private static int be(byte[] b, int i) { return (b[i] & 255) << 24 | (b[i + 1] & 255) << 16 | (b[i + 2] & 255) << 8 | (b[i + 3] & 255); }

    static Wear find() {
        try {
            String root = System.getProperty("magicskin.skinstorage.rootDir"); Path ms = root != null && !root.isBlank() ? Paths.get(root) : game.resolve("magicskin");
            List<String> ids = new ArrayList<>(); String u = arg("--uuid"), n = arg("--username");
            if (u != null) { String h = u.replace("-", "").toLowerCase(Locale.ROOT); if (h.matches("[0-9a-f]{32}")) ids.add(h.substring(0, 8) + "-" + h.substring(8, 12) + "-" + h.substring(12, 16) + "-" + h.substring(16, 20) + "-" + h.substring(20)); }
            if (n != null) ids.add(UUID.nameUUIDFromBytes(("OfflinePlayer:" + n).getBytes(StandardCharsets.UTF_8)).toString());
            String act = read(ms.resolve("preferences").resolve("active_skin.txt"));
            for (String id : ids) {
                Matcher m = Pattern.compile("\"" + id + "\"\\s*:\\s*\"([0-9a-fA-F]{32}\\.png)\"").matcher(act); if (!m.find()) continue;
                byte[] b = png(ms.resolve("wardrobe").resolve(m.group(1))); if (b == null) continue;
                Matcher q = Pattern.compile("\"" + Pattern.quote(m.group(1)) + "\"\\s*:\\s*\\{([^{}]*)\\}").matcher(read(ms.resolve("preferences").resolve("preferences.json")));
                return new Wear(b, q.find() && q.group(1).replaceAll("\\s", "").contains("\"model\":\"slim\""), "MagicSkin");
            }
            byte[] b = png(game.resolve("config").resolve("daohangmenu-skin.png"));
            if (b != null) return new Wear(b, read(game.resolve("config").resolve("daohangmenu-skin.txt")).contains("slim"), "launcher");
        } catch (Exception e) { CometWindow.LOG.debug("skin", e); }
        try (var in = Wear.class.getResourceAsStream("skin.png")) { return new Wear(in.readAllBytes(), false, "default"); } catch (Exception e) { throw new IllegalStateException(e); }
    }
}
