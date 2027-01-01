// เอาโดมมาแสดงบนจอ แล้ววาดของคมๆ ทับ: ดวงอาทิตย์แฉก ดวงจันทร์ ดาว
in vec2 uv;
in vec3 ray;
out vec4 o;
uniform sampler2D A, B;
uniform float DA, DB, WAVE, TAPS, MIXT, ASP, ALPHA, ADD, T;
uniform vec3 SUN, MOON, FOOT;
uniform vec4 W;
uniform vec2 SXY;     // ตำแหน่งดวงอาทิตย์บนจอ
uniform float SON, MPH;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
const vec2 WIND = vec2(.0150, .0085);
// ตำแหน่งในภาพโดมของทิศ d ถ้าภาพนั้นถูกวาดไว้ dt วินาทีก่อน: เลื่อนตามลม + ม่านแสงพลิ้วเป็นคลื่น
vec2 moved(vec3 d, float dt){
  vec2 p = d.xz / (max(d.y, 0.) + .07) + WIND * dt;
  if (WAVE > .001) { float t = T; vec2 w = vec2(sin(p.y * 2.3 + t * .62) + .6 * sin(p.y * 4.9 - p.x * 1.7 + t * .97), sin(p.x * 2.0 - t * .55) + .6 * sin(p.x * 4.3 + p.y * 2.1 - t * .83)); p += w * .060 * WAVE * min(1., 2.2 / (.4 + length(p))); }
  float r2 = dot(p, p), s = (-r2 * .07 + sqrt(1. + r2 * .9951)) / (1. + r2); return p / max(sqrt(r2), 1e-5) * (1. - asin(clamp(s, 0., 1.)) / 1.5707963) * .5 + .5;
}
vec4 dome(vec2 a, vec2 b){ return mix(texture(A, a), texture(B, b), MIXT); }
void main(){
  vec2 n = uv * 2. - 1.; vec3 d = normalize(ray);
  vec2 ma = moved(d, DA), mb = moved(d, DB); float e = 1.05 / float(textureSize(A, 0).x);
  vec4 c = vec4(0); vec2 o1 = vec2(e, e * .4), o2 = vec2(-e * .4, e); c = (dome(ma + o1, mb + o1) + dome(ma + o2, mb + o2) + dome(ma - o1, mb - o1) + dome(ma - o2, mb - o2)) * .25;
  if (WAVE > .001) { float az = atan(d.z, d.x), v = sin(az * 19. + T * .75) * sin(az * 31. - T * 1.15) + .5 * sin(az * 57. + T * 1.9); c.rgb *= 1. + .20 * WAVE * v * smoothstep(1.35, .5, d.y * 1.4) * (1. - c.a); } // ริ้วแสงวิ่งไปตามม่าน
  float clear = 1. - c.a, up = smoothstep(-.02, .05, d.y);
  if (ADD > .5) { // มีเชดเดอร์แพ็ก: เติมเฉพาะแสงเหนือ
    o = vec4(c.rgb * clear * W.z * ALPHA * up, 0.); return;
  }
  // ดาว
  if (W.z > .01) {
    vec3 q = abs(d); vec2 s; float face; if (q.x > q.y && q.x > q.z) { s = d.yz / q.x; face = d.x > 0. ? 1. : 2.; } else if (q.y > q.z) { s = d.xz / q.y; face = 3.; } else { s = d.xy / q.z; face = d.z > 0. ? 4. : 5.; }
    s *= 72.; vec2 id = floor(s); float r = h1(id + face * 91.7);
    if (r > .86) { vec2 p = vec2(h1(id + 3.3 + face), h1(id + 8.1 + face)) * .7 + .15; float mag = pow(h1(id + 17.), 5.), di = length(fract(s) - p) / (.045 + .075 * mag); float tw = .75 + .25 * sin(T * (1. + 3. * r) + r * 90.);
      float lum = dot(c.rgb, vec3(.3, .6, .1)); c.rgb += mix(vec3(.75, .85, 1.), vec3(1., .9, .8), h1(id + 5.)) * exp(-di * di) * (.35 + .9 * mag) * tw * W.z * clear * up * (1. - smoothstep(.25, .8, lum)); }
    // ดวงจันทร์
    float moon = dot(d, MOON); if (moon > .88) { float md = acos(min(moon, 1.)); vec3 u = normalize(cross(vec3(0, 0, 1), MOON)), v = cross(MOON, u); vec2 p = vec2(dot(d, u), dot(d, v)) / .052; float rr = length(p);
      float disc = 1. - smoothstep(.94, 1.03, rr), z = sqrt(max(0., 1. - rr * rr)); float ph = MPH * 6.2831853; float lit = smoothstep(-.10, .14, dot(vec3(p, z), vec3(sin(ph), 0., cos(ph))));
      float sp = .82 + .18 * smoothstep(.35, .6, h1(floor(p * 2.) + 4.) * .5 + .5 * h1(floor(p * 5.)));
      float full = .5 + .5 * cos(ph); c.rgb = mix(c.rgb, vec3(.93, .94, .90) * sp * (lit * .97 + .03), disc * clear * W.z * up); c.rgb += vec3(.55, .65, .85) * (exp(-md * 15.) * .30 + exp(-md * 42.) * .3) * full * W.z * (1. - disc) * clear * up; } }
  // ดวงอาทิตย์: วงขาวจ้า + แฉก
  float vis = max(W.x, W.y) * (1. - W.w) * smoothstep(-.075, .0, SUN.y);
  float sun = dot(d, SUN);
  if (vis > .01 && sun > .42) { // ไกลจากดวงอาทิตย์ไม่ต้องคิด
    float sd = acos(min(sun, 1.)), open = mix(clear, 1., .22); vec3 tint = mix(vec3(1., .985, .95), vec3(1., .80, .42), W.y);
    float core = 1. - smoothstep(.030, .046, sd), halo = exp(-sd * 24.) * 1.1 + exp(-sd * 7.) * .22; float cut = W.y * .75;
    c.rgb += tint * (core * 1.6 * mix(1., .9, W.y) + halo * (1. - cut * .55)) * vis * open * up;
    if (SON > .5) { vec2 q = (n - SXY) * vec2(ASP, 1.); float an = atan(q.y, q.x), di = length(q); float ray = 0.;
      ray += pow(abs(cos(an * 4. + .35)), 90.) * exp(-di * 3.0) + pow(abs(cos(an * 5. + 1.1)), 120.) * exp(-di * 4.6) * .8 + pow(abs(cos(an * 9. + .7)), 60.) * exp(-di * 7.5) * .8;
      c.rgb += tint * ray * .95 * vis * open * (1. - W.y * .7) * smoothstep(.0, .05, di) * up; }
  }
  c.rgb = mix(FOOT, c.rgb, smoothstep(-.06, .015, d.y)) + (h1(gl_FragCoord.xy) - .5) / 255.;
  o = vec4(c.rgb, 1.);
}
