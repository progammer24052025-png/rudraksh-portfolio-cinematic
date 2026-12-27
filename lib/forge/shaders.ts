/**
 * "The forge": certificates as thin foil plates that burn into one another.
 *
 * One burn field, f(p), says when the fire reaches each point of the plate. The plate
 * shader uses it to cut the old sheet away, heat the edge and cool the new sheet. The ember
 * shader uses the same f(p) to know when and where each spark leaves the fire, so 1,400
 * embers stay glued to the burning edge with no work on the CPU.
 */
const COMMON = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uIgn;     // where the fire starts, in plate units
uniform float uSpan;   // farthest distance the fire has to travel
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// Whole-number hash: neighbouring cells agree exactly on their shared corners, so no seams
float cell(ivec2 p){
  uvec2 q = uvec2(p) * uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  n ^= n >> 15;
  return float((n * 2246822519u) >> 8) / 16777215.;
}
float noise(vec2 p){
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(cell(i), cell(i + ivec2(1, 0)), f.x), mix(cell(i + ivec2(0, 1)), cell(i + ivec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; }
  return v;
}
/** Time (0..1) at which the fire reaches p */
float burnAt(vec2 p){ return length(p - uIgn) / uSpan * .72 + fbm(p * 3.1 + 11.) * .34 - .06; }
`

export const PLATE_VERT = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`

export const PLATE_FRAG = `${COMMON}
uniform vec2 uRes;
uniform float uUnit;    // pixels per unit
uniform float uCam;     // camera distance
uniform mat3 uRot;
uniform float uT;       // burn progress
uniform float uBurning; // 1 until the new sheet has cooled
uniform vec2 uHalfA, uHalfB;
uniform float uHasA;
uniform sampler2D uTexA, uTexB;
uniform vec3 uLight;    // light position in plate units
uniform float uLightOn;
uniform float uTime;
out vec4 outColor;

float box(vec2 p, vec2 h){ vec2 d = abs(p) - h + .035; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .035; }
vec2 hit(vec3 ro, vec3 rd, float z){ return ro.xy + rd.xy * ((z - ro.z) / rd.z); }

void main(){
  vec2 s = (gl_FragCoord.xy - uRes * .5) / uUnit;
  mat3 inv = transpose(uRot);
  vec3 ro = inv * vec3(0, 0, uCam);
  vec3 rd = inv * normalize(vec3(s, -uCam));
  vec2 p = hit(ro, rd, 0.);
  float aa = 1.5 / uUnit;

  // Texture reads happen outside branches so their mip levels stay correct
  vec3 texA = texture(uTexA, p / uHalfA * vec2(.5, -.5) + .5).rgb;
  vec3 texB = texture(uTexB, p / uHalfB * vec2(.5, -.5) + .5).rgb;

  float f = uBurning > .5 ? burnAt(p) : 0.;
  float ahead = uBurning > .5 ? f - uT : -1.;          // > 0: the fire hasn't arrived yet
  float left = smoothstep(-.004, .004, ahead);
  float covA = uHasA * smoothstep(aa, -aa, box(p, uHalfA)) * left;
  float covB = smoothstep(aa, -aa, box(p, uHalfB)) * (1. - left);

  // Old sheet: browns, then chars, as the edge gets close
  vec3 colA = texA * mix(vec3(1), vec3(.55, .3, .16), smoothstep(.2, .05, ahead));
  colA *= smoothstep(.0, .055, ahead) * .97 + .03;
  // New sheet: comes out glowing and cools with distance from the fire
  float cool = uBurning > .5 ? exp(min(ahead, 0.) * 7.) * (1. - left) : 0.;
  float mottled = .55 + .9 * noise(p * 9. + uTime * .4);
  vec3 colB = texB * (1. - .55 * cool) + vec3(1.35, .26, .05) * cool * mottled;

  vec3 col = colA * covA + colB * covB;
  float cov = covA + covB;

  // Foil: a crimson-to-gold interference sheen that slides as the plate tilts
  vec3 n = vec3(0, 0, 1);
  vec3 q = vec3(p, 0);
  vec3 L = normalize(uLight - q);
  vec3 V = normalize(ro - q);
  float spec = pow(max(dot(n, normalize(L + V)), 0.), 60.);
  float fall = exp(-dot(uLight.xy - p, uLight.xy - p) * 1.1) * uLightOn;
  float ph = dot(p, vec2(1.5, 1.)) * 2.4 + V.x * 7. - V.y * 5.;
  vec3 foil = .5 + .5 * cos(6.283 * (ph * vec3(.32, .36, .42) + vec3(0., .12, .3)));
  float grain = .75 + .25 * sin((p.x * .8 - p.y) * 210.);
  float sweep = exp(-pow(fract(ph * .16 + .35) - .5, 2.) * 90.);
  float gloss = cov * (1. - cool * .8);
  // White paper needs far less shine than dark paper to stay readable
  float paper = dot(col, vec3(.3, .59, .11));
  float shine = mix(1., .3, smoothstep(.3, .9, paper));
  col = mix(col, col * (.62 + .62 * foil), gloss * grain * shine * (.08 + .3 * fall));
  col += (vec3(1., .94, .88) * (spec * .28 * uLightOn + sweep * .09)) * gloss * shine;
  // Shade away from the light a little, so tilt reads as depth
  col *= mix(1., .9 + .14 * fall, uLightOn * .8);
  // Bevel: thin bright line just inside the rim
  float rimB = box(p, uHalfB);
  col += vec3(1., .5, .42) * smoothstep(.012, .0, abs(rimB + .008)) * covB * (.16 + .5 * fall);

  // Plate thickness, seen when it tilts
  for (int i = 1; i <= 6 && cov < .99; i++) {
    vec2 b = hit(ro, rd, -float(i) * .011);
    float g = uBurning > .5 ? burnAt(b) - uT : -1.;
    float e = max(uHasA * smoothstep(aa, -aa, box(b, uHalfA)) * step(0., g), smoothstep(aa, -aa, box(b, uHalfB)) * step(g, 0.));
    vec3 metal = mix(vec3(.34, .07, .07), vec3(.05, .02, .025), float(i) / 6.) * (1. + 1.4 * uLightOn);
    col += metal * e * (1. - cov);
    cov += e * (1. - cov);
  }

  // The fire itself
  if (uBurning > .5) {
    float on = max(uHasA * smoothstep(aa, -aa, box(p, uHalfA)), smoothstep(aa, -aa, box(p, uHalfB)));
    float flick = .75 + .5 * noise(p * 14. + vec2(0, -uTime * 3.));
    float core = exp(-abs(ahead) * 150.) * flick;
    float halo = exp(-abs(ahead) * 26.) * flick;
    vec3 fire = vec3(1., .86, .55) * core * 1.5 + vec3(1., .24, .04) * halo * .85;
    col += fire * on;
    cov = max(cov, on * clamp(core + halo * .8, 0., 1.));
  }
  outColor = vec4(min(col, vec3(1.)) , clamp(cov, 0., 1.));
}`

export const EMBER_VERT = `${COMMON}
uniform vec2 uRes;
uniform float uUnit, uCam, uClock, uDur, uDpr, uHasA;
uniform mat3 uRot;
uniform vec2 uHalfA, uHalfB;
uniform vec2 uRange;   // burn progress at the start and the end
out vec3 vCol;
float r(float k){ return hash(vec2(float(gl_VertexID) * .0137 + k * 3.17, k * 7.91 + float(gl_VertexID % 97) * .021)); }
void main(){
  gl_Position = vec4(9, 9, 9, 1);
  gl_PointSize = 0.;
  vCol = vec3(0);
  vec2 h = max(uHalfA * uHasA, uHalfB);
  vec2 p = (vec2(r(1.), r(2.)) * 2. - 1.) * h;
  bool inside = all(lessThan(abs(p), uHalfB)) || (uHasA > .5 && all(lessThan(abs(p), uHalfA)));
  if (!inside) return;
  float born = (burnAt(p) - uRange.x) / (uRange.y - uRange.x) * uDur;
  float life = .5 + 1.5 * r(3.) * r(3.);
  float age = uClock - born;
  if (age < 0. || age > life) return;
  float k = age / life;
  vec2 out2 = normalize(p - uIgn + 1e-4);
  vec3 v = vec3(out2 * (.1 + .35 * r(4.)) + vec2((r(5.) - .5) * .5, .18 + .5 * r(6.)), .25 + 1.1 * r(7.));
  vec3 q = vec3(p, 0) + v * age * (1. - .35 * k);
  q.x += sin(age * (4. + 5. * r(8.)) + r(9.) * 6.3) * .05 * age;
  q.y += .32 * age * age;                      // hot air lifts it
  q = uRot * q;
  vec2 s = q.xy * uCam / (uCam - q.z);
  gl_Position = vec4(s * uUnit / (uRes * .5), 0, 1);
  float size = mix(1.4, 5., pow(r(10.), 4.)) * (1. - k * .7) * uCam / (uCam - q.z);
  gl_PointSize = size * uDpr * 2.4;
  float fade = (1. - k) * smoothstep(0., .06, age);
  vCol = mix(mix(vec3(1., .85, .5), vec3(1., .3, .05), smoothstep(0., .4, k)), vec3(.55, .03, .02), smoothstep(.4, 1., k)) * fade;
}`

export const EMBER_FRAG = `#version 300 es
precision highp float;
in vec3 vCol;
out vec4 outColor;
void main(){
  float d = length(gl_PointCoord - .5) * 2.;
  float a = smoothstep(1., 0., d);
  // No alpha of its own: light added over whatever is behind
  outColor = vec4(vCol * (a * a * a * 1.6 + smoothstep(.42, .3, d)), 0);
}`
