package th.cometmc.guard;

import net.minecraftforge.fml.loading.FMLPaths;
import net.minecraftforge.fml.loading.moddiscovery.AbstractJarFileModLocator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

/**
 * Comet Guard: โหลดมอดที่เข้ารหัส (.cmx) จากโฟลเดอร์ .comet/vault
 * ถอดรหัสใน RAM เท่านั้น — ไฟล์ .jar จริงไม่เคยถูกเขียนลงเครื่อง
 * กุญแจได้มาจาก Comet Launcher ตอนเปิดเกมเท่านั้น (ใช้ได้ครั้งเดียว)
 */
public class CometVaultLocator extends AbstractJarFileModLocator {
    private static final Logger LOG = LoggerFactory.getLogger("CometGuard");
    private static final byte[] MAGIC = {'C', 'M', 'X', '1'};

    private final VaultFileSystem vfs = new VaultFileSystem();

    @Override
    public String name() {
        return "comet vault";
    }

    @Override
    public void initArguments(Map<String, ?> arguments) {
    }

    @Override
    public Stream<Path> scanCandidates() {
        List<Path> out = new ArrayList<>();
        try {
            Path vault = vaultDir();
            if (vault == null || !Files.isDirectory(vault)) {
                LOG.info("[CometGuard] no vault folder");
                return Stream.empty();
            }
            List<Path> encrypted;
            try (Stream<Path> s = Files.list(vault)) {
                encrypted = s.filter(p -> p.getFileName().toString().endsWith(".cmx")).sorted().toList();
            }
            if (encrypted.isEmpty()) return Stream.empty();

            byte[] key = fetchKey();
            if (key == null) {
                LOG.error("[CometGuard] {} protected mod(s) were not loaded: start the game from Comet Launcher", encrypted.size());
                return Stream.empty();
            }
            SecretKeySpec spec = new SecretKeySpec(key, "AES");
            for (Path file : encrypted) {
                String fileName = file.getFileName().toString();
                String jarName = fileName.substring(0, fileName.length() - 4);
                try {
                    byte[] data = decrypt(spec, Files.readAllBytes(file));
                    vfs.put(jarName, data);
                    out.add(vfs.path(jarName));
                } catch (Exception e) {
                    LOG.error("[CometGuard] could not unlock {}: {}", jarName, e.toString());
                }
            }
            Arrays.fill(key, (byte) 0);
            LOG.info("[CometGuard] unlocked {} protected mod(s)", out.size());
        } catch (Exception e) {
            LOG.error("[CometGuard] vault error", e);
        }
        return out.stream();
    }

    private static Path vaultDir() {
        String env = System.getenv("COMET_VAULT");
        if (env != null && !env.isBlank()) return Path.of(env);
        return FMLPaths.GAMEDIR.get().resolve(".comet").resolve("vault");
    }

    /** ขอกุญแจจาก Comet Launcher ทาง 127.0.0.1 (โทเคนใช้ได้ครั้งเดียว) */
    private static byte[] fetchKey() {
        String guard = System.getenv("COMET_GUARD");
        if (guard == null || !guard.contains(":")) return null;
        int sep = guard.indexOf(':');
        // ต้องเป็น 127.0.0.1 ตรง ๆ (Minecraft ตั้ง preferIPv6Addresses=system ทำให้ loopback อาจกลายเป็น ::1)
        try (Socket socket = new Socket(InetAddress.getByAddress(new byte[] {127, 0, 0, 1}), Integer.parseInt(guard.substring(0, sep)))) {
            socket.setSoTimeout(10000);
            OutputStream os = socket.getOutputStream();
            os.write((guard.substring(sep + 1) + "\n").getBytes(StandardCharsets.US_ASCII));
            os.flush();
            BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.US_ASCII));
            String line = in.readLine();
            if (line == null || line.isBlank()) return null;
            byte[] key = Base64.getDecoder().decode(line.trim());
            return key.length == 32 ? key : null;
        } catch (Exception e) {
            LOG.error("[CometGuard] launcher did not answer: {}", e.toString());
            return null;
        }
    }

    /** รูปแบบไฟล์: "CMX1" + IV 12 ไบต์ + ข้อมูล AES-256-GCM (มีแท็ก 16 ไบต์ท้าย) */
    static byte[] decrypt(SecretKeySpec key, byte[] blob) throws Exception {
        if (blob.length < 4 + 12 + 16) throw new IllegalArgumentException("file too short");
        for (int i = 0; i < 4; i++) if (blob[i] != MAGIC[i]) throw new IllegalArgumentException("not a Comet vault file");
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, blob, 4, 12));
        return c.doFinal(blob, 16, blob.length - 16);
    }
}
