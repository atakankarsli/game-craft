# VFX & Living Worlds (8 Techniques)

> Effects, water and the small life that sells a world.

## Index

| # | ID | Technique | 12-Frame Sheet | Reads as | Fails as |
| --- | --- | --- | --- | --- | --- |
| 46 | `dissolve-ember` | [Noise Dissolve + HDR Ember Edge](#dissolve-ember) | [Sheet](../assets/sheets/dissolve-ember.png) | A glowing burning edge eating through the object | Objects popping out of existence, or flat orange outlines |
| 47 | `flow-map-foam` | [Dual-Phase Flow Maps & Shoreline Foam](#flow-map-foam) | [Sheet](../assets/sheets/flow-map-foam.png) | Water curling around obstacles with foam at the edges | Scrolling-texture rivers; pulsing resets; foamless shores |
| 48 | `ribbon-trails` | [Tapered Ribbon Trails & Velocity Sparks](#ribbon-trails) | [Sheet](../assets/sheets/ribbon-trails.png) | A continuous tapered streak with directional sparks | Dotted, gappy trails; round sparks with no direction |
| 49 | `soft-particles` | [Depth-Faded Soft Particles](#soft-particles) | [Sheet](../assets/sheets/soft-particles.png) | Volumes that sit in the space and blend with surfaces | Hard straight seams where sprites cut into geometry |
| 50 | `wind-field` | [Global Wind Field & Gust Bands](#wind-field) | [Sheet](../assets/sheets/wind-field.png) | Rolling gusts you can watch cross the field | Robotic synchronised swaying |
| 51 | `sdf-smin` | [Analytic SDF Shapes & Smooth-Min](#sdf-smin) | [Sheet](../assets/sheets/sdf-smin.png) | Organic, liquid joins between shapes | Hard creases; sprite-sheet blobs that can't morph |
| 52 | `daylight-impact-backdrop` | [Daylight Impact Backdrop](#daylight-impact-backdrop) | [Sheet](../assets/sheets/daylight-impact-backdrop.png) | Spells and hits that pop on bright daytime ground | Washed-out, invisible effects in daylight levels |
| 53 | `ambient-fauna` | [Ambient Fauna & Responsive Detail](#ambient-fauna) | [Sheet](../assets/sheets/ambient-fauna.png) | The world reacts to the player and idles on its own | A painted backdrop that ignores the player |

---

<a id="dissolve-ember"></a>
## 46. Noise Dissolve + HDR Ember Edge

- **ID:** `dissolve-ember` · **Aliases:** Burn-away · erosion threshold
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=dissolve-ember
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/dissolve-ember.png`
- **Core idea:** Erase an object by thresholding a noise texture, and paint a thin hot band at the boundary that pushes past white so bloom catches it. Things burn away instead of blinking out.
- **Symptoms fixed:** `pop out`, `disappear`, `blink out`, `cheap death`, `flat dissolve`, `despawn`
- **Reads as:** A glowing burning edge eating through the object
- **Fails as:** Objects popping out of existence, or flat orange outlines
- **Verification check:** Edge pixels exceed the bloom threshold in a capture; no single-frame disappearance.
- **12-frame inspection cue:** 12 frames of a dissolve: frames 1-4 show the object fading alpha uniformly or vanishing in one frame; frames 5-12 show holes growing with a glowing ember rim and ash. Pass: edge pixels exceed the bloom threshold in the capture; no single-frame disappearance (≥ 6 intermediate frames).

![Noise Dissolve + HDR Ember Edge — 12-frame before/after sheet](../assets/sheets/dissolve-ember.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Edge width` | 0.03-0.08 (noise units) | Thin glowing rim |
| `Ember HDR intensity` | 4-8× | Above bloom threshold |
| `Dissolve duration` | 0.8-1.2 s | Readable, not lingering |
| `Noise scale` | 2-6 per object | Organic burn shapes |

### Unity (URP 6)

**Packages / APIs:** `Shader Graph (Alpha Clipping, Emission)`, `Gradient/Simple Noise node`, `URP Bloom (threshold ~1)`

- Noise (world or UV) compared to _Threshold → Alpha; Alpha Clip Threshold = 0.5 (alpha = step).
- Edge = 1 − saturate((noise − threshold)/width); Emission = edge × HDR colour (intensity 4-8).
- Animate threshold 0→1 over 0.8-1.2 s and spawn ash particles at the edge.

```hlsl
// Shader Graph Custom Function equivalent
void DissolveEmber_float(float Noise, float Threshold, float EdgeWidth, float3 EmberHDR,
                         out float Alpha, out float3 Emission)
{
    float d = Noise - Threshold;                       // < 0 → dissolved
    Alpha = d >= 0 ? 1.0 : 0.0;                        // to Alpha, Alpha Clip Threshold = 0.5
    float edge = 1.0 - saturate(d / max(EdgeWidth, 1e-4));
    Emission = EmberHDR * edge * edge * Alpha;         // HDR ×4-8 so Bloom catches it
}
```

> **URP / Mobile trap:** Bloom only sees the ember if the camera renders HDR (URP Asset → HDR on) and emission exceeds the bloom threshold; mobile quality tiers often disable HDR, so the edge looks flat orange. Add the same clip to the ShadowCaster pass (Shader Graph does this automatically with Alpha Clipping) or the shadow stays whole.

### Three.js (r170+ / WebGL2)

**APIs:** `Material.onBeforeCompile (discard + totalEmissiveRadiance)`, `UnrealBloomPass`, `HalfFloatType render targets`

- Noise texture sampled in the fragment; discard where n < uThreshold.
- Add edge glow > 1.0 to totalEmissiveRadiance.
- Bloom via UnrealBloomPass with threshold ≈ 1 on a HalfFloat composer.

```ts
mat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { uNoise: { value: noiseTex }, uT: dissolve.threshold, uEdge: { value: 0.06 }, uEmber: { value: new THREE.Color(1.0, 0.45, 0.12).multiplyScalar(6) } });
  s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvD = uv;').replace('void main() {', 'varying vec2 vUvD;\nvoid main() {');
  s.fragmentShader = 'uniform sampler2D uNoise; uniform float uT, uEdge; uniform vec3 uEmber; varying vec2 vUvD;\n' + s.fragmentShader.replace(
    '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float n = texture2D(uNoise, vUvD).r;
    float d = n - uT;
    if (d < 0.0) discard;
    float edge = 1.0 - clamp(d / uEdge, 0.0, 1.0);
    totalEmissiveRadiance += uEmber * edge * edge;`);
};
// per frame: dissolve.threshold.value = THREE.MathUtils.clamp(t / 1.0, 0, 1);
```

> **WebGL / Mobile trap:** Discard in the main material doesn't affect shadows: assign a matching customDepthMaterial (MeshDepthMaterial patched the same way) or the shadow stays solid. Without a HalfFloat composer target, emissive > 1 is clamped and bloom never triggers.

### Agent Brief
> Death/teleport effects: noise-threshold dissolve over 0.6–0.9 s with an HDR ember edge (white → orange → red, ×4), bloom on, ash rising from the edge.

---

<a id="flow-map-foam"></a>
## 47. Dual-Phase Flow Maps & Shoreline Foam

- **ID:** `flow-map-foam` · **Aliases:** Flowmap water · depth foam
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=flow-map-foam
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/flow-map-foam.png`
- **Core idea:** Advect the water texture along a painted flow field using two time-offset copies cross-faded so the reset never shows, and add foam where the water is shallow against rocks and shore.
- **Symptoms fixed:** `fake water`, `pulsing`, `sliding texture`, `static water`, `no foam`, `river`
- **Reads as:** Water curling around obstacles with foam at the edges
- **Fails as:** Scrolling-texture rivers; pulsing resets; foamless shores
- **Verification check:** No visible pulse at the phase period in a 4 s capture; foam at every water/solid contact.
- **12-frame inspection cue:** 4 s water capture sampled to 12 frames: frames 1-4 show texture pulsing/resetting each period and no shoreline foam; frames 5-12 show continuous directional flow and foam at every water/solid contact. Pass: no visible luminance pulse at the phase period (frame-to-frame mean change < 2 %); foam present at 100 % of contacts.

![Dual-Phase Flow Maps & Shoreline Foam — 12-frame before/after sheet](../assets/sheets/flow-map-foam.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Flow cycle` | 2-4 s | Pulse invisible |
| `Flow strength` | 0.1-0.4 UV | Too high smears texture |
| `Foam width` | 0.2-0.6 m | Visible shoreline band |
| `Foam noise` | 0.5-1.0 modulation | Broken, natural edge |

### Unity (URP 6)

**Packages / APIs:** `URP HLSL (DeclareDepthTexture.hlsl)`, `Shader Graph Scene Depth node`, `Flow map texture (RG = direction)`

- Two phases: frac(t) and frac(t + 0.5); sample the albedo/normal at uv − flow·phase; weight = abs(1 − 2·frac(t)).
- Foam: scene eye depth − fragment eye depth < width × noise → foam colour.
- Enable Depth Texture on the URP Asset; water is transparent so it reads the opaque depth.

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
TEXTURE2D(_FlowMap); TEXTURE2D(_WaterTex); SAMPLER(sampler_linear_repeat);
float _FlowSpeed, _FlowStrength, _FoamWidth;
half3 WaterColor(float2 uv, float4 screenPos, float fragEyeDepth, half3 foamCol, float foamNoise)
{
    float2 flow = (SAMPLE_TEXTURE2D(_FlowMap, sampler_linear_repeat, uv).rg * 2 - 1) * _FlowStrength;
    float t = _Time.y * _FlowSpeed;
    float p0 = frac(t), p1 = frac(t + 0.5);
    half3 a = SAMPLE_TEXTURE2D(_WaterTex, sampler_linear_repeat, uv - flow * p0).rgb;
    half3 b = SAMPLE_TEXTURE2D(_WaterTex, sampler_linear_repeat, uv - flow * p1 + 0.5).rgb;
    half3 col = lerp(a, b, abs(1 - 2 * p0));            // a fades out as it resets
    float sceneEye = LinearEyeDepth(SampleSceneDepth(screenPos.xy / screenPos.w), _ZBufferParams);
    float foam = 1 - saturate((sceneEye - fragEyeDepth) / (_FoamWidth * foamNoise));
    return lerp(col, foamCol, foam);
}
```

> **URP / Mobile trap:** The +0.5 UV offset on the second phase is essential: without it both phases show the same texture and the reset pulse is visible every period. Opaque Texture/Depth Texture must be enabled on the URP Asset (per camera override too), and mobile renderers using MSAA may resolve depth only once—test on device.

### Three.js (r170+ / WebGL2)

**APIs:** `WebGLRenderTarget({ depthTexture: new DepthTexture(w, h) })`, `ShaderMaterial`, `perspectiveDepthToViewZ (packing chunk)`

- Render opaque scene to a target with a DepthTexture; render water after with that depth bound.
- Two-phase flow sampling with weights abs(1 − 2·frac(t)).
- Foam where linear scene depth − water depth < width.

```ts
const depthRT = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h) });
const waterFrag = /* glsl */ `
#include <packing>
uniform sampler2D tDepth, uFlow, uWater; uniform float uTime, uNear, uFar, uFoamW; uniform vec2 uRes; varying vec2 vUv; varying float vViewZ;
void main() {
  vec2 flow = (texture2D(uFlow, vUv).rg * 2.0 - 1.0) * 0.3;
  float p0 = fract(uTime * 0.25), p1 = fract(uTime * 0.25 + 0.5);
  vec3 c = mix(texture2D(uWater, vUv - flow * p0).rgb, texture2D(uWater, vUv - flow * p1 + 0.5).rgb, abs(1.0 - 2.0 * p0));
  float sceneZ = perspectiveDepthToViewZ(texture2D(tDepth, gl_FragCoord.xy / uRes).r, uNear, uFar);
  float foam = 1.0 - clamp((vViewZ - sceneZ) / uFoamW, 0.0, 1.0);   // viewZ is negative
  gl_FragColor = vec4(mix(c, vec3(0.95), foam), 0.85);
}`;
// each frame: water.visible = false; renderer.setRenderTarget(depthRT); renderer.render(scene, camera); renderer.setRenderTarget(null); water.visible = true;
```

> **WebGL / Mobile trap:** View-space Z is negative in three (perspectiveDepthToViewZ returns ≤ 0), so the subtraction order flips vs Unity eye depth; getting it wrong puts foam everywhere except the shore. uRes must be the drawing-buffer size (DPR included). Rendering the scene twice for depth doubles cost: on mobile, render the depth at half resolution.

### Agent Brief
> Use a painted flow map with dual-phase advection (period 1–2 s, weights abs(1 − 2·phase)) and depth-based shoreline foam (0.3–0.6 m band, animated noise cutoff).

---

<a id="ribbon-trails"></a>
## 48. Tapered Ribbon Trails & Velocity Sparks

- **ID:** `ribbon-trails` · **Aliases:** Trail renderer · stretched billboards
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=ribbon-trails
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/ribbon-trails.png`
- **Core idea:** Draw fast movement as one continuous ribbon that tapers and fades with age, and stretch sparks along their velocity. Speed and direction read even in a still frame.
- **Symptoms fixed:** `gappy trail`, `dotted`, `slow looking`, `no speed`, `weak swing`, `trail`
- **Reads as:** A continuous tapered streak with directional sparks
- **Fails as:** Dotted, gappy trails; round sparks with no direction
- **Verification check:** No gaps in the trail at max speed; spark length proportional to speed.
- **12-frame inspection cue:** 12 frames of a max-speed swing: frames 1-4 show a polygonal, gapped trail and round dot sparks; frames 5-12 show a continuous tapered ribbon along a smooth arc and sparks stretched along their motion. Pass: no gaps in the trail at max speed; spark length proportional to speed (r ≥ 0.8).

![Tapered Ribbon Trails & Velocity Sparks — 12-frame before/after sheet](../assets/sheets/ribbon-trails.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Trail lifetime` | 0.15-0.3 s | Readable arc, no lingering |
| `Min vertex distance` | 0.03-0.08 m | Smooth arcs vs vertex count |
| `Width taper` | 1 → 0 | Tapered stroke |
| `Spark velocity scale` | 0.02-0.05 | Length ∝ speed |

### Unity (URP 6)

**Packages / APIs:** `UnityEngine.TrailRenderer`, `ParticleSystem (Renderer Mode: Stretched Billboard)`, `ParticleSystemRenderer.velocityScale`

- TrailRenderer: time 0.15-0.3 s, widthCurve 1 → 0, colorGradient hot → transparent, minVertexDistance 0.05.
- Sparks: ParticleSystem renderMode Stretch, velocityScale 0.02-0.05, lengthScale 0-1.
- Emit sparks proportionally to speed; clear the trail on teleport.

```csharp
using UnityEngine;
public class SwordTrail : MonoBehaviour {
  public TrailRenderer trail; public ParticleSystem sparks;
  void Awake() {
    trail.time = 0.22f; trail.minVertexDistance = 0.05f;
    trail.widthCurve = AnimationCurve.EaseInOut(0f, 1f, 1f, 0f);
    var g = new Gradient();
    g.SetKeys(new[] { new GradientColorKey(new Color(1f, 0.85f, 0.5f), 0f), new GradientColorKey(new Color(1f, 0.35f, 0.1f), 1f) },
              new[] { new GradientAlphaKey(1f, 0f), new GradientAlphaKey(0f, 1f) });
    trail.colorGradient = g;
    var r = sparks.GetComponent<ParticleSystemRenderer>();
    r.renderMode = ParticleSystemRenderMode.Stretch; r.velocityScale = 0.03f; r.lengthScale = 0.5f;
  }
  public void Teleported() => trail.Clear();
}
```

> **URP / Mobile trap:** TrailRenderer samples once per frame: at 30 fps a fast swing yields long straight segments (polygonal arcs). Raise sample density by moving a dedicated trail object in sub-steps, or use a custom ribbon that interpolates the blade with a Catmull-Rom spline. Trails also emit while the object is disabled-then-moved: call Clear().

### Three.js (r170+ / WebGL2)

**APIs:** `BufferGeometry (dynamic position attribute, DynamicDrawUsage)`, `InstancedMesh (sparks)`, `Quaternion.setFromUnitVectors`

- Keep a ring buffer of the blade's base/tip world positions per frame (optionally spline-subdivided).
- Build a triangle strip: width tapers along age; alpha = 1 − age.
- Sparks as instanced quads stretched along velocity (scale.y ∝ speed).

```ts
const N = 32, pos = new Float32Array(N * 2 * 3), alpha = new Float32Array(N * 2);
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
const idx: number[] = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
geo.setIndex(idx); const hist: [THREE.Vector3, THREE.Vector3][] = [];
export function trailUpdate(base: THREE.Vector3, tip: THREE.Vector3) {
  hist.unshift([base.clone(), tip.clone()]); if (hist.length > N) hist.pop();
  hist.forEach(([b, t], i) => {
    const age = i / (N - 1), w = 1 - age;                       // taper toward the tail
    const mid = b.clone().lerp(t, 0.5), half = t.clone().sub(b).multiplyScalar(0.5 * w);
    mid.clone().sub(half).toArray(pos, i * 6); mid.clone().add(half).toArray(pos, i * 6 + 3);
    alpha[i * 2] = alpha[i * 2 + 1] = 1 - age; });
  geo.setDrawRange(0, Math.max(0, hist.length - 1) * 6);
  geo.attributes.position.needsUpdate = geo.attributes.aAlpha.needsUpdate = true;
  geo.computeBoundingSphere(); }
```

> **WebGL / Mobile trap:** Per-frame clone() calls allocate; preallocate a pool of Vector3 in the ring buffer for mobile. Without computeBoundingSphere (or frustumCulled = false) the trail is culled using its first-frame bounds and disappears mid-swing.

### Agent Brief
> Weapon and dash trails as tapered ribbons (width 1 → 0, 0.15–0.25 s life, additive white → coral), plus velocity-stretched sparks on contact.

---

<a id="soft-particles"></a>
## 49. Depth-Faded Soft Particles

- **ID:** `soft-particles` · **Aliases:** Soft particles · depth fade
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=soft-particles
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/soft-particles.png`
- **Core idea:** Fade a particle's alpha as it nears the geometry behind it. Smoke and fog melt into floors and walls instead of showing razor-sharp seams.
- **Symptoms fixed:** `hard edges`, `seam`, `smoke clipping`, `cut off particles`, `sprite clipping`, `fog`
- **Reads as:** Volumes that sit in the space and blend with surfaces
- **Fails as:** Hard straight seams where sprites cut into geometry
- **Verification check:** Crop at particle/geometry intersections: no straight hard edge.
- **12-frame inspection cue:** Smoke crossing the ground and a wall, 12 frames: frames 1-4 show straight hard intersection lines where quads cut geometry; frames 5-12 show the smoke fading smoothly into surfaces. Pass: crops at particle/geometry intersections show no straight hard edge (edge gradient spans ≥ 8 px).

![Depth-Faded Soft Particles — 12-frame before/after sheet](../assets/sheets/soft-particles.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Fade distance` | 0.5-1.5 m | Hides intersection lines |
| `Near fade` | 0-0.3 m | Fade when near the camera too |
| `Depth texture resolution` | full (or half on low tier) | Edge accuracy vs bandwidth |

### Unity (URP 6)

**Packages / APIs:** `URP Particles/Unlit or Lit shader: Soft Particles (_SOFTPARTICLES_ON)`, `URP Asset → Depth Texture`, `DeclareDepthTexture.hlsl`

- Enable Depth Texture on the URP Asset (or camera override).
- Particle material: Soft Particles on, Near/Far fade distances 0-1.5 m.
- Custom shaders: alpha *= saturate((sceneEye − fragEye − near) / (far − near)).

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
float _SoftNear, _SoftFar;   // e.g. 0.0 and 1.0 metres
half SoftParticleFade(float4 screenPos, float fragEyeDepth)
{
    float2 uv = screenPos.xy / screenPos.w;
    float sceneEye = LinearEyeDepth(SampleSceneDepth(uv), _ZBufferParams);
    return saturate((sceneEye - fragEyeDepth - _SoftNear) / max(_SoftFar - _SoftNear, 1e-4));
}
// fragment: col.a *= SoftParticleFade(i.screenPos, i.positionCS.w);   // positionCS.w = eye depth (perspective)
```

> **URP / Mobile trap:** Soft particles silently become hard when the Depth Texture is off on a lower quality tier's URP Asset (each quality level can reference a different asset). On tile-based mobile GPUs the depth copy costs bandwidth; if only a few effects need it, use a camera-facing fade by distance to a known ground plane instead.

### Three.js (r170+ / WebGL2)

**APIs:** `WebGLRenderTarget + DepthTexture`, `Points / InstancedMesh particles with ShaderMaterial`, `perspectiveDepthToViewZ`

- Render opaques into a target with a DepthTexture.
- In the particle shader compare scene view Z with fragment view Z.
- alpha *= saturate((fragZ − sceneZ) / softness).

```ts
const softParticleFrag = /* glsl */ `
#include <packing>
uniform sampler2D tDepth, map; uniform float uNear, uFar, uSoft; uniform vec2 uRes;
varying vec2 vUv; varying float vViewZ;
void main() {
  vec4 c = texture2D(map, vUv);
  float sceneZ = perspectiveDepthToViewZ(texture2D(tDepth, gl_FragCoord.xy / uRes).r, uNear, uFar);
  float fade = clamp((vViewZ - sceneZ) / uSoft, 0.0, 1.0);   // both negative; particle in front → positive
  gl_FragColor = vec4(c.rgb, c.a * fade);
}`;
const softMat = new THREE.ShaderMaterial({ fragmentShader: softParticleFrag, vertexShader: particleVert, transparent: true, depthWrite: false,
  uniforms: { tDepth: { value: depthRT.depthTexture }, map: { value: smokeTex }, uNear: { value: camera.near }, uFar: { value: camera.far }, uSoft: { value: 0.8 }, uRes: { value: renderer.getDrawingBufferSize(new THREE.Vector2()) } } });
```

> **WebGL / Mobile trap:** Sampling a depth texture that is also the current framebuffer's depth attachment is a feedback loop (black/undefined on WebGL2); render opaque depth into a separate target first. Low near/far ratios make perspectiveDepthToViewZ imprecise at distance: keep camera.near ≥ 0.1.

### Agent Brief
> Enable soft particles on all smoke, fog and dust (depth fade 0.5–1 m); require the depth texture only on tiers that afford it, fall back to smaller sprites on low tier.

---

<a id="wind-field"></a>
## 50. Global Wind Field & Gust Bands

- **ID:** `wind-field` · **Aliases:** Wind zone · per-object phase
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=wind-field
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/wind-field.png`
- **Core idea:** Drive every plant from one global wind plus noise gusts that roll across the world, and give each object its own phase. Fields shimmer in waves instead of swaying like metronomes.
- **Symptoms fixed:** `robotic`, `synchronized`, `metronome`, `fake grass`, `static`, `uniform sway`, `wind`
- **Reads as:** Rolling gusts you can watch cross the field
- **Fails as:** Robotic synchronised swaying
- **Verification check:** Phase correlation between distant blades < 0.5; gust bands visibly cross the field.
- **12-frame inspection cue:** Top-down field capture, 12 frames: frames 1-4 show all blades swaying in sync like one sheet; frames 5-12 show gust bands travelling across the field with local per-blade variation. Pass: phase correlation between distant blades < 0.5; gust bands visibly cross the field in the wind direction.

![Global Wind Field & Gust Bands — 12-frame before/after sheet](../assets/sheets/wind-field.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Base bend` | 0.1-0.3 m at tip | Constant lean |
| `Gust band scale` | 20-60 m wavelength | Visible waves crossing fields |
| `Sway frequency` | 1.5-3 Hz | Grass flutter |
| `Phase correlation (distant blades)` | < 0.5 | No lockstep |

### Unity (URP 6)

**Packages / APIs:** `Shader.SetGlobalVector / SetGlobalTexture / SetGlobalFloat`, `Shader Graph vertex stage (Position node)`

- A WindManager sets _WindDir (xz, strength), _GustTex (scrolling noise), _WindTime globally once per frame.
- Vertex bend = (base + gust(worldPos.xz − dir·t) + sin(t·f + hash(objectPos))·k) × heightMask² along wind dir.
- Per-instance phase from object position so neighbours never move in lockstep.

```hlsl
// Vertex function (URP HLSL / Custom Function in Shader Graph vertex stage)
float4 _WindDir;          // xy = direction (xz), z = base strength, w = gust strength
TEXTURE2D(_GustTex); SAMPLER(sampler_GustTex); float _GustScale, _GustSpeed, _SwayFreq;
float Hash21(float2 p) { p = frac(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return frac(p.x * p.y); }
float3 WindBend(float3 positionWS, float3 pivotWS, float heightMask)
{
    float2 dir = normalize(_WindDir.xy);
    float2 gustUV = (positionWS.xz - dir * _Time.y * _GustSpeed) * _GustScale;
    float gust = SAMPLE_TEXTURE2D_LOD(_GustTex, sampler_GustTex, gustUV, 0).r;
    float sway = sin(_Time.y * _SwayFreq + Hash21(pivotWS.xz) * 6.2831) * 0.3;
    float bend = (_WindDir.z + gust * _WindDir.w + sway) * heightMask * heightMask;
    return positionWS + float3(dir.x, 0, dir.y) * bend;
}
```

> **URP / Mobile trap:** Vertex-stage texture reads need SAMPLE_TEXTURE2D_LOD (no derivatives in the vertex shader). With GPU Resident Drawer/instancing, the object pivot must come from the instance matrix (UNITY_MATRIX_M translation), not a per-material property, or every instance shares one phase.

### Three.js (r170+ / WebGL2)

**APIs:** `shared uniform objects across materials`, `InstancedMesh + InstancedBufferAttribute (aPhase)`, `onBeforeCompile (begin_vertex)`

- One shared uniforms object (uTime, uWindDir, uGust) referenced by every foliage material.
- Per-instance phase attribute; bend in begin_vertex by a scrolling noise texture sampled at world xz.
- Height mask from uv.y or position.y.

```ts
export const wind = { uTime: { value: 0 }, uWindDir: { value: new THREE.Vector2(1, 0.3).normalize() }, uGust: { value: gustTex }, uStrength: { value: 0.25 } };
const phase = new Float32Array(grass.count).map(() => Math.random() * Math.PI * 2);
grass.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
grassMat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, wind);
  s.vertexShader = 'uniform float uTime, uStrength; uniform vec2 uWindDir; uniform sampler2D uGust; attribute float aPhase;\n' +
    s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 wp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
    float gust = texture2D(uGust, (wp.xz - uWindDir * uTime * 2.0) * 0.03).r;
    float h = clamp(position.y, 0.0, 1.0); h *= h;
    float bend = (uStrength + gust * 0.5 + sin(uTime * 2.3 + aPhase) * 0.08) * h;
    transformed.xz += uWindDir * bend;`);
};
// per frame: wind.uTime.value = timer.getElapsed();
```

> **WebGL / Mobile trap:** transformed is in object space while the bend direction is world space; a rotated instance bends the wrong way unless you convert the direction with inverse(mat3(instanceMatrix)) or keep foliage instances unrotated around Y for wind. Float uTime loses precision after hours: wrap it (timer.getElapsed() % 3600).

### Agent Brief
> One global wind (direction + strength) for grass, trees and cloth: scrolling gust noise in world space, per-instance phase, bend weighted by vertex height; gusts visibly travel.

---

<a id="sdf-smin"></a>
## 51. Analytic SDF Shapes & Smooth-Min

- **ID:** `sdf-smin` · **Aliases:** Signed distance · smin metaballs
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=sdf-smin
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/sdf-smin.png`
- **Core idea:** Describe shapes as distance functions and merge them with smooth-min instead of min. Blobs, liquids and soft UI shapes melt together with one parameter.
- **Symptoms fixed:** `hard edges`, `crease`, `blobby`, `can't morph`, `liquid`, `goo`, `slime`
- **Reads as:** Organic, liquid joins between shapes
- **Fails as:** Hard creases; sprite-sheet blobs that can't morph
- **Verification check:** No visible crease at junctions for k > 0; edges antialiased at any zoom.
- **12-frame inspection cue:** 12 frames of two blobs merging: frames 1-4 (hard min) show a crease/notch at the junction and aliased edges; frames 5-12 show a smooth neck forming and antialiased edges at every zoom level. Pass: no visible crease at junctions for k > 0; edge transition ≤ 1.5 px at 400 % zoom.

![Analytic SDF Shapes & Smooth-Min — 12-frame before/after sheet](../assets/sheets/sdf-smin.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Smoothness k` | 0.05-0.3 (UV units) | Junction softness |
| `AA width` | 1 px via fwidth | Crisp at any zoom |
| `Raymarch steps` | 32-64 (mobile ≤ 48) | Quality vs cost |

### Unity (URP 6)

**Packages / APIs:** `Shader Graph Custom Function`, `URP Unlit (UI blobs / slime / raymarched VFX)`

- Write SDF primitives and the polynomial smooth-min in an HLSL include.
- Evaluate per pixel (2D UI blobs) or raymarch (3D VFX) in a Custom Function node.
- Antialias with fwidth on the distance: alpha = saturate(0.5 − d / fwidth(d)).

```hlsl
float SdCircle(float2 p, float r) { return length(p) - r; }
float SdBox(float2 p, float2 b) { float2 d = abs(p) - b; return length(max(d, 0)) + min(max(d.x, d.y), 0); }
float SMin(float a, float b, float k)                 // polynomial smooth min (k in distance units)
{
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
}
void Blobs_float(float2 UV, float2 A, float2 B, float K, out float Alpha)
{
    float2 p = UV * 2 - 1;
    float d = SMin(SdCircle(p - A, 0.35), SdCircle(p - B, 0.25), K);
    Alpha = saturate(0.5 - d / max(fwidth(d), 1e-5));  // 1-px AA at any zoom
}
```

> **URP / Mobile trap:** k = 0 divides by zero in SMin: clamp k ≥ 1e-4. fwidth isn't available in vertex stage or in Shader Graph previews of the vertex block—keep AA in the fragment; on some older Mali GPUs fwidth precision is half, so compute SDFs in float, not half.

### Three.js (r170+ / WebGL2)

**APIs:** `ShaderMaterial (fullscreen/quad)`, `GLSL fwidth (WebGL2 built-in)`, `MarchingCubes (three/addons/objects/MarchingCubes.js) for meshes`

- Fragment-shader SDF scene with polynomial smin.
- fwidth-based antialiasing.
- Need a mesh? Use MarchingCubes addon with addBall for metaball-like results.

```glsl
export const blobFrag = /* glsl */ `
uniform vec2 uA, uB; uniform float uK; varying vec2 vUv;
float sdCircle(vec2 p, float r) { return length(p) - r; }
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float d = smin(sdCircle(p - uA, 0.35), sdCircle(p - uB, 0.25), max(uK, 1e-4));
  float a = clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0);
  gl_FragColor = vec4(vec3(0.42, 0.78, 0.38), a);
}`;
```

> **WebGL / Mobile trap:** mediump on mobile fragment shaders (some Android GPUs default to it) quantises distances and creates jaggy edges at large UV scales; declare precision highp float in custom ShaderMaterials or set renderer precision. Raymarching full-screen SDFs at DPR 3 is fill-bound: render to a half-res target.

### Agent Brief
> Build slime, liquid and UI blob shapes as SDFs combined with polynomial smooth-min (k = 0.1–0.3 of shape size); antialias the zero crossing with fwidth.

---

<a id="daylight-impact-backdrop"></a>
## 52. Daylight Impact Backdrop

- **ID:** `daylight-impact-backdrop` · **Aliases:** Dark disc under additive VFX
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=daylight-impact-backdrop
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/daylight-impact-backdrop.png`
- **Core idea:** Additive glows vanish on bright daytime ground. Draw a quick dark, tinted disc under the burst first, then the additive layer: the spell pops even at noon.
- **Symptoms fixed:** `washed out`, `invisible vfx`, `weak effect`, `can't see spell`, `daytime vfx`, `additive`
- **Reads as:** Spells and hits that pop on bright daytime ground
- **Fails as:** Washed-out, invisible effects in daylight levels
- **Verification check:** Measured glow-vs-ground contrast ≥ 3:1 in a daylight capture.
- **12-frame inspection cue:** Daylight impact on sand, 12 frames: frames 1-4 show an additive flash that washes to white and is barely visible; frames 5-12 show a dark disc expanding under a vivid glow that then fades. Pass: measured glow-vs-ground luminance contrast ≥ 3:1 at the burst peak in a daylight capture.

![Daylight Impact Backdrop — 12-frame before/after sheet](../assets/sheets/daylight-impact-backdrop.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Backdrop alpha` | 0.5-0.7 | Enough to make glow pop on bright ground |
| `Backdrop colour` | dark violet/indigo | Complementary to warm glow |
| `Backdrop life` | 0.25-0.35 s | Gone by the burst peak |
| `Glow vs ground contrast` | ≥ 3:1 | Readable in daylight |

### Unity (URP 6)

**Packages / APIs:** `ParticleSystem (two systems)`, `ParticleSystemRenderer.sortingFudge / sortingOrder`, `URP Particles Unlit (Blend: Multiply / Alpha, Additive)`

- Layer 0: dark violet disc, alpha or multiply blend, alpha 0.5-0.7, scales up over 0.3 s, fades by the burst peak.
- Layer 1: additive burst/flash on top.
- Force order: disc renderer sortingFudge higher (drawn first) or sortingOrder lower than the burst.

```csharp
using UnityEngine;
public class DaylightImpact : MonoBehaviour {
  public ParticleSystem backdrop, burst;          // backdrop: Multiply/Alpha dark violet disc; burst: Additive
  void Awake() {
    var bd = backdrop.GetComponent<ParticleSystemRenderer>(); var br = burst.GetComponent<ParticleSystemRenderer>();
    bd.sortingOrder = 0; br.sortingOrder = 1;      // disc always under the glow
    var col = backdrop.colorOverLifetime; col.enabled = true;
    var g = new Gradient();
    g.SetKeys(new[] { new GradientColorKey(new Color(0.23f, 0.15f, 0.35f), 0f), new GradientColorKey(new Color(0.23f, 0.15f, 0.35f), 1f) },
              new[] { new GradientAlphaKey(0.65f, 0f), new GradientAlphaKey(0f, 1f) });
    col.color = g;
  }
  public void Play(Vector3 at) { transform.position = at; backdrop.Play(); burst.Play(); }
}
```

> **URP / Mobile trap:** Transparent sorting in URP 3D is by distance per renderer; sortingOrder only applies within the same sorting layer and is respected for particle renderers, but a closer transparent object can still interleave. Additive on a bright daytime ground saturates to white and disappears—that's the whole reason for the dark backdrop.

### Three.js (r170+ / WebGL2)

**APIs:** `Sprite / SpriteMaterial`, `MultiplyBlending (requires premultipliedAlpha = true)`, `AdditiveBlending`, `Object3D.renderOrder`

- Dark disc sprite with MultiplyBlending (premultipliedAlpha: true) or NormalBlending at 0.5-0.7 opacity.
- Additive burst sprite on top (renderOrder higher).
- Disc fades out by the burst's peak (~0.15-0.3 s).

```ts
const disc = new THREE.Sprite(new THREE.SpriteMaterial({
  map: radialTex, color: '#3b2659', blending: THREE.MultiplyBlending, premultipliedAlpha: true,
  transparent: true, depthWrite: false,
}));
const burst = new THREE.Sprite(new THREE.SpriteMaterial({
  map: flareTex, color: '#ffd07a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
}));
disc.renderOrder = 10; burst.renderOrder = 11;
export function impactUpdate(t: number) {               // t = seconds since hit
  disc.scale.setScalar(THREE.MathUtils.lerp(0.8, 2.4, Math.min(1, t / 0.3)));
  disc.material.opacity = Math.max(0, 0.65 * (1 - t / 0.3));
  burst.scale.setScalar(1.5 + t * 6); burst.material.opacity = Math.max(0, 1 - t / 0.4);
}
```

> **WebGL / Mobile trap:** WebGLState logs 'MultiplyBlending requires material.premultipliedAlpha = true' and falls back if you forget it (verified in src/renderers/webgl/WebGLState.js). With multiply, opacity doesn't fade the effect the way you expect (colour multiplies); fade by lerping the colour toward white instead of opacity for a true multiply disc.

### Agent Brief
> For every additive VFX that can play on bright ground, add a backing dark tinted disc (multiply, alpha 0.5–0.7, grows with the burst, gone in 0.4 s) so contrast stays ≥ 3:1.

---

<a id="ambient-fauna"></a>
## 53. Ambient Fauna & Responsive Detail

- **ID:** `ambient-fauna` · **Aliases:** Reactive world · idle life
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=ambient-fauna
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/ambient-fauna.png`
- **Core idea:** Let grass part around the hero, birds peck and scatter when they approach, and butterflies drift by. The world notices the player, so it feels alive.
- **Symptoms fixed:** `dead world`, `static`, `lifeless`, `empty`, `boring environment`, `no life`
- **Reads as:** The world reacts to the player and idles on its own
- **Fails as:** A painted backdrop that ignores the player
- **Verification check:** 10 s capture near fauna: ≥ 3 idle events and one flee reaction.
- **12-frame inspection cue:** 10 s capture near a flock sampled to 12 frames: frames 1-4 show static birds and grass that the player clips through; frames 5-12 show pecks/hops, a flee burst when the player approaches and grass bending around the feet. Pass: ≥ 3 idle events and ≥ 1 flee reaction in 10 s; grass displacement visible within 1 m of the player.

![Ambient Fauna & Responsive Detail — 12-frame before/after sheet](../assets/sheets/ambient-fauna.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Idle event interval` | 2-5 s per creature | World feels alive |
| `Flee radius` | 3-5 m | Reacts before the player is on top |
| `Return delay` | 6-10 s | Not instantly back |
| `Grass push radius` | 0.8-1.5 m | Visible trail through foliage |

### Unity (URP 6)

**Packages / APIs:** `Shader.SetGlobalVector (_PlayerPos)`, `UnityEngine.Pool.ObjectPool`, `simple state machine (MonoBehaviour)`

- Grass bend: global _PlayerPos; vertex push = falloff(dist) × normalize(pos − player) × heightMask.
- Birds: Idle (peck/hop every 2-5 s) → Flee (player within 4 m) → Return after 6-10 s, pooled prefabs.
- Budget: idle event somewhere on screen every few seconds.

```csharp
using UnityEngine;
public class Bird : MonoBehaviour {
  enum S { Idle, Flee, Away } S s; float timer; Vector3 home, fleeDir;
  public Animator anim; public static Transform Player; static readonly int Peck = Animator.StringToHash("Peck");
  void OnEnable() { home = transform.position; timer = Random.Range(2f, 5f); s = S.Idle; }
  void Update() {
    timer -= Time.deltaTime;
    switch (s) {
      case S.Idle:
        if ((Player.position - transform.position).sqrMagnitude < 16f) { s = S.Flee; fleeDir = (transform.position - Player.position).normalized + Vector3.up; timer = 1.5f; }
        else if (timer <= 0) { anim.SetTrigger(Peck); timer = Random.Range(2f, 5f); }
        break;
      case S.Flee: transform.position += fleeDir * 6f * Time.deltaTime; if (timer <= 0) { s = S.Away; timer = Random.Range(6f, 10f); } break;
      case S.Away: if (timer <= 0) { transform.position = home; s = S.Idle; timer = Random.Range(2f, 5f); } break;
    } } }
// Grass: Shader.SetGlobalVector("_PlayerPos", player.position) once per frame from the player controller.
```

> **URP / Mobile trap:** Dozens of birds each with an Animator and Update cost CPU on low-end phones; set Animator culling to Cull Completely, batch updates in one manager loop, and drop to sprite flipbooks beyond ~20 creatures. Respawning at 'home' while on screen pops—return off-screen, then fly in.

### Three.js (r170+ / WebGL2)

**APIs:** `shared uniform uPlayer`, `InstancedMesh (birds as instanced quads)`, `simple per-instance state arrays`

- Grass vertex shader pushes away from uPlayer with a smooth falloff.
- Birds as one InstancedMesh with per-instance state (idle/flee/away) in typed arrays.
- Idle micro-events (hop/peck) scheduled randomly every few seconds.

```ts
const N = 24, state = new Uint8Array(N), timer = new Float32Array(N).map(() => 2 + Math.random() * 3);
const home = Array.from({ length: N }, () => new THREE.Vector3((Math.random() - 0.5) * 30, 0, (Math.random() - 0.5) * 30));
const p = home.map((h) => h.clone()), vel = home.map(() => new THREE.Vector3()), m = new THREE.Matrix4();
export function faunaUpdate(dt: number, player: THREE.Vector3) {
  grassUniforms.uPlayer.value.copy(player);
  for (let i = 0; i < N; i++) {
    timer[i] -= dt;
    if (state[i] === 0 && p[i].distanceToSquared(player) < 16) { state[i] = 1; timer[i] = 1.5; vel[i].subVectors(p[i], player).setY(0).normalize().setY(1).multiplyScalar(6); }
    else if (state[i] === 0 && timer[i] <= 0) { p[i].y = 0.15; timer[i] = 2 + Math.random() * 3; }   // hop
    else if (state[i] === 1) { p[i].addScaledVector(vel[i], dt); if (timer[i] <= 0) { state[i] = 2; timer[i] = 6 + Math.random() * 4; } }
    else if (state[i] === 2 && timer[i] <= 0) { p[i].copy(home[i]); state[i] = 0; }
    p[i].y = Math.max(0, p[i].y - (state[i] === 0 ? dt : 0));
    birds.setMatrixAt(i, m.makeTranslation(p[i].x, p[i].y, p[i].z));
  }
  birds.instanceMatrix.needsUpdate = true;
}
```

> **WebGL / Mobile trap:** Fleeing birds leave the InstancedMesh's initial bounding sphere and get culled as a group; set birds.frustumCulled = false or recompute bounds. Grass push uses world distance: if the grass material is instanced, compute world position with instanceMatrix before comparing to uPlayer.

### Agent Brief
> Add responsive detail: grass bends away within 1 m of the player and springs back over 0.6 s; ambient fauna idle every 2–5 s, flee within 3 m and return after 3 s.
