package th.daohang.sky;

import static org.lwjgl.opengl.GL33C.*;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.lwjgl.opengl.GL;

/** ส่วนเรียกการ์ดจอโดยตรง: จำสถานะเดิมไว้ก่อนวาด แล้วคืนให้ครบ เกมและเชดเดอร์แพ็กจะได้ไม่รู้ว่ามีใครมาแทรก */
final class Gl {
    static final class Prog {
        final int id; private final Map<String, Integer> loc = new HashMap<>();
        Prog(String frag) { this("#version 150\nout vec2 uv;out vec3 ray;uniform mat4 INV;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,1.,1.);vec4 f=INV*vec4(p*2.-1.,1.,1.),n=INV*vec4(p*2.-1.,-1.,1.);ray=f.xyz/f.w-n.xyz/n.w;}", frag); }
        Prog(String vert, String frag) {
            int v = sh(GL_VERTEX_SHADER, vert), f = sh(GL_FRAGMENT_SHADER, "#version 150\n" + res(frag));
            id = glCreateProgram(); glAttachShader(id, v); glAttachShader(id, f); glBindFragDataLocation(id, 0, "o"); glLinkProgram(id);
            if (glGetProgrami(id, GL_LINK_STATUS) == 0) throw new IllegalStateException(glGetProgramInfoLog(id)); glDeleteShader(v); glDeleteShader(f);
        }
        private static int sh(int type, String src) { int s = glCreateShader(type); glShaderSource(s, src); glCompileShader(s); if (glGetShaderi(s, GL_COMPILE_STATUS) == 0) throw new IllegalStateException(glGetShaderInfoLog(s)); return s; }
        int at(String n) { return loc.computeIfAbsent(n, k -> glGetUniformLocation(id, k)); }
        void f(String n, float... v) { int l = at(n); if (l < 0) return; switch (v.length) { case 1 -> glUniform1f(l, v[0]); case 2 -> glUniform2f(l, v[0], v[1]); case 3 -> glUniform3f(l, v[0], v[1], v[2]); case 4 -> glUniform4f(l, v[0], v[1], v[2], v[3]); default -> glUniformMatrix4fv(l, false, v); } }
        void i(String n, int v) { glUniform1i(at(n), v); }
    }
    static String res(String n) { try (InputStream in = Gl.class.getResourceAsStream(n)) { return new String(in.readAllBytes(), StandardCharsets.UTF_8); } catch (Exception e) { throw new IllegalStateException(n, e); } }

    private static final int[] FLAGS = {GL_BLEND, GL_DEPTH_TEST, GL_CULL_FACE, GL_SCISSOR_TEST, GL_STENCIL_TEST, GL_PROGRAM_POINT_SIZE};
    private static final boolean[] on = new boolean[6]; private static final int[] vp = new int[4], sc = new int[4], cm = new int[4];
    private static int prog, rfb, dfb, unit, t0, t1, s0, s1, vao, bs, bd, bsa, bda, eq, eqa, df, dm, vaoMine = 0;
    static void push() {
        for (int i = 0; i < 6; i++) on[i] = glIsEnabled(FLAGS[i]); glGetIntegerv(GL_VIEWPORT, vp); glGetIntegerv(GL_SCISSOR_BOX, sc); glGetIntegerv(GL_COLOR_WRITEMASK, cm);
        prog = glGetInteger(GL_CURRENT_PROGRAM); rfb = glGetInteger(GL_READ_FRAMEBUFFER_BINDING); dfb = glGetInteger(GL_DRAW_FRAMEBUFFER_BINDING); unit = glGetInteger(GL_ACTIVE_TEXTURE); vao = glGetInteger(GL_VERTEX_ARRAY_BINDING);
        bs = glGetInteger(GL_BLEND_SRC_RGB); bd = glGetInteger(GL_BLEND_DST_RGB); bsa = glGetInteger(GL_BLEND_SRC_ALPHA); bda = glGetInteger(GL_BLEND_DST_ALPHA); eq = glGetInteger(GL_BLEND_EQUATION_RGB); eqa = glGetInteger(GL_BLEND_EQUATION_ALPHA); df = glGetInteger(GL_DEPTH_FUNC); dm = glGetInteger(GL_DEPTH_WRITEMASK);
        boolean smp = GL.getCapabilities().OpenGL33; glActiveTexture(GL_TEXTURE1); t1 = glGetInteger(GL_TEXTURE_BINDING_2D); if (smp) s1 = glGetInteger(GL_SAMPLER_BINDING); glActiveTexture(GL_TEXTURE0); t0 = glGetInteger(GL_TEXTURE_BINDING_2D); if (smp) { s0 = glGetInteger(GL_SAMPLER_BINDING); glBindSampler(0, 0); glBindSampler(1, 0); }
        if (vaoMine == 0) vaoMine = glGenVertexArrays(); glBindVertexArray(vaoMine);
        glDisable(GL_DEPTH_TEST); glDisable(GL_CULL_FACE); glDisable(GL_SCISSOR_TEST); glDisable(GL_STENCIL_TEST); glDisable(GL_BLEND); glDepthMask(false); glColorMask(true, true, true, true);
    }
    static void pop() {
        glBindVertexArray(vao); boolean smp = GL.getCapabilities().OpenGL33; if (smp) { glBindSampler(0, s0); glBindSampler(1, s1); }
        glActiveTexture(GL_TEXTURE1); glBindTexture(GL_TEXTURE_2D, t1); glActiveTexture(GL_TEXTURE0); glBindTexture(GL_TEXTURE_2D, t0); glActiveTexture(unit); glUseProgram(prog);
        glBindFramebuffer(GL_READ_FRAMEBUFFER, rfb); glBindFramebuffer(GL_DRAW_FRAMEBUFFER, dfb); glViewport(vp[0], vp[1], vp[2], vp[3]); glScissor(sc[0], sc[1], sc[2], sc[3]);
        glBlendEquationSeparate(eq, eqa); glBlendFuncSeparate(bs, bd, bsa, bda); glDepthFunc(df); glDepthMask(dm != 0); glColorMask(cm[0] != 0, cm[1] != 0, cm[2] != 0, cm[3] != 0);
        for (int i = 0; i < 6; i++) if (on[i]) glEnable(FLAGS[i]); else glDisable(FLAGS[i]);
    }
}
