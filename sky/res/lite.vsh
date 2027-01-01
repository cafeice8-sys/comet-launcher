#version 150
uniform mat4 VP;
uniform vec3 SUN, SIDE, UP;
uniform float PART, T, SIZE, DA, DB, WAVE;
out vec2 m, m2; out float glow; out float y; out vec2 q; out float b;
float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
const vec2 WIND = vec2(.0150, .0085);
// ตำแหน่งในภาพโดมของทิศ d ถ้าภาพนั้นถูกวาดไว้ dt วินาทีก่อน: เลื่อนตามลม + ม่านแสงพลิ้วเป็นคลื่น
vec2 moved(vec3 d, float dt){
  vec2 p = d.xz / (max(d.y, 0.) + .07) + WIND * dt;
  if (WAVE > .001) { float t = T; vec2 w = vec2(sin(p.y * 2.3 + t * .62) + .6 * sin(p.y * 4.9 - p.x * 1.7 + t * .97), sin(p.x * 2.0 - t * .55) + .6 * sin(p.x * 4.3 + p.y * 2.1 - t * .83)); p += w * .060 * WAVE * min(1., 2.2 / (.4 + length(p))); }
  float r2 = dot(p, p), s = (-r2 * .07 + sqrt(1. + r2 * .9951)) / (1. + r2); return p / max(sqrt(r2), 1e-5) * (1. - asin(clamp(s, 0., 1.)) / 1.5707963) * .5 + .5;
}
void main(){
  vec3 d; q = vec2(0); b = 1.; gl_PointSize = 1.; glow = 1.; m2 = vec2(0);
  if (PART < .5) {
    int c = gl_VertexID / 6, k = gl_VertexID % 6, r = c / 72, s = c % 72; if (k == 1 || k == 2 || k == 4) r++; if (k == 2 || k == 4 || k == 5) s++;
    float el = r < 4 ? -1.5707963 + float(r) * .5 : float(r - 4) / 26. * 1.5707963; if (r == 3) el = -.06; float a = float(s) / 72. * 6.2831853; d = vec3(cos(a) * cos(el), sin(el), sin(a) * cos(el));
    m = moved(d, DA); m2 = moved(d, DB); y = el; glow = 1. + .20 * WAVE * (sin(a * 19. + T * .75) * sin(a * 31. - T * 1.15)) * smoothstep(1.3, .4, el);
  } else if (PART < 1.5) {
    int k = gl_VertexID; q = vec2(k == 1 || k == 3 || k == 4 ? 1. : -1., k == 2 || k == 4 || k == 5 ? 1. : -1.); d = SUN + (SIDE * q.x + UP * q.y) * SIZE; m = vec2(0); y = 0.;
  } else {
    float n = float(gl_VertexID) + 1., z = h(n), a = h(n + 311.) * 6.2831853, w = sqrt(1. - z * z); d = vec3(cos(a) * w, z, sin(a) * w); b = .35 + .65 * h(n + 77.); b *= smoothstep(.02, .2, z); gl_PointSize = 1. + 1.6 * b;
    m = moved(d, DB); y = z;
  }
  gl_Position = (VP * vec4(d, 0.)).xyww;
}
