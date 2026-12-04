package th.cometmc.guard;

import java.io.IOException;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.channels.NonWritableChannelException;
import java.nio.channels.SeekableByteChannel;
import java.nio.file.AccessDeniedException;
import java.nio.file.AccessMode;
import java.nio.file.CopyOption;
import java.nio.file.DirectoryStream;
import java.nio.file.FileStore;
import java.nio.file.FileSystem;
import java.nio.file.LinkOption;
import java.nio.file.NoSuchFileException;
import java.nio.file.OpenOption;
import java.nio.file.Path;
import java.nio.file.PathMatcher;
import java.nio.file.ProviderMismatchException;
import java.nio.file.StandardOpenOption;
import java.nio.file.WatchEvent;
import java.nio.file.WatchKey;
import java.nio.file.WatchService;
import java.nio.file.attribute.BasicFileAttributeView;
import java.nio.file.attribute.BasicFileAttributes;
import java.nio.file.attribute.FileAttribute;
import java.nio.file.attribute.FileAttributeView;
import java.nio.file.attribute.FileTime;
import java.nio.file.attribute.UserPrincipalLookupService;
import java.nio.file.spi.FileSystemProvider;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * ระบบไฟล์ในหน่วยความจำแบบอ่านอย่างเดียว: เก็บ jar ที่ถอดรหัสแล้วไว้ใน RAM เท่านั้น
 * (ไม่เขียนลงดิสก์) เพื่อให้ Forge เปิดเป็น mod ได้ผ่าน zipfs
 */
final class VaultFileSystem extends FileSystem {
    static final String SCHEME = "cometvault";

    private final Provider provider = new Provider(this);
    private final Map<String, byte[]> files = new ConcurrentHashMap<>();
    private final VPath root = new VPath(this, "/");

    void put(String name, byte[] data) {
        files.put(name, data);
    }

    Path path(String name) {
        return new VPath(this, "/" + name);
    }

    byte[] data(VPath p) throws NoSuchFileException {
        String s = p.absolute().str;
        if (s.length() > 1) {
            byte[] d = files.get(s.substring(1));
            if (d != null) return d;
        }
        throw new NoSuchFileException(p.toString());
    }

    boolean isRoot(VPath p) {
        return p.absolute().str.equals("/");
    }

    @Override public FileSystemProvider provider() { return provider; }
    @Override public void close() { }
    @Override public boolean isOpen() { return true; }
    @Override public boolean isReadOnly() { return true; }
    @Override public String getSeparator() { return "/"; }
    @Override public Iterable<Path> getRootDirectories() { return List.of(root); }
    @Override public Iterable<FileStore> getFileStores() { return List.of(); }
    @Override public Set<String> supportedFileAttributeViews() { return Set.of("basic"); }

    @Override
    public Path getPath(String first, String... more) {
        StringBuilder sb = new StringBuilder(first);
        for (String m : more) {
            if (m.isEmpty()) continue;
            if (sb.length() > 0 && sb.charAt(sb.length() - 1) != '/') sb.append('/');
            sb.append(m);
        }
        return new VPath(this, sb.toString());
    }

    @Override public PathMatcher getPathMatcher(String syntaxAndPattern) { throw new UnsupportedOperationException(); }
    @Override public UserPrincipalLookupService getUserPrincipalLookupService() { throw new UnsupportedOperationException(); }
    @Override public WatchService newWatchService() { throw new UnsupportedOperationException(); }

    // ------------------------------------------------------------------ path
    static final class VPath implements Path {
        final VaultFileSystem fs;
        final String str;

        VPath(VaultFileSystem fs, String str) {
            this.fs = fs;
            String s = str.replace('\\', '/');
            while (s.length() > 1 && s.endsWith("/")) s = s.substring(0, s.length() - 1);
            while (s.contains("//")) s = s.replace("//", "/");
            this.str = s;
        }

        VPath absolute() {
            return str.startsWith("/") ? this : new VPath(fs, "/" + str);
        }

        private List<String> parts() {
            List<String> out = new ArrayList<>();
            for (String p : str.split("/")) if (!p.isEmpty()) out.add(p);
            return out;
        }

        @Override public FileSystem getFileSystem() { return fs; }
        @Override public boolean isAbsolute() { return str.startsWith("/"); }
        @Override public Path getRoot() { return isAbsolute() ? fs.root : null; }

        @Override
        public Path getFileName() {
            List<String> p = parts();
            return p.isEmpty() ? null : new VPath(fs, p.get(p.size() - 1));
        }

        @Override
        public Path getParent() {
            List<String> p = parts();
            if (p.isEmpty()) return null;
            if (p.size() == 1) return isAbsolute() ? fs.root : null;
            return new VPath(fs, (isAbsolute() ? "/" : "") + String.join("/", p.subList(0, p.size() - 1)));
        }

        @Override public int getNameCount() { return parts().size(); }
        @Override public Path getName(int index) { return new VPath(fs, parts().get(index)); }

        @Override
        public Path subpath(int beginIndex, int endIndex) {
            return new VPath(fs, String.join("/", parts().subList(beginIndex, endIndex)));
        }

        @Override public boolean startsWith(Path other) { return str.startsWith(other.toString()); }
        @Override public boolean endsWith(Path other) { return str.endsWith(other.toString()); }
        @Override public Path normalize() { return this; }

        @Override
        public Path resolve(Path other) {
            String o = other.toString();
            if (o.startsWith("/")) return new VPath(fs, o);
            if (o.isEmpty()) return this;
            return new VPath(fs, str.endsWith("/") ? str + o : str + "/" + o);
        }

        @Override
        public Path relativize(Path other) {
            String o = other.toString();
            String base = str.endsWith("/") ? str : str + "/";
            if (o.startsWith(base)) return new VPath(fs, o.substring(base.length()));
            throw new IllegalArgumentException("cannot relativize " + o + " against " + str);
        }

        @Override
        public URI toUri() {
            try {
                return new URI(SCHEME, null, absolute().str, null);
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        }

        @Override public Path toAbsolutePath() { return absolute(); }
        @Override public Path toRealPath(LinkOption... options) { return absolute(); }

        @Override
        public WatchKey register(WatchService watcher, WatchEvent.Kind<?>[] events, WatchEvent.Modifier... modifiers) {
            throw new UnsupportedOperationException();
        }

        @Override public int compareTo(Path other) { return str.compareTo(other.toString()); }

        @Override
        public Iterator<Path> iterator() {
            List<Path> out = new ArrayList<>();
            for (String p : parts()) out.add(new VPath(fs, p));
            return out.iterator();
        }

        @Override public boolean equals(Object o) { return o instanceof VPath v && v.fs == fs && v.str.equals(str); }
        @Override public int hashCode() { return str.hashCode(); }
        @Override public String toString() { return str; }
    }

    // ------------------------------------------------------------------ provider
    static final class Provider extends FileSystemProvider {
        private final VaultFileSystem fs;

        Provider(VaultFileSystem fs) {
            this.fs = fs;
        }

        private VPath check(Path p) {
            if (!(p instanceof VPath v) || v.fs != fs) throw new ProviderMismatchException();
            return v;
        }

        @Override public String getScheme() { return SCHEME; }
        @Override public FileSystem newFileSystem(URI uri, Map<String, ?> env) { throw new UnsupportedOperationException(); }
        @Override public FileSystem getFileSystem(URI uri) { return fs; }
        @Override public Path getPath(URI uri) { return new VPath(fs, uri.getPath()); }

        @Override
        public SeekableByteChannel newByteChannel(Path path, Set<? extends OpenOption> options, FileAttribute<?>... attrs) throws IOException {
            for (OpenOption o : options) {
                if (o == StandardOpenOption.WRITE || o == StandardOpenOption.APPEND || o == StandardOpenOption.CREATE
                    || o == StandardOpenOption.CREATE_NEW || o == StandardOpenOption.DELETE_ON_CLOSE) {
                    throw new AccessDeniedException(path.toString());
                }
            }
            return new Channel(fs.data(check(path)));
        }

        @Override
        public DirectoryStream<Path> newDirectoryStream(Path dir, DirectoryStream.Filter<? super Path> filter) {
            List<Path> out = new ArrayList<>();
            if (fs.isRoot(check(dir))) {
                for (String n : fs.files.keySet()) {
                    Path p = fs.path(n);
                    try {
                        if (filter == null || filter.accept(p)) out.add(p);
                    } catch (IOException ignored) {
                    }
                }
            }
            return new DirectoryStream<>() {
                @Override public Iterator<Path> iterator() { return out.iterator(); }
                @Override public void close() { }
            };
        }

        @Override public void createDirectory(Path dir, FileAttribute<?>... attrs) throws IOException { throw new AccessDeniedException(dir.toString()); }
        @Override public void delete(Path path) throws IOException { throw new AccessDeniedException(path.toString()); }
        @Override public void copy(Path source, Path target, CopyOption... options) throws IOException { throw new AccessDeniedException(target.toString()); }
        @Override public void move(Path source, Path target, CopyOption... options) throws IOException { throw new AccessDeniedException(target.toString()); }
        @Override public boolean isSameFile(Path path, Path path2) { return path.toAbsolutePath().equals(path2.toAbsolutePath()); }
        @Override public boolean isHidden(Path path) { return false; }
        @Override public FileStore getFileStore(Path path) { throw new UnsupportedOperationException(); }

        @Override
        public void checkAccess(Path path, AccessMode... modes) throws IOException {
            VPath v = check(path);
            if (!fs.isRoot(v)) fs.data(v);
            for (AccessMode m : modes) {
                if (m == AccessMode.WRITE || m == AccessMode.EXECUTE) throw new AccessDeniedException(path.toString());
            }
        }

        @Override
        @SuppressWarnings("unchecked")
        public <V extends FileAttributeView> V getFileAttributeView(Path path, Class<V> type, LinkOption... options) {
            if (type != BasicFileAttributeView.class && type != FileAttributeView.class) return null;
            VPath v = check(path);
            return (V) new BasicFileAttributeView() {
                @Override public String name() { return "basic"; }
                @Override public BasicFileAttributes readAttributes() throws IOException { return attrs(v); }
                @Override public void setTimes(FileTime a, FileTime b, FileTime c) throws IOException { throw new AccessDeniedException(v.toString()); }
            };
        }

        private BasicFileAttributes attrs(VPath v) throws IOException {
            boolean dir = fs.isRoot(v);
            long size = dir ? 0 : fs.data(v).length;
            return new Attrs(dir, size);
        }

        @Override
        @SuppressWarnings("unchecked")
        public <A extends BasicFileAttributes> A readAttributes(Path path, Class<A> type, LinkOption... options) throws IOException {
            if (!type.isAssignableFrom(Attrs.class)) throw new UnsupportedOperationException(type.getName());
            return (A) attrs(check(path));
        }

        @Override
        public Map<String, Object> readAttributes(Path path, String attributes, LinkOption... options) throws IOException {
            BasicFileAttributes a = attrs(check(path));
            Map<String, Object> m = new HashMap<>();
            m.put("size", a.size());
            m.put("isRegularFile", a.isRegularFile());
            m.put("isDirectory", a.isDirectory());
            m.put("isSymbolicLink", false);
            m.put("isOther", false);
            m.put("lastModifiedTime", a.lastModifiedTime());
            m.put("lastAccessTime", a.lastAccessTime());
            m.put("creationTime", a.creationTime());
            m.put("fileKey", null);
            return Collections.unmodifiableMap(m);
        }

        @Override
        public void setAttribute(Path path, String attribute, Object value, LinkOption... options) throws IOException {
            throw new AccessDeniedException(path.toString());
        }
    }

    private record Attrs(boolean dir, long size) implements BasicFileAttributes {
        private static final FileTime T = FileTime.fromMillis(0L);
        @Override public FileTime lastModifiedTime() { return T; }
        @Override public FileTime lastAccessTime() { return T; }
        @Override public FileTime creationTime() { return T; }
        @Override public boolean isRegularFile() { return !dir; }
        @Override public boolean isDirectory() { return dir; }
        @Override public boolean isSymbolicLink() { return false; }
        @Override public boolean isOther() { return false; }
        @Override public Object fileKey() { return null; }
    }

    // ------------------------------------------------------------------ channel
    static final class Channel implements SeekableByteChannel {
        private final byte[] data;
        private long pos;
        private boolean open = true;

        Channel(byte[] data) {
            this.data = data;
        }

        @Override
        public synchronized int read(ByteBuffer dst) {
            if (pos >= data.length) return -1;
            int n = (int) Math.min(dst.remaining(), data.length - pos);
            dst.put(data, (int) pos, n);
            pos += n;
            return n;
        }

        @Override public int write(ByteBuffer src) { throw new NonWritableChannelException(); }
        @Override public synchronized long position() { return pos; }

        @Override
        public synchronized SeekableByteChannel position(long newPosition) {
            if (newPosition < 0) throw new IllegalArgumentException();
            pos = newPosition;
            return this;
        }

        @Override public long size() { return data.length; }
        @Override public SeekableByteChannel truncate(long size) { throw new NonWritableChannelException(); }
        @Override public boolean isOpen() { return open; }
        @Override public void close() { open = false; }
    }
}
