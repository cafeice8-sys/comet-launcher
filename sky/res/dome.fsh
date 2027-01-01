// ท้องฟ้าครึ่งทรงกลมกางเป็นวงกลม: กลางภาพ = เหนือหัว ขอบวง = ขอบฟ้า
in vec2 uv;
out vec4 o;
uniform float T;      // เวลา (วินาที)
uniform float STEPS, SEED;
uniform vec3 C0, C1, C2, HZ; // สีขอบล่าง กลาง ยอด และหมอกขอบฟ้า
uniform vec4 P0;      // ความถี่ม่าน, ความคดเคี้ยว, ความหนา, ความสูง
uniform vec4 P1;      // ความชัดของริ้ว, ความถี่ริ้ว, แสงฟุ้ง, ความสว่าง
uniform vec3 SUN;     // ทิศดวงอาทิตย์
uniform vec4 W;       // กลางวัน, เย็น/เช้า, กลางคืน, ฝน
uniform vec4 K;       // ปริมาณเมฆ, จำนวนก้าวเมฆ, ค่าสุ่มของวัน, แสงเหนือเปิดอยู่
const vec2 WIND = vec2(.0150, .0085); // ลมพาเมฆและม่านแสงไปทางเดียวกัน (view.fsh / lite.vsh ใช้ค่าเดียวกัน)
uniform vec4 P2;      // ยืดแกน x, ยืดแกน z, ค่าสุ่ม, จำนวนชั้นม่าน
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y) * 2. - 1.; }
float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }
// สีฟ้าเปล่าๆ (ในเกมใช้สูตรเดียวกันนี้คิดสีหมอกขอบแมพ ภูเขาไกลๆ จะได้กลืนกับฟ้า)
vec3 sky(vec3 d){
  float y = clamp(d.y, 0., 1.), a = dot(normalize(d.xz + 1e-5), normalize(SUN.xz + 1e-5)) * .5 + .5;
  vec3 day = mix(vec3(.47, .74, .97), vec3(.13, .41, .87), smoothstep(0., .34, y)); day = mix(day, vec3(.045, .21, .62), smoothstep(.25, 1., y));
  vec3 warm = mix(vec3(.98, .43, .22), vec3(1., .67, .34), smoothstep(.02, .15, y)); warm = mix(warm, vec3(.86, .80, .78), smoothstep(.13, .33, y));
  vec3 cool = mix(vec3(.72, .42, .50), vec3(.55, .48, .70), smoothstep(0., .22, y));
  vec3 eve = mix(mix(cool, warm, smoothstep(.15, .85, a)), vec3(.35, .55, .80), smoothstep(.20, .72, y)); eve *= mix(.55, 1., smoothstep(-.16, .04, SUN.y));
  vec3 nit = mix(vec3(.020, .034, .070), vec3(.006, .011, .030), smoothstep(0., .5, y));
  vec3 c = mix(nit, day, W.x); c = mix(c, eve, W.y); float g = dot(c, vec3(.3, .55, .15)); return mix(c, vec3(g) * vec3(.80, .86, .95) * .78, W.w);
}
// เมฆก้อน: ความหนาแน่นในชั้นเมฆ
float puff(vec3 p, float hi, float cov){
  vec3 q = (p + vec3(WIND.x, 0., WIND.y) * T) * 2.15 + vec3(K.z * 13.7, 0., K.z * 5.1);
  float big = n3(q * vec3(.55, .3, .55)) * .60 + n3(q * vec3(1.25, .8, 1.25) + 7.) * .40;
  float body = (big - 1. + cov) * 3.1; if (body <= 0.) return 0.; body = min(body, 1.);
  float tall = .22 + .78 * body, prof = smoothstep(0., .09, hi) * (1. - smoothstep(tall * .55, tall, hi));
  // ผิวเป็นกะหล่ำ: คลื่นพับซ้อนสี่ขนาด
  float w = abs(n3(q * 2.9 + 1.) * 2. - 1.) * .44 + abs(n3(q * 6.3 - T * .012) * 2. - 1.) * .28 + abs(n3(q * 13.7 + 5.) * 2. - 1.) * .17 + abs(n3(q * 29. + 2.) * 2. - 1.) * .11;
  return clamp((body * prof * 1.5 - .16 - w * .92) * 1.9, 0., 1.);
}
vec4 clouds(vec3 d, float jit){
  float y = d.y + .045; if (d.y < -.01) return vec4(0);
  float cov = K.x, st = K.y; vec3 acc = vec3(0); float tr = 1.;
  vec3 L = normalize(vec3(SUN.x, max(SUN.y, .06), SUN.z)); float mu = dot(d, normalize(SUN)), lo = W.y;
  vec3 top = mix(vec3(1.), vec3(1.16, .78, .46), lo), base = mix(vec3(.50, .56, .67), vec3(.40, .33, .52), lo);
  float nitef = 1. - clamp(W.x * 1.3 + W.y * 1.05 * smoothstep(-.20, .0, SUN.y), 0., 1.); top = mix(top, vec3(.05, .07, .11), nitef); base = mix(base, vec3(.012, .018, .035), nitef);
  top = mix(top, vec3(.50, .53, .58), W.w * (1. - nitef)); base = mix(base, vec3(.27, .30, .35), W.w * (1. - nitef));
  float span = .42, rim = pow(max(mu, 0.), 7.);
  for (float i = 0.; i < st; i += 1.) {
    float hi = (i + jit) / st, h = 1. + hi * span; vec3 p = vec3(d.x / y * h, hi * span, d.z / y * h);
    float dn = puff(p, hi, cov); if (dn < .01) continue;
    float s1 = puff(p + L * .10, clamp(hi + L.y * .10 / span, 0., 1.), cov), s2 = puff(p + L * .24, clamp(hi + L.y * .24 / span, 0., 1.), cov);
    float li = exp(-(s1 * 1.1 + s2 * .9)) * (.50 + .50 * hi) * (.72 + .28 * dn);
    float od = dn * 30. * span / st / max(y, .16) * .9; float a = 1. - exp(-od * 2.1);
    vec3 c = mix(base, top, clamp(li * 1.55, 0., 1.)) + top * rim * (1. - dn) * .55 * (1. - nitef);
    acc += tr * a * c; tr *= 1. - a; if (tr < .02) break;
  }
  // ไกลสุดขอบฟ้าให้กลืนกับสีฟ้า
  float fade = smoothstep(.0, .10, d.y); float al = (1. - tr);
  return vec4(mix(sky(d) * al, acc, .25 + .75 * smoothstep(.02, .22, d.y)) * fade, al * fade);
}
// เมฆแผ่นบางชั้นสูงตอนเย็น ขอบติดทอง
vec4 sheets(vec3 d){
  if (d.y < .005) return vec4(0); vec2 p = d.xz / (d.y + .05) + WIND * T; vec2 ax = normalize(SUN.xz + 1e-5); p = vec2(dot(p, ax) * 1.5, dot(p, vec2(-ax.y, ax.x)) * .42) + K.z * 3.;
  float f = n1(p * .9) * .55 + n1(p * 2.3) * .28 + n1(p * 5.1) * .13 + n1(p * 11.) * .06;
  float m = smoothstep(.02, .30, f), edge = smoothstep(.0, .07, f) * (1. - smoothstep(.07, .24, f)); float s = pow(max(dot(d, normalize(SUN)), 0.), 2.5);
  vec3 c = mix(vec3(.47, .38, .58), vec3(1.25, .74, .36), edge * (.35 + .9 * s)); c *= mix(.5, 1., smoothstep(-.14, .04, SUN.y));
  float fd = smoothstep(.02, .10, d.y) * (1. - smoothstep(.45, .8, d.y)); return vec4(c, 1.) * max(m * .82, edge) * fd;
}
vec3 aurora(vec3 d, float jit);
vec3 aurora(vec3 d, float jit){
  float cotEl = length(d.xz) / (d.y + .10);
  vec3 col = vec3(0); float sd = P2.z, dt = 1. / STEPS, H = P0.w;
  float slow = T * .010;
  for (float i = 0.; i < STEPS; i += 1.) {
    float s = (i + jit) * dt, k = s * s, dh = 2. * s * dt * H;   // ก้าวถี่ตรงขอบล่างที่สว่าง
    float h = 1. + k * H;
    vec2 p = (d.xz / (d.y + .10) * h + WIND * T * 1.25) * P2.xy + sd * vec2(17.3, 9.1);
    // ม่าน = เส้นชั้นความสูงของสนามคลื่นที่โดนบิด
    vec2 w = vec2(n1(p * .55 + vec2(slow, 3.1)), n1(p * .55 + vec2(7.7, -slow)));
    vec2 w2 = vec2(n1(p * 1.9 + w * 1.5 + T * .021), n1(p * 1.9 - w * 1.5 - T * .017 + 5.));
    vec2 g = p * P0.x + w * P0.y + w2 * P0.y * .17;
    float f = n1(g + sd) + .42 * n1(g * 1.9 - slow * 2. + 11.);
    float tw = P0.z + dh * cotEl * P0.x * .75;
    float sheet = 0., rep = P2.w;
    float e = abs(fract(f * rep + .25) - .5) / rep;   // หลายชั้นซ้อนกัน
    sheet = exp(-e * e / (tw * tw)) * P0.z / tw;
    float veil = exp(-abs(f) * 2.6);
    // ริ้วแนวตั้ง: ขึ้นกับตำแหน่งบนพื้นอย่างเดียว เลยยืดขึ้นฟ้าเป็นเส้น
    float ry = n1(p * P1.y + w2 * 2. + T * .05) * .6 + n1(p * P1.y * 2.7 - T * .08) * .4;
    float bl = dh * cotEl * P1.y * .55; ry *= 1. / (1. + bl * bl); float ray = 1. + P1.x * ry * 1.9; ray = max(ray, .0);
    float patchy = smoothstep(-.75, .35, n1(p * .42 + w * .6 - slow * 1.6 + 31.));
    float foot = k * H + (n1(p * 1.3 + 50.) * .5 + .5) * .05;
    float tall = H * (.16 + .20 * max(0., ry * P1.x + .55));
    float prof = smoothstep(.02, .085, foot) * exp(-max(foot - .07, 0.) / tall);
    float dens = (sheet * ray * 1.25 + veil * P1.z * (.6 + .4 * ray)) * patchy * prof;
    float c = clamp(foot / (H * .62), 0., 1.);
    vec3 em = mix(mix(C0, C1, smoothstep(0., .30, c)), C2, smoothstep(.22, .85, c));
    col += em * dens * dh;
  }
  float far = smoothstep(.015, .20, d.y);
  col *= P1.w * 6.2 * far * (1. + .5 * cotEl * .12);
  // ไล่ให้ขาวนวลตรงที่สว่างจัดแบบภาพถ่าย
  float l = max(col.r, max(col.g, col.b)); col = col / (1. + l * .55); col += vec3(l * l) * .045 / (1. + l * l * .3);
  // หมอกสีขอบฟ้า
  float hz = pow(1. - clamp(d.y, 0., 1.), 5.), side = .5 + .5 * n1(d.xz * 1.1 + sd * 3.);
  col += HZ * (hz * (.35 + .65 * side) * .80 + .30);
  return max(col, 0.);
}
void main(){
  vec2 q = uv * 2. - 1.; float r = length(q);
  if (r > 1.03) { o = vec4(0); return; }
  float el = (1. - min(r, 1.)) * 1.5707963;
  vec2 a = r > 1e-5 ? q / r : vec2(1, 0);
  vec3 d = vec3(a.x * cos(el), sin(el), a.y * cos(el));
  float jit = h1(gl_FragCoord.xy + SEED * 97.);
  vec3 c = sky(d); float ca = 0.;
  if (W.z > .001 && K.w > 0.) c += aurora(d, .15 + .7 * jit) * W.z * K.w;
  if (W.y > .001) {
    // ลำแสงพุ่งขึ้นจากดวงอาทิตย์
    vec3 s = normalize(vec3(SUN.x, max(SUN.y, -.02), SUN.z)), u = normalize(cross(vec3(0, 1, 0), s)), v = cross(s, u); vec2 g = vec2(dot(d, u), dot(d, v)); float an = atan(g.x, g.y), di = length(g);
    float be = smoothstep(.0, .55, n1(vec2(an * 5.5 + K.z * 9., T * .012)) * .7 + n1(vec2(an * 13., T * .02 + 4.)) * .4 + .12);
    c += vec3(1., .80, .55) * be * smoothstep(.10, .30, di) * (1. - smoothstep(.5, 1.05, di)) * step(0., dot(d, s)) * .20 * W.y * (1. - W.w);
    vec4 h = sheets(d) * W.y * (1. - W.w); c = c * (1. - h.a) + h.rgb; ca = h.a * .75;
  }
  // แสงนวลรอบดวงอาทิตย์
  float mu = max(dot(d, normalize(SUN)), 0.); c += mix(vec3(.55, .62, .70), vec3(1., .50, .20), W.y) * (pow(mu, 60.) * .35 + pow(mu, 9.) * .12) * max(W.x, W.y) * (1. - W.w);
  if (K.x > .01) { vec4 k = clouds(d, .2 + .6 * jit); c = c * (1. - k.a) + k.rgb; ca = 1. - (1. - ca) * (1. - k.a); }
  o = vec4(clamp(c + (jit - .5) / 255., 0., 1.), ca);
}
