/**
 * Shaders for the venom button.
 *
 * Seen from straight above, the button is a thick rounded capsule of black goo and
 * every tendril is a chain of 3D tapered tubes. A smooth union melts tubes into each
 * other and into the capsule, so they grow out of it like liquid instead of being
 * stuck on. Each pixel marches down its column to the first surface, takes the
 * normal there and shades it as glossy black: a studio of soft lights reflected with
 * Fresnel, a tight key highlight, a lacquer band on the capsule face, a moving rim
 * glint, and a silver embossed label.
 */
export const NP = 14 // points per tendril
export const MAX_BRIDGE = 9 // webbing struts between neighbouring tendrils
export const MAX_RIPPLE = 6

export const VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

export const frag = (maxStrands: number) => `#version 300 es
precision highp float;
precision highp int;
#define MAXS ${maxStrands}
#define NP ${NP}
#define MAXB ${MAX_BRIDGE}
#define MAXR ${MAX_RIPPLE}
#define K_STRAND 2.5
#define K_BODY 6.0

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec4 uBtn;          // centre x, centre y, half width, half height (css px)
uniform vec4 uSlab;         // thickness, bevel radius, dome, lift
uniform int uN;
uniform vec4 uP[MAXS * NP]; // tendril points: x, y, z, radius
uniform vec4 uBB[MAXS];     // tendril 2D bounds
uniform vec4 uMd[MAXS];     // swelling where a tendril leaves the capsule: x, y, height, width
uniform vec4 uMdD[MAXS];    // its direction x, y and elongation
uniform int uNB;
uniform vec4 uBr[MAXB * 3]; // webbing struts: 3 points each
uniform vec4 uRip[MAXR];    // ripples: x, y, age, amplitude
uniform float uZTop;
uniform sampler2D uLabel;
uniform vec4 uLabelBox;     // centre x, centre y, half width, half height
uniform vec2 uLabelTx;      // label texel size
uniform float uLabelAmt;
uniform vec4 uGlow;         // rgb, alpha

out vec4 outC;

uint gMask[MAXS];
bool gBr[MAXB];
const vec3 KEY = vec3(-0.4512, -0.5615, 0.6935);

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float sdPill(vec2 q, vec2 b) { return length(vec2(max(abs(q.x) - (b.x - b.y), 0.0), q.y)) - b.y; }

// x: 2D distance to the capsule outline, y: how far its surface is pushed up here
vec2 surface(vec2 p) {
  float d = sdPill(p - uBtn.xy, uBtn.zw);
  if (d > 100.0) return vec2(d, 0.0);
  float inner = clamp(-d / uBtn.w, 0.0, 1.0);
  float up = uSlab.z * (1.0 - (1.0 - inner) * (1.0 - inner));
  float bump = 0.0;
  for (int i = 0; i < MAXS; i++) {
    if (i >= uN) break;
    vec4 m = uMd[i];
    if (m.z <= 0.0) continue;
    vec4 md = uMdD[i];
    vec2 dp = p - m.xy;
    float along = dot(dp, md.xy) - m.w * md.z * 0.7;
    float across = dp.x * md.y - dp.y * md.x;
    float wa = m.w * (1.0 + md.z);
    bump += m.z * exp(-across * across / (2.0 * m.w * m.w) - along * along / (2.0 * wa * wa));
  }
  for (int i = 0; i < MAXR; i++) {
    vec4 r = uRip[i];
    if (r.w <= 0.0) continue;
    float ring = length(p - r.xy) - r.z * 120.0;
    bump += r.w * 2.4 * exp(-ring * ring / 90.0) * exp(-r.z * 3.2);
  }
  return vec2(d, up + bump * smoothstep(1.0, -14.0, d));
}

float sdBody(vec2 s, float z) {
  float hz = 0.5 * uSlab.x;
  float zc = uSlab.w + hz;
  float re = min(uSlab.y, hz);
  vec2 w = vec2(s.x + re, abs(z - zc) - hz + re);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - re - s.y;
}
float sdTube(vec3 p, vec4 a, vec4 b) {
  vec3 pa = p - a.xyz, ba = b.xyz - a.xyz;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h) - mix(a.w, b.w, h);
}

float map(vec3 p, vec2 s, out float dB, out float dS) {
  dB = sdBody(s, p.z);
  float ds = 1e5;
  for (int i = 0; i < MAXS; i++) {
    if (i >= uN) break;
    uint m = gMask[i];
    if (m == 0u) continue;
    float dd = 1e5;
    for (int j = 0; j < NP - 1; j++) {
      if ((m & (1u << uint(j))) == 0u) continue;
      dd = min(dd, sdTube(p, uP[i * NP + j], uP[i * NP + j + 1]));
    }
    ds = smin(ds, dd, K_STRAND);
  }
  for (int b = 0; b < MAXB; b++) {
    if (b >= uNB) break;
    if (!gBr[b]) continue;
    vec4 a = uBr[b * 3], m = uBr[b * 3 + 1], c = uBr[b * 3 + 2];
    ds = smin(ds, min(sdTube(p, a, m), sdTube(p, m, c)), K_STRAND * 0.6);
  }
  dS = ds;
  return smin(dB, ds, K_BODY);
}

// Rectangular soft light seen in direction c
float light(vec3 R, vec3 c, vec2 size, float soft) {
  float cd = dot(R, c);
  if (cd <= 0.0) return 0.0;
  vec3 up = abs(c.z) > 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
  vec3 t1 = normalize(cross(c, up));
  vec3 t2 = cross(t1, c);
  vec2 q = abs(vec2(dot(R, t1), dot(R, t2)) / cd) / size;
  return (1.0 - smoothstep(soft, 1.0, q.x)) * (1.0 - smoothstep(soft, 1.0, q.y));
}
vec3 env(vec3 R) {
  vec3 c = vec3(0.0015);
  c += 7.0 * light(R, normalize(vec3(-0.96, 0.08, 0.22)), vec2(0.75, 0.04), 0.65);
  c += 5.0 * light(R, normalize(vec3(0.95, -0.12, 0.25)), vec2(0.75, 0.04), 0.65);
  c += 6.0 * light(R, normalize(vec3(-0.42, -0.55, 0.72)), vec2(0.08, 0.08), 0.45);
  c += 4.0 * light(R, normalize(vec3(0.45, 0.55, 0.75)), vec2(0.06, 0.06), 0.45);
  c += vec3(0.1) * smoothstep(0.5, 1.0, R.z);
  float low = 1.0 - smoothstep(-0.05, 0.22, R.z);
  c += vec3(0.5, 0.05, 0.06) * 0.45 * low;  // red bounce from the page
  return c;
}

vec3 shadeLabel(vec2 lu) {
  vec2 tx = uLabelTx;
  float mx = texture(uLabel, lu + vec2(tx.x, 0.0)).a - texture(uLabel, lu - vec2(tx.x, 0.0)).a;
  float my = texture(uLabel, lu + vec2(0.0, tx.y)).a - texture(uLabel, lu - vec2(0.0, tx.y)).a;
  float t = clamp((lu.y - 0.32) / 0.36, 0.0, 1.0);
  float grad = t < 0.5 ? mix(1.1, 0.75, t * 2.0) : mix(0.62, 0.95, (t - 0.5) * 2.0);
  vec3 col = vec3(0.9, 0.91, 0.94) * grad;
  float edge = clamp(length(vec2(mx, my)) * 1.6, 0.0, 1.0);
  float facing = dot(normalize(vec2(mx, my) + 1e-5), normalize(KEY.xy));
  col *= 1.0 - 0.25 * edge * smoothstep(0.0, 0.8, -facing);
  col += vec3(0.55) * edge * smoothstep(0.1, 0.9, facing);
  return col;
}

vec3 shade(vec2 p, vec3 N, float st) {
  vec3 V = vec3(0.0, 0.0, 1.0);
  float NdV = clamp(N.z, 0.03, 1.0);
  vec3 R = reflect(-V, N);
  float F = 0.04 + 0.96 * pow(1.0 - NdV, 5.0);
  // slight dispersion so the edges of the goo shimmer
  vec3 dn = vec3(N.xy, 0.0) * 0.06;
  vec3 spec = vec3(env(normalize(R + dn)).r, env(R).g, env(normalize(R - dn)).b) * F;
  vec3 H = normalize(KEY + V);
  float NdH = max(dot(N, H), 0.0);
  float a2 = mix(0.012, 0.0025, st);
  float D = a2 / (3.14159 * pow(NdH * NdH * (a2 - 1.0) + 1.0, 2.0));
  spec += vec3(0.92, 0.95, 1.0) * D * F * 0.6;
  vec3 col = vec3(0.0008) * (1.0 + 2.0 * max(dot(N, KEY), 0.0)) + spec;

  // Capsule face: a soft lacquer reflection across its upper half
  vec2 bq = (p - uBtn.xy) / uBtn.zw + N.xy * 1.4;
  float bx = (p.x - uBtn.x) / (uBtn.z - uBtn.w * 0.4);
  float band = (1.0 - smoothstep(0.78, 1.0, abs(bx))) * smoothstep(-0.98, -0.62, bq.y) * (1.0 - smoothstep(-0.3, 0.02, bq.y));
  col += vec3(0.88, 0.9, 1.0) * 0.11 * band * (1.0 - st) * smoothstep(0.7, 0.97, N.z);

  // Bevel rim light and a glint that travels round the capsule
  float bevel = 1.0 - smoothstep(0.3, 0.86, N.z);
  vec2 nd = normalize(N.xy + 1e-5);
  float rimL = pow(max(dot(nd, vec2(-0.6, -0.8)), 0.0), 2.0);
  float rimR = pow(max(dot(nd, vec2(0.8, 0.6)), 0.0), 3.0) * 0.55;
  vec2 cq = (p - uBtn.xy) / uBtn.zw;
  float glint = pow(0.5 + 0.5 * cos(atan(cq.y, cq.x) - uTime * 0.9), 28.0);
  col += (vec3(0.82, 0.9, 1.0) * rimL + vec3(1.0, 0.92, 0.86) * rimR + vec3(1.3) * glint) * bevel * 0.5 * (1.0 - st);

  if (uLabelAmt > 0.0) {
    vec2 lu = (p - uLabelBox.xy) / (2.0 * uLabelBox.zw) + 0.5;
    if (lu.x > 0.0 && lu.y > 0.0 && lu.x < 1.0 && lu.y < 1.0) {
      float m = texture(uLabel, lu).a * (1.0 - smoothstep(0.15, 0.5, st)) * uLabelAmt * smoothstep(0.6, 0.9, N.z);
      if (m > 0.002) col = mix(col, shadeLabel(lu), m);
    }
  }
  return col;
}

vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;

  // Which tube segments can matter for this pixel
  for (int i = 0; i < MAXS; i++) {
    gMask[i] = 0u;
    if (i >= uN) continue;
    vec4 bb = uBB[i];
    if (p.x < bb.x || p.y < bb.y || p.x > bb.z || p.y > bb.w) continue;
    uint m = 0u;
    for (int j = 0; j < NP - 1; j++) {
      vec4 a = uP[i * NP + j], b = uP[i * NP + j + 1];
      vec2 pa = p - a.xy, ba = b.xy - a.xy;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
      if (length(pa - ba * h) - max(a.w, b.w) < K_BODY + 2.0) m |= (1u << uint(j));
    }
    gMask[i] = m;
  }
  for (int b = 0; b < MAXB; b++) {
    gBr[b] = false;
    if (b >= uNB) continue;
    vec2 lo = min(min(uBr[b * 3].xy, uBr[b * 3 + 1].xy), uBr[b * 3 + 2].xy) - K_STRAND - 3.0;
    vec2 hi = max(max(uBr[b * 3].xy, uBr[b * 3 + 1].xy), uBr[b * 3 + 2].xy) + K_STRAND + 3.0;
    gBr[b] = all(greaterThan(p, lo)) && all(lessThan(p, hi));
  }

  // Far from the capsule and from every tube: nothing to march, only glow
  bool any = false;
  for (int i = 0; i < MAXS; i++) { if (i >= uN) break; any = any || gMask[i] != 0u; }
  for (int b = 0; b < MAXB; b++) { if (b >= uNB) break; any = any || gBr[b]; }
  float d2 = sdPill(p - uBtn.xy, uBtn.zw);
  float z = uZTop, minD = 1e5, dB, dS;
  bool hit = false;
  if (!any && d2 > 22.0) {
    minD = d2;
  } else {
    vec2 s = surface(p);
    for (int i = 0; i < 56; i++) {
      float d = map(vec3(p, z), s, dB, dS);
      minD = min(minD, d);
      if (d < 0.02) { hit = true; break; }
      z -= max(d * 0.85, 0.01);
      if (z < 0.0) break;
    }
  }

  vec3 col = vec3(0.0);
  float a = 0.0;
  if (hit) {
    vec3 pos = vec3(p, z);
    const vec2 k = vec2(1.0, -1.0);
    const float e = 0.3;
    float t0, t1;
    vec3 n = k.xyy * map(pos + k.xyy * e, surface(pos.xy + k.xy * e), t0, t1)
           + k.yyx * map(pos + k.yyx * e, surface(pos.xy + k.yy * e), t0, t1)
           + k.yxy * map(pos + k.yxy * e, surface(pos.xy + k.yx * e), t0, t1)
           + k.xxx * map(pos + k.xxx * e, surface(pos.xy + k.xx * e), t0, t1);
    col = shade(p, normalize(n), smoothstep(-1.5, 1.5, dB - dS));
    a = 1.0;
  } else {
    a = clamp(0.5 - minD * uDpr, 0.0, 1.0);
    col = vec3(0.012);
  }
  col = pow(aces(col * 0.95), vec3(1.0 / 2.2));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;

  // Under the goo: a soft dark halo and the coloured glow round the capsule
  float halo = hit ? 0.0 : 0.4 * exp(-max(minD, 0.0) / 5.0);
  float gd = max(sdPill(p - uBtn.xy, uBtn.zw), 0.0);
  float ga = uGlow.a * (exp(-gd / 14.0) * 0.7 + exp(-gd / 46.0) * 0.3);
  vec3 under = uGlow.rgb * ga * (1.0 - halo);
  float underA = ga + halo * (1.0 - ga);
  outC = vec4(col * a + under * (1.0 - a), a + underA * (1.0 - a));
}`
