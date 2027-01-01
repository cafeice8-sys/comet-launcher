in vec2 m, m2; in float glow; in float y; in vec2 q; in float b;
out vec4 o;
uniform sampler2D A, B;
uniform float MIXT, PART, ALPHA;
uniform vec3 FOOT, TINT;
void main(){
  if (PART < .5) { o = vec4(y > -.06 ? mix(FOOT, mix(texture(A, m).rgb, texture(B, m2).rgb, MIXT) * glow, smoothstep(-.06, .015, y)) : FOOT, 1.); return; }
  if (PART > 1.5) { o = vec4(vec3(.85, .92, 1.) * b * ALPHA * (1. - texture(B, m).a), 0.); return; }
  float d = length(q); if (d > 1.) discard; float f = 1. - d;
  if (ALPHA < 0.) { float c = 1. - smoothstep(.17, .20, d); o = vec4(vec3(.93, .94, .9) * c * -ALPHA + vec3(.30, .38, .52) * f * f * f * f * -ALPHA * (1. - c), 0.); return; }
  float an = atan(q.y, q.x), c4 = cos(an * 4. + .35), c5 = cos(an * 5. + 1.1), r = pow(c4 * c4, 40.) * f * f + pow(c5 * c5, 50.) * f * f * f;
  o = vec4(TINT * (1.5 * (1. - smoothstep(.055, .085, d)) + .9 * exp(-d * 11.) + .30 * f * f * f + r * .8) * ALPHA, 0.);
}
