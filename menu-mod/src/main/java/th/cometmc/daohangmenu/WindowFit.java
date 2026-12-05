package th.cometmc.daohangmenu;

import com.mojang.blaze3d.platform.Monitor;
import com.mojang.blaze3d.platform.VideoMode;
import com.mojang.blaze3d.platform.Window;
import net.minecraft.client.Minecraft;
import net.minecraftforge.event.TickEvent;
import org.lwjgl.glfw.GLFW;

/**
 * กด F11 ออกจากเต็มจอ → ย่อหน้าต่างให้พอดี (ประมาณ 70% ของจอ) อยู่กลางจอ
 * จะได้ลากแถบชื่อหน้าต่างไปอีกจอได้ง่าย แล้วกด F11 อีกครั้งก็เต็มจอบนจอนั้น
 */
public final class WindowFit {
    private static Boolean lastFullscreen = null;
    private static int settle = 0;

    private WindowFit() {}

    public static void onClientTick(TickEvent.ClientTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        Window w = Minecraft.getInstance().getWindow();
        if (w == null) return;
        boolean fs = w.isFullscreen();
        if (lastFullscreen == null) {
            lastFullscreen = fs;
            return;
        }
        if (lastFullscreen && !fs) settle = 3; // เพิ่งออกจากเต็มจอ รอให้เกมจัดหน้าต่างเสร็จก่อน
        lastFullscreen = fs;
        if (settle > 0 && --settle == 0 && !fs) fit(w);
    }

    private static void fit(Window w) {
        try {
            Monitor mon = w.findBestMonitor();
            if (mon == null) return;
            VideoMode mode = mon.getCurrentMode();
            int mw = mode.getWidth();
            int mh = mode.getHeight();
            long handle = w.getWindow();
            int[] ww = new int[1];
            int[] wh = new int[1];
            GLFW.glfwGetWindowSize(handle, ww, wh);
            if (ww[0] < mw * 0.92f && wh[0] < mh * 0.85f) return; // ขนาดลากได้อยู่แล้ว
            if (GLFW.glfwGetWindowAttrib(handle, GLFW.GLFW_MAXIMIZED) == GLFW.GLFW_TRUE) GLFW.glfwRestoreWindow(handle);
            int tw = Math.round(mw * 0.72f);
            int th = Math.round(tw * 9f / 16f);
            if (th > mh * 0.8f) {
                th = Math.round(mh * 0.8f);
                tw = Math.round(th * 16f / 9f);
            }
            GLFW.glfwSetWindowSize(handle, tw, th);
            GLFW.glfwSetWindowPos(handle, mon.getX() + (mw - tw) / 2, mon.getY() + Math.max(32, (mh - th) / 2));
        } catch (Throwable ignored) {
        }
    }
}
