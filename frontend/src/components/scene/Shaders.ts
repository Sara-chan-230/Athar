// Custom GLSL shaders for Athar:
// 1. Procedural Sky + Stars + Moonlight + Sunrise Horizon + Clouds
// 2. 2D GPU Wave Equation Simulation (interactive pointer + Stage 4 impact ripples)
// 3. Lake Surface (sky/mountain/cloud reflections, Fresnel, sun shimmer path, golden waves)
// 4. Solar Sphere Plasma + Volumetric Light Rays + Analytical SDF Athar Logo Morph

export const SKY_SAMPLE_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise2D(p);
    p *= 2.04;
    a *= 0.5;
  }
  return v;
}

vec3 sampleAtharSky(
  vec3 dir,
  vec3 sunDir,
  float daylight,
  float dawnFactor,
  float starFactor,
  float cloudGlow,
  float nightFinal,
  float time
) {
  vec3 d = normalize(dir);
  float elev = clamp(d.y, 0.0, 1.0);
  float horizBand = pow(1.0 - clamp(abs(d.y), 0.0, 1.0), 5.0);

  // Brand tokens in linear-friendly RGB
  vec3 colNight     = vec3(0.102, 0.063, 0.200); // #1A1033
  vec3 colDeep      = vec3(0.176, 0.106, 0.412); // #2D1B69
  vec3 colMajorelle = vec3(0.357, 0.180, 0.898); // #5B2EE5
  vec3 colLavender  = vec3(0.769, 0.710, 0.992); // #C4B5FD
  vec3 colBlush     = vec3(0.976, 0.659, 0.831); // #F9A8D4
  vec3 colCoral     = vec3(1.000, 0.420, 0.420); // #FF6B6B
  vec3 colSnow      = vec3(0.973, 0.969, 1.000); // #F8F7FF
  vec3 colMist      = vec3(0.914, 0.898, 1.000); // #E9E5FF

  // Stage 1 (Fajr) -> Stage 2-3 (Dawn) -> Stage 3-4 (Daylight)
  vec3 fajrZenith = vec3(0.055, 0.035, 0.135);
  vec3 fajrMid    = colNight;
  vec3 fajrHoriz  = mix(colDeep, vec3(0.28, 0.14, 0.36), 0.45);

  vec3 dawnZenith = colDeep;
  vec3 dawnMid    = mix(colMajorelle, colLavender, 0.55);
  vec3 dawnHoriz  = mix(colBlush, colCoral, 0.35);

  vec3 dayZenith  = mix(colDeep, colMajorelle, 0.52);
  vec3 dayMid     = colLavender;
  vec3 dayHoriz   = mix(colMist, colSnow, 0.6);

  vec3 zenith = mix(fajrZenith, dawnZenith, dawnFactor);
  zenith = mix(zenith, dayZenith, daylight * (1.0 - dawnFactor * 0.4));

  vec3 mid = mix(fajrMid, dawnMid, dawnFactor);
  mid = mix(mid, dayMid, daylight * 0.85);

  vec3 horiz = mix(fajrHoriz, dawnHoriz, dawnFactor);
  horiz = mix(horiz, dayHoriz, daylight * 0.78);

  vec3 sky = mix(horiz, mid, smoothstep(0.0, 0.24, elev));
  sky = mix(sky, zenith, smoothstep(0.20, 0.85, elev));

  // Pre-dawn & sunrise coral-orange glow centered behind the sun direction
  float sunDot = max(dot(d, normalize(sunDir)), 0.0);
  float horizonSunGlow = pow(sunDot, 5.0) * (1.0 - smoothstep(0.0, 0.55, elev));
  float preDawnGlow = (1.0 - daylight * 0.4) * pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(sunDir.x, 0.0, sunDir.z))), 0.0), 6.0) * horizBand;
  sky += colCoral * (horizonSunGlow * 0.52 + preDawnGlow * 0.35) * (1.0 - nightFinal);
  sky += vec3(1.0, 0.72, 0.52) * pow(sunDot, 22.0) * 0.42 * (1.0 - nightFinal);

  // Subtle moonlight highlight in Stage 1 upper right sky
  if (starFactor > 0.02) {
    vec3 moonDir = normalize(vec3(0.45, 0.42, -0.78));
    float mDot = max(dot(d, moonDir), 0.0);
    sky += colLavender * pow(mDot, 180.0) * 0.75 * starFactor;
    sky += colLavender * pow(mDot, 16.0) * 0.14 * starFactor;
  }

  // Scattered stars in Stage 1 (and faint quiet stars in Stage 6 Night)
  float totalStars = max(starFactor, nightFinal * 0.35);
  if (totalStars > 0.01 && d.y > 0.02) {
    vec2 starUv = d.xz / (d.y + 0.32) * 54.0;
    vec2 id = floor(starUv);
    vec2 gv = fract(starUv) - 0.5;
    float rnd = hash21(id);
    if (rnd > 0.955) {
      float dist = length(gv);
      float twinkle = 0.65 + 0.35 * sin(time * (1.4 + rnd * 2.2) + rnd * 60.0);
      float star = smoothstep(0.18, 0.0, dist) * twinkle;
      sky += colSnow * star * totalStars * 0.9;
    }
  }

  // Soft procedural atmospheric clouds catching pink/orange dawn light
  if (d.y > 0.03 && nightFinal < 0.95) {
    vec2 cloudUv = d.xz / (d.y + 0.18) * 1.45 + vec2(time * 0.008, -time * 0.004);
    float cNoise = fbm2(cloudUv);
    float cloudMask = smoothstep(0.48, 0.76, cNoise) * smoothstep(0.03, 0.25, d.y) * (1.0 - smoothstep(0.55, 0.92, d.y));
    vec3 cloudDark = mix(colNight, colDeep, 0.6);
    vec3 cloudLit = mix(colBlush, colSnow, daylight * 0.65);
    cloudLit = mix(cloudLit, colCoral, pow(sunDot, 4.0) * 0.45);
    vec3 cloudCol = mix(cloudDark, cloudLit, clamp(cloudGlow + daylight * 0.45, 0.12, 1.0));
    sky = mix(sky, cloudCol, cloudMask * 0.58 * (1.0 - nightFinal));
  }

  // Stage 6 final transformation: serene Night (#1A1033) with subtle #2D1B69 radial aura
  if (nightFinal > 0.001) {
    float centerGlow = pow(max(dot(d, normalize(sunDir)), 0.0), 4.0);
    vec3 finalNight = mix(colNight, colDeep, centerGlow * 0.75);
    sky = mix(sky, finalNight, nightFinal);
  }

  return sky;
}
`;

export const SKY_VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldDir;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const SKY_FRAGMENT_SHADER = /* glsl */ `
precision highp float;
uniform vec3 uSunDir;
uniform float uDaylight;
uniform float uDawnFactor;
uniform float uStarFactor;
uniform float uCloudGlow;
uniform float uNightFinal;
uniform float uTime;

varying vec3 vWorldDir;

${SKY_SAMPLE_GLSL}

void main() {
  vec3 col = sampleAtharSky(
    vWorldDir,
    uSunDir,
    uDaylight,
    uDawnFactor,
    uStarFactor,
    uCloudGlow,
    uNightFinal,
    uTime
  );
  gl_FragColor = vec4(col, 1.0);
}
`;

export const SIM_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const SIM_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform sampler2D uTexture;
uniform vec2 uTexelSize;
uniform float uDamping;
uniform float uUsePackedByte;

uniform vec4 uDrops[4]; // xy = uv, z = strength, w = radius
uniform int uDropCount;

uniform float uRippleFactor; // Stage 4 expanding sun-reflection ripples
uniform vec2 uSunReflectUv;
uniform float uTime;

varying vec2 vUv;

vec2 encode16(float v) {
  float n = clamp(v * 0.5 + 0.5, 0.0, 0.99999);
  float hi = floor(n * 255.0) / 255.0;
  float lo = fract(n * 255.0);
  return vec2(hi, lo);
}

float decode16(vec2 c) {
  return (c.x + c.y / 255.0) * 2.0 - 1.0;
}

void readState(vec2 uv, out float curH, out float prevH) {
  vec4 raw = texture2D(uTexture, uv);
  if (uUsePackedByte > 0.5) {
    curH = decode16(raw.rg);
    prevH = decode16(raw.ba);
  } else {
    curH = raw.r;
    prevH = raw.g;
  }
}

void main() {
  float curH, prevH;
  readState(vUv, curH, prevH);

  vec2 uvL = vec2(abs(vUv.x - uTexelSize.x), vUv.y);
  vec2 uvR = vec2(1.0 - abs(1.0 - (vUv.x + uTexelSize.x)), vUv.y);
  vec2 uvD = vec2(vUv.x, abs(vUv.y - uTexelSize.y));
  vec2 uvU = vec2(vUv.x, 1.0 - abs(1.0 - (vUv.y + uTexelSize.y)));

  float hL, hR, hD, hU, tmp;
  readState(uvL, hL, tmp);
  readState(uvR, hR, tmp);
  readState(uvD, hD, tmp);
  readState(uvU, hU, tmp);

  float average = (hL + hR + hD + hU) * 0.25;
  float nextH = (average * 2.0 - prevH) * uDamping;

  for (int i = 0; i < 4; i++) {
    if (i >= uDropCount) break;
    vec2 c = uDrops[i].xy;
    float s = uDrops[i].z;
    float r = max(uDrops[i].w, 0.004);
    float dist = distance(vUv, c);
    if (dist < r * 2.5) {
      nextH += s * exp(-(dist * dist) / (r * r)) * 0.14;
    }
  }

  // Stage 4: Rhythmic harmonic pulse beneath sun reflection generating interference waves
  if (uRippleFactor > 0.05) {
    float dSun = distance(vUv, uSunReflectUv);
    if (dSun < 0.045) {
      float pulse = sin(uTime * 3.2) * exp(-(dSun * dSun) / 0.0006);
      nextH += pulse * uRippleFactor * 0.025;
    }
  }

  nextH = clamp(nextH, -0.95, 0.95);
  if (uUsePackedByte > 0.5) {
    gl_FragColor = vec4(encode16(nextH), encode16(curH));
  } else {
    gl_FragColor = vec4(nextH, curH, 0.0, 1.0);
  }
}
`;

export const LAKE_VERTEX_SHADER = /* glsl */ `
uniform sampler2D uHeightMap;
uniform float uUsePackedByte;
uniform float uTime;
uniform float uWaveScale;

varying vec2 vUv;
varying vec3 vWorldPos;
varying float vHeight;

float readH(vec2 uv) {
  vec4 raw = texture2D(uHeightMap, uv);
  if (uUsePackedByte > 0.5) {
    return (raw.r + raw.g / 255.0) * 2.0 - 1.0;
  }
  return raw.r;
}

void main() {
  vUv = uv;
  float simH = readH(uv) * uWaveScale;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  float swell = sin(wp.x * 0.22 + uTime * 0.65) * cos(wp.z * 0.19 - uTime * 0.5) * 0.035;
  wp.y += simH * 0.35 + swell;
  vHeight = simH + swell;
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const LAKE_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform sampler2D uHeightMap;
uniform vec2 uTexelSize;
uniform float uUsePackedByte;
uniform float uTime;
uniform float uWaveScale;

uniform vec3 uSunPos;
uniform vec3 uSunDir;
uniform float uDaylight;
uniform float uDawnFactor;
uniform float uStarFactor;
uniform float uCloudGlow;
uniform float uMistFactor;
uniform float uGoldenPulse;
uniform float uNightFinal;
uniform float uLanternFactor;

uniform vec3 uFogColor;
uniform float uFogDensity;

varying vec2 vUv;
varying vec3 vWorldPos;
varying float vHeight;

${SKY_SAMPLE_GLSL}

float readH(vec2 uv) {
  vec4 raw = texture2D(uHeightMap, clamp(uv, 0.001, 0.999));
  if (uUsePackedByte > 0.5) {
    return (raw.r + raw.g / 255.0) * 2.0 - 1.0;
  }
  return raw.r;
}

float microWaves(vec2 p, float t) {
  float w = 0.0;
  w += sin(p.x * 1.6 + t * 1.1) * cos(p.y * 1.9 - t * 0.85) * 0.018;
  w += sin((p.x * 0.8 + p.y * 1.1) * 3.8 - t * 1.5) * 0.009;
  w += cos((p.x * 1.3 - p.y * 1.7) * 6.4 + t * 2.0) * 0.004;
  return w;
}

void main() {
  float hL = readH(vUv - vec2(uTexelSize.x, 0.0)) * uWaveScale;
  float hR = readH(vUv + vec2(uTexelSize.x, 0.0)) * uWaveScale;
  float hD = readH(vUv - vec2(0.0, uTexelSize.y)) * uWaveScale;
  float hU = readH(vUv + vec2(0.0, uTexelSize.y)) * uWaveScale;

  float eps = 0.12;
  vec2 p = vWorldPos.xz;
  float mC = microWaves(p, uTime);
  float mX = microWaves(p + vec2(eps, 0.0), uTime);
  float mZ = microWaves(p + vec2(0.0, eps), uTime);

  float dx = (hR - hL) * 2.2 + (mX - mC) / eps * 0.24;
  float dz = (hU - hD) * 2.2 + (mZ - mC) / eps * 0.24;
  vec3 N = normalize(vec3(-dx, 1.0, -dz));

  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 R = reflect(-V, N);
  R.y = max(R.y, 0.01);

  // Sky reflection
  vec3 skyRefl = sampleAtharSky(
    R,
    uSunDir,
    uDaylight,
    uDawnFactor,
    uStarFactor,
    uCloudGlow,
    uNightFinal,
    uTime
  );

  // Reflected distant mountain silhouette profile along horizon
  float reflAzimuth = R.x;
  float ridgeProfile = 0.075 + 0.045 * sin(reflAzimuth * 4.5) + 0.025 * cos(reflAzimuth * 11.0);
  // Central saddle dip where the sun rises
  ridgeProfile *= smoothstep(0.02, 0.22, abs(reflAzimuth));
  if (R.y < ridgeProfile && uNightFinal < 0.95) {
    vec3 mtnCol = mix(vec3(0.07, 0.045, 0.16), vec3(0.22, 0.15, 0.42), uDaylight * 0.6);
    skyRefl = mix(skyRefl, mtnCol, 0.72 * (1.0 - uNightFinal));
  }

  // Schlick Fresnel
  float NdotV = max(dot(N, V), 0.0);
  float fresnel = 0.05 + 0.95 * pow(1.0 - NdotV, 4.4);

  // Deep lake body tone
  vec3 nightWater = vec3(0.045, 0.03, 0.11);
  vec3 dayWater   = vec3(0.16, 0.13, 0.36);
  vec3 bodyCol = mix(nightWater, dayWater, uDaylight * 0.85);

  vec3 color = mix(bodyCol, skyRefl, clamp(fresnel, 0.12, 0.96));

  // Stretching shimmering golden-orange Sun reflection path across the lake
  vec3 L = normalize(uSunPos - vWorldPos);
  vec3 H = normalize(L + V);
  float sunSpecTight = pow(max(dot(N, H), 0.0), 140.0);
  float sunSpecPath  = pow(max(dot(N, H), 0.0), 22.0);
  float sunVis = smoothstep(-2.4, 1.8, uSunPos.y);
  vec3 sunGold = mix(vec3(1.0, 0.42, 0.42), vec3(1.0, 0.78, 0.58), uDaylight);
  color += sunGold * (sunSpecTight * 2.4 + sunSpecPath * 0.42) * sunVis * (1.0 - uNightFinal);

  // Stage 5: Expanding concentric light waves sweeping across lake surface
  if (uGoldenPulse > 0.01) {
    float radial = length(vWorldPos.xz - vec2(0.0, -30.0));
    float ringWave = pow(max(0.0, sin(radial * 0.45 - uTime * 2.6)), 6.0);
    color += mix(vec3(0.769, 0.710, 0.992), vec3(1.0, 0.48, 0.48), 0.45) * ringWave * uGoldenPulse * 0.38;
  }

  // Subtle shoreline lantern reflection along distant left/right shores
  if (uLanternFactor > 0.02) {
    float shoreBand = smoothstep(-14.0, -34.0, vWorldPos.z) * smoothstep(3.0, 14.0, abs(vWorldPos.x));
    color += vec3(1.0, 0.65, 0.48) * shoreBand * uLanternFactor * 0.14;
  }

  // Subtle lavender mist hugging lake surface in Stage 1
  if (uMistFactor > 0.02) {
    float mistBand = smoothstep(5.0, -45.0, vWorldPos.z);
    color = mix(color, vec3(0.45, 0.36, 0.68), mistBand * uMistFactor * 0.25);
  }

  // Distance fog + clean fade into Night #1A1033 in Stage 6
  float camDist = length(cameraPosition - vWorldPos);
  float fogF = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
  color = mix(color, uFogColor, clamp(fogF, 0.0, 1.0));

  float alpha = 1.0 - uNightFinal;
  gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
}
`;

// Celestial Sun Sphere Shader (granulated plasma -> smooth circle during Stage 6)
export const SUN_SPHERE_VERTEX = /* glsl */ `
varying vec3 vNormal;
varying vec3 vLocalPos;
varying vec3 vViewDir;

void main() {
  vLocalPos = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const SUN_SPHERE_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uDaylight;
uniform float uFlatten;   // 0 (celestial plasma) -> 1 (clean coral circle)
uniform float uOpacity;

varying vec3 vNormal;
varying vec3 vLocalPos;
varying vec3 vViewDir;

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3D(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

void main() {
  float n1 = noise3D(vLocalPos * 2.2 + vec3(uTime * 0.25, uTime * 0.18, 0.0));
  float n2 = noise3D(vLocalPos * 4.8 - vec3(0.0, uTime * 0.35, uTime * 0.2));
  float plasma = n1 * 0.65 + n2 * 0.35;

  float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
  float limb = pow(ndv, 0.42);

  // Warm orange-coral celestial sun palette (HDR > 1.0 for subtle selective bloom)
  vec3 coralCore = vec3(1.55, 0.62, 0.48);
  vec3 coralEdge = vec3(1.15, 0.32, 0.32);
  vec3 warmPeak  = vec3(1.85, 0.92, 0.68);

  vec3 sunCol = mix(coralEdge, coralCore, limb);
  sunCol = mix(sunCol, warmPeak, smoothstep(0.55, 0.9, plasma) * limb * 0.7);
  sunCol *= mix(0.88, 1.15, uDaylight);

  // Smoothly flatten into the exact Athar Coral circle (#FF6B6B)
  vec3 flatCoral = vec3(1.18, 0.44, 0.34);
  vec3 finalCol = mix(sunCol, flatCoral, uFlatten);

  gl_FragColor = vec4(finalCol, uOpacity);
}
`;

// Analytical SDF Shader for the Final Athar Logo Morph:
// Morphs the central orange circle + sweeps 3 open-bottom concentric Majorelle arcs with rounded caps.
export const ATHAR_LOGO_VERTEX = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = uv * 2.0 - 1.0; // Normalized [-1..1] plane
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const ATHAR_LOGO_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uTransform; // 0..1 across Stage 6
uniform float uTime;
uniform float uOpacity;

varying vec2 vPos;

// Exact signed distance to a symmetric open-bottom rounded-cap arc
float sdSymmetricArc(vec2 q, float radius, float halfWidth, float maxAngle) {
  if (maxAngle <= 0.002) return 10.0;
  float a = atan(q.x, q.y); // 0 at top, PI at bottom
  if (a < maxAngle) {
    return abs(length(q) - radius) - halfWidth;
  }
  vec2 endPt = vec2(sin(maxAngle), cos(maxAngle)) * radius;
  return length(q - endPt) - halfWidth;
}

float aaMask(float d) {
  float w = max(fwidth(d), 0.0025);
  return 1.0 - smoothstep(-w, w, d);
}

void main() {
  // Normalize logo radius to ~0.92 inside [-1..1] quad
  vec2 p = vPos;
  vec2 q = vec2(abs(p.x), p.y);
  float distCenter = length(p);

  // Sub-stages of transformation:
  // 0.00 -> 0.25 : Sun disk contracts smoothly into central dot
  // 0.20 -> 0.68 : Purple light trails sweep down all 3 concentric arc paths
  // 0.60 -> 0.85 : Trails solidify cleanly into solid Majorelle #5B2EE5 arcs
  // 0.82 -> 1.00 : Sequential purple ripple pulse across arcs
  float dotMorph = smoothstep(0.02, 0.30, uTransform);
  float dotRadius = mix(0.42, 0.095, dotMorph);
  float sdDot = distCenter - dotRadius;
  float dotAlpha = aaMask(sdDot);

  // Staggered trail draw progress for each of the 3 concentric arcs
  float t1 = smoothstep(0.20, 0.50, uTransform);
  float t2 = smoothstep(0.28, 0.58, uTransform);
  float t3 = smoothstep(0.36, 0.68, uTransform);

  // Exact proportions matching Athar reference logo
  float hw = 0.061;
  float sd1 = sdSymmetricArc(q, 0.31, hw, t1 * 2.30);
  float sd2 = sdSymmetricArc(q, 0.58, hw, t2 * 2.46);
  float sd3 = sdSymmetricArc(q, 0.85, hw, t3 * 2.57);

  float m1 = aaMask(sd1) * step(0.001, t1);
  float m2 = aaMask(sd2) * step(0.001, t2);
  float m3 = aaMask(sd3) * step(0.001, t3);

  // Light trail glow before solidifying
  float solidify = smoothstep(0.55, 0.82, uTransform);
  float glowTrail1 = exp(-max(sd1, 0.0) * 26.0) * step(0.001, t1) * (1.0 - solidify * 0.72);
  float glowTrail2 = exp(-max(sd2, 0.0) * 26.0) * step(0.001, t2) * (1.0 - solidify * 0.72);
  float glowTrail3 = exp(-max(sd3, 0.0) * 26.0) * step(0.001, t3) * (1.0 - solidify * 0.72);

  // Sequential soft purple pulse once completed (ripple echo)
  float settled = smoothstep(0.78, 0.96, uTransform);
  float cycle = fract(uTime * 0.32);
  float pulse1 = exp(-pow((cycle - 0.15) * 6.5, 2.0)) * settled;
  float pulse2 = exp(-pow((cycle - 0.35) * 6.5, 2.0)) * settled;
  float pulse3 = exp(-pow((cycle - 0.55) * 6.5, 2.0)) * settled;

  vec3 colCoral     = vec3(1.15, 0.43, 0.32); // Warm luminous Coral-Orange center
  vec3 colMajorelle = vec3(0.357, 0.180, 0.898); // Exact #5B2EE5
  vec3 colLavender  = vec3(0.769, 0.710, 0.992); // #C4B5FD highlight

  vec3 arc1Col = mix(colLavender * 1.45, colMajorelle, solidify) + colLavender * pulse1 * 0.55;
  vec3 arc2Col = mix(colLavender * 1.45, colMajorelle, solidify) + colLavender * pulse2 * 0.55;
  vec3 arc3Col = mix(colLavender * 1.45, colMajorelle, solidify) + colLavender * pulse3 * 0.55;

  // Soft purple aura behind completed logo
  float bgAura = exp(-distCenter * distCenter * 2.4) * 0.18 * smoothstep(0.25, 0.85, uTransform);
  vec3 auraCol = mix(colMajorelle, colLavender, 0.35) * bgAura;

  vec3 color = auraCol;
  float alpha = bgAura;

  // Add glowing trail halos
  float trailGlow = glowTrail1 + glowTrail2 + glowTrail3;
  color += mix(colMajorelle, colLavender, 0.6) * trailGlow * 0.48;
  alpha = max(alpha, clamp(trailGlow * 0.5, 0.0, 0.85));

  // Composite crisp arcs & central circle
  color = mix(color, arc1Col, m1);
  alpha = max(alpha, m1);
  color = mix(color, arc2Col, m2);
  alpha = max(alpha, m2);
  color = mix(color, arc3Col, m3);
  alpha = max(alpha, m3);

  // Central coral circle + soft warm halo
  float dotHalo = exp(-distCenter * distCenter * 26.0) * 0.35;
  color += colCoral * dotHalo * (1.0 - dotAlpha);
  color = mix(color, colCoral, dotAlpha);
  alpha = max(alpha, max(dotAlpha, dotHalo * 0.6));

  gl_FragColor = vec4(color, clamp(alpha * uOpacity, 0.0, 1.0));
}
`;
