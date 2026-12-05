# Lighting & Atmosphere (9 Techniques)

> Where light comes from, what colour it is, how air carries it.

## Index

| # | ID | Technique | 12-Frame Sheet | Reads as | Fails as |
| --- | --- | --- | --- | --- | --- |
| 20 | `chromatic-shadows` | [Chromatic Shadows: Warm Key, Cool Fill](#chromatic-shadows) | [Sheet](../assets/sheets/chromatic-shadows.png) | Lit side warm, shadow side cool and still colourful | Black or grey shadows that turn everything to mud |
| 21 | `rim-fresnel` | [Contre-Jour Rim Light & Fresnel](#rim-fresnel) | [Sheet](../assets/sheets/rim-fresnel.png) | A thin bright contour on the side facing the backlight | Silhouettes merging into the background; or neon outlines on everything |
| 22 | `aerial-perspective` | [Aerial Perspective & Height Fog](#aerial-perspective) | [Sheet](../assets/sheets/aerial-perspective.png) | Far planes lighter, cooler and softer; fog pooling low | Far mountains as dark and saturated as the foreground |
| 23 | `wrapped-lighting` | [Wrapped Lighting & Warm Terminator](#wrapped-lighting) | [Sheet](../assets/sheets/wrapped-lighting.png) | A soft terminator with a warm, saturated band | A hard black terminator; plastic, CG-looking skin |
| 24 | `god-rays` | [Crepuscular God Rays & Dust Motes](#god-rays) | [Sheet](../assets/sheets/god-rays.png) | Beams cut by branches, motes glinting inside them | A uniform glow over everything; beams through solid walls |
| 25 | `hemisphere-ao` | [Hemisphere Bounce & Warm-Tinted AO](#hemisphere-ao) | [Sheet](../assets/sheets/hemisphere-ao.png) | Undersides take the ground colour; crevices are warm and soft | Uniform grey ambient; dirty black AO halos |
| 26 | `contact-shadows` | [Contact Shadows & Altitude-Scaled Blobs](#contact-shadows) | [Sheet](../assets/sheets/contact-shadows.png) | Objects sit on the ground; jump height reads from the shadow | Floating characters, unreadable jump height |
| 27 | `practicals-inverse-square` | [Motivated Practicals & Inverse-Square Pools](#practicals-inverse-square) | [Sheet](../assets/sheets/practicals-inverse-square.png) | Bright pools under each lamp, fading into the dark | Flat hard-edged discs; light with no visible source |
| 28 | `key-fill-ratio` | [Key-to-Fill Lighting Ratio](#key-fill-ratio) | [Sheet](../assets/sheets/key-fill-ratio.png) | A deliberate mood: soft and friendly, or carved and dramatic | Accidental flatness, or crushed unreadable faces |

---

<a id="chromatic-shadows"></a>
## 20. Chromatic Shadows: Warm Key, Cool Fill

- **ID:** `chromatic-shadows` · **Aliases:** Tinted shadows · colour temperature split
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=chromatic-shadows
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/chromatic-shadows.png`
- **Core idea:** Light with a warm key and let shadows pick up a cool violet-blue fill. Colour survives in the dark and the image looks painted, not burnt.
- **Symptoms fixed:** `muddy`, `grey shadows`, `dirty`, `dull`, `lifeless`, `black shadows`, `desaturated`
- **Reads as:** Lit side warm, shadow side cool and still colourful
- **Fails as:** Black or grey shadows that turn everything to mud
- **Verification check:** Sample lit vs shadow on the same albedo: hue moves warm → cool, shadow chroma ≥ 0.06.
- **12-frame inspection cue:** Same-albedo patch half in sun, half in shadow across 12 frames of a day cycle: frames 1-4 show shadow as darker grey of the same hue; frames 5-12 show the shadow side shifted cool (violet-blue) with retained saturation. Pass: sampled hue shifts warm → cool between lit and shadow, shadow chroma ≥ 0.06 in OKLCH.

![Chromatic Shadows: Warm Key, Cool Fill — 12-frame before/after sheet](../assets/sheets/chromatic-shadows.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Key temperature` | 3800-4800 K | Warm sun / lantern key |
| `Shadow tint hue` | 230-270° (violet-blue) | Complementary to warm key |
| `Shadow chroma (OKLCH)` | ≥ 0.06 | Coloured, not grey |
| `Shadow luminance` | 35-55 % of lit | Readable detail in shade |

### Unity (URP 6)

**Packages / APIs:** `com.unity.render-pipelines.universal (Lighting.hlsl, RealtimeLights.hlsl)`, `Shader Graph Custom Function`

- Set the main Directional Light to ~4200 K (Light.useColorTemperature) and ambient (Environment Lighting → Color/Gradient) to a violet-blue.
- In a custom lit Shader Graph, get the main light + shadow attenuation via a Custom Function node.
- Mix albedo toward a cool shadow tint by (1 − shadowAtten·NdotL) instead of multiplying toward black.

```hlsl
// Shader Graph Custom Function (File mode), URP 17 / Unity 6
#ifndef SHADERGRAPH_PREVIEW
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
#endif
void ChromaticShadow_float(float3 PositionWS, float3 NormalWS, float3 Albedo, float3 ShadowTint, out float3 Color)
{
#ifdef SHADERGRAPH_PREVIEW
    Color = Albedo; return;
#else
    Light l = GetMainLight(TransformWorldToShadowCoord(PositionWS));
    float lit = saturate(dot(NormalWS, l.direction)) * l.shadowAttenuation;
    float3 shadowCol = Albedo * ShadowTint;                    // cool, saturated, never grey
    Color = lerp(shadowCol, Albedo * l.color, lit);
#endif
}
```

> **URP / Mobile trap:** Main-light shadows in a Custom Function stay at 1.0 unless the graph compiles the _MAIN_LIGHT_SHADOWS / _MAIN_LIGHT_SHADOWS_CASCADE keywords: add them as Boolean Keywords (multi_compile, global) on the Blackboard, plus _SHADOWS_SOFT. Forgetting them is the #1 'shadows don't show in my unlit graph' bug.

### Three.js (r170+ / WebGL2)

**APIs:** `DirectionalLight`, `HemisphereLight`, `Material.onBeforeCompile`, `ShaderChunk lights_fragment_end`

- Warm DirectionalLight (#ffd2a1) as key, HemisphereLight(sky #6c7ad8, ground #3a3050) as fill.
- Patch MeshStandardMaterial so shadowed diffuse is tinted rather than darkened.
- Sample lit vs shadow pixels: hue should move warm → cool.

```ts
const key = new THREE.DirectionalLight('#ffd2a1', 2.4); key.castShadow = true;
const fill = new THREE.HemisphereLight('#6c7ad8', '#3a3050', 0.9);
scene.add(key, fill);
mat.onBeforeCompile = (s) => {
  s.uniforms.uShadowTint = { value: new THREE.Color('#5a64c8') };
  s.fragmentShader = 'uniform vec3 uShadowTint;\n' + s.fragmentShader.replace(
    '#include <lights_fragment_end>',
    `#include <lights_fragment_end>
    float lum = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
    float shade = 1.0 - clamp(lum / max(dot(diffuseColor.rgb, vec3(0.333)), 1e-3), 0.0, 1.0);
    reflectedLight.indirectDiffuse += diffuseColor.rgb * uShadowTint * shade * 0.35;`);
};
```

> **WebGL / Mobile trap:** HemisphereLight cannot cast shadows and lights the shadowed side equally from above; on mobile prefer it to a second shadow-casting light (each shadow map is another full scene pass). Remember colours passed to Color are sRGB and converted to linear when ColorManagement is enabled (default).

### Agent Brief
> Key light warm (≈ #ffe2b8), shadow/fill tinted cool violet-blue (≈ #5e6ab8) per material class; never multiply shadows toward black or grey; sampled shadow chroma ≥ 0.06.

---

<a id="rim-fresnel"></a>
## 21. Contre-Jour Rim Light & Fresnel

- **ID:** `rim-fresnel` · **Aliases:** Backlight rim · (1 − N·V)^p
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=rim-fresnel
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/rim-fresnel.png`
- **Core idea:** Add a bright edge where surfaces turn away from the camera, motivated by a light behind the subject. Characters separate from dark or busy backgrounds instantly.
- **Symptoms fixed:** `blends in`, `lost silhouette`, `flat`, `character disappears`, `no separation`, `dark scene`
- **Reads as:** A thin bright contour on the side facing the backlight
- **Fails as:** Silhouettes merging into the background; or neon outlines on everything
- **Verification check:** Edge-to-background contrast ≥ 3:1 at the silhouette in a dark-scene capture.
- **12-frame inspection cue:** Dark-scene turntable, 12 frames: frames 1-4 show the character's dark side merging into the background; frames 5-12 show a thin warm rim on the side opposite the key. Pass: silhouette edge-to-background luminance contrast ≥ 3:1 on all frames where the character is back-lit.

![Contre-Jour Rim Light & Fresnel — 12-frame before/after sheet](../assets/sheets/rim-fresnel.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Fresnel power` | 2.5-5 | Thin readable edge |
| `Rim intensity` | 0.4-1.0 (LDR) | Separates silhouette without bloom |
| `Back-light mask` | on for contre-jour | Rim only where light comes from behind |

### Unity (URP 6)

**Packages / APIs:** `Shader Graph: Fresnel Effect node, Main Light Direction node`, `URP Lit/Unlit target`

- Fresnel Effect node (Normal = world normal, View Dir = world view dir, Power 3-5).
- Mask by back-light: saturate(dot(−V, L)) so the rim appears on the side facing away from the key (contre-jour).
- Multiply by rim colour and intensity, add to Emission.

```hlsl
// Equivalent of Fresnel Effect node: pow(1 - saturate(dot(normalize(N), normalize(V))), Power)
#ifndef SHADERGRAPH_PREVIEW
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
#endif
void BackRim_float(float3 NormalWS, float3 ViewDirWS, float Power, float3 RimColor, out float3 Emission)
{
    float fres = pow(1.0 - saturate(dot(normalize(NormalWS), normalize(ViewDirWS))), Power);
#ifdef SHADERGRAPH_PREVIEW
    float back = 1.0;
#else
    float back = saturate(dot(-normalize(ViewDirWS), GetMainLight().direction) * 0.5 + 0.5);
#endif
    Emission = RimColor * fres * back;
}
```

> **URP / Mobile trap:** Fresnel on low-poly mobile meshes with hard edges produces faceted rims; use smoothed normals or a normal map. Rim added to Emission ignores shadows and can trigger bloom at HDR intensities > 1 on every character; keep rim ≤ 1.0 unless you want bloom.

### Three.js (r170+ / WebGL2)

**APIs:** `Material.onBeforeCompile`, `ShaderChunk emissivemap_fragment`, `TSL: normalView, positionViewDirection (three/tsl)`

- Inject rim = pow(1 − saturate(dot(N, V)), p) into totalEmissiveRadiance.
- Optionally mask by a uniform back-light direction in view space.
- On WebGPURenderer do the same with TSL nodes on emissiveNode.

```ts
mat.onBeforeCompile = (s) => {
  s.uniforms.uRim = { value: new THREE.Color('#ffd9a0') };
  s.uniforms.uRimPow = { value: 3.5 };
  s.fragmentShader = 'uniform vec3 uRim; uniform float uRimPow;\n' + s.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>
    vec3 Vv = normalize(vViewPosition);                    // view-space, points toward camera
    float fres = pow(1.0 - clamp(dot(normal, Vv), 0.0, 1.0), uRimPow);
    totalEmissiveRadiance += uRim * fres;`);
};
// TSL (WebGPURenderer): import { normalView, positionViewDirection, float, color } from 'three/tsl';
// nodeMat.emissiveNode = color('#ffd9a0').mul(float(1).sub(normalView.dot(positionViewDirection).saturate()).pow(3.5));
```

> **WebGL / Mobile trap:** In three's shaders vViewPosition is −(view-space position), i.e. it already points from surface to camera; negating it again inverts the rim (glow on the facing side). onBeforeCompile does nothing on WebGPURenderer/NodeMaterials: use TSL there.

### Agent Brief
> Add a motivated rim: fresnel power 3–5, warm colour matching the backlight, masked to the side facing the back light; brightest value on the character only at grazing angles.

---

<a id="aerial-perspective"></a>
## 22. Aerial Perspective & Height Fog

- **ID:** `aerial-perspective` · **Aliases:** Atmospheric depth · haze layers
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=aerial-perspective
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/aerial-perspective.png`
- **Core idea:** Push distant layers toward the sky colour: lighter, cooler, less saturated, with fog pooling in valleys. Flat cut-outs become miles of space.
- **Symptoms fixed:** `flat`, `cardboard`, `no depth`, `cluttered background`, `busy`, `same value`
- **Reads as:** Far planes lighter, cooler and softer; fog pooling low
- **Fails as:** Far mountains as dark and saturated as the foreground
- **Verification check:** Luminance per depth band rises monotonically from near to far.
- **12-frame inspection cue:** Fly-out from the hero to the horizon over 12 frames: frames 1-4 show distant mountains as dark and saturated as foreground; frames 5-12 show each depth band lighter and bluer, merging into the sky. Pass: mean luminance per depth band rises monotonically near → far; far band within 10 % of sky colour.

![Aerial Perspective & Height Fog — 12-frame before/after sheet](../assets/sheets/aerial-perspective.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Exp² density` | 0.006-0.02 per m | Depends on scene scale |
| `Height falloff` | 0.05-0.2 per m | Valleys foggy, peaks clear |
| `Fog colour` | = sky horizon | Seamless fade into sky |
| `Far plane luminance` | within 10 % of sky | Atmosphere reads continuous |

### Unity (URP 6)

**Packages / APIs:** `RenderSettings.fog (URP supports Linear/Exponential/Exp2)`, `URP Full Screen Pass Renderer Feature + Shader Graph (Fullscreen target)`, `Scene Depth node`

- Enable Lighting → Environment → Fog, mode Exponential Squared, colour = horizon colour.
- Add a Full Screen Pass Renderer Feature with a Fullscreen Shader Graph for height fog using Scene Depth → world position reconstruction.
- Stylised custom shaders: include fog via MixFog(color, InitializeInputDataFog(...)) or ComputeFogFactor.

```hlsl
// Fullscreen height fog (URP 17 Fullscreen Shader Graph Custom Function)
#include "Packages/com.unity.render-pipelines.core/ShaderLibrary/Common.hlsl"
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
void HeightFog_float(float2 UV, float3 SceneColor, float3 FogColor, float Density, float HeightFalloff, out float3 Color)
{
    float rawDepth = SampleSceneDepth(UV);
#if !UNITY_REVERSED_Z
    rawDepth = lerp(UNITY_NEAR_CLIP_VALUE, 1, rawDepth);
#endif
    float3 posWS = ComputeWorldSpacePosition(UV, rawDepth, UNITY_MATRIX_I_VP);
    float d = distance(posWS, _WorldSpaceCameraPos);
    float fog = (1.0 - exp(-d * Density)) * exp(-max(posWS.y, 0.0) * HeightFalloff);
    Color = lerp(SceneColor, FogColor, saturate(fog));
}
```

> **URP / Mobile trap:** The fullscreen pass needs the Depth Texture: enable it on the URP Asset or set the feature's Requirements to Depth, else SampleSceneDepth returns 0 on device while the Editor looks fine. Sky pixels (far plane) get full fog: mask rawDepth at the far plane if the skybox should stay clear.

### Three.js (r170+ / WebGL2)

**APIs:** `FogExp2`, `Scene.fog`, `Material.onBeforeCompile (fog_fragment)`, `TSL fog / rangeFogFactor (WebGPU)`

- scene.fog = new FogExp2(horizonColour, 0.012); match renderer clear colour/sky to it.
- Patch fog_fragment to add height falloff using world position.
- Keep fog colour = sky horizon colour so silhouettes fade into the sky.

```ts
scene.fog = new THREE.FogExp2('#b8c6e0', 0.012);
renderer.setClearColor('#b8c6e0');
mat.onBeforeCompile = (s) => {
  s.uniforms.uHeightK = { value: 0.08 };
  s.vertexShader = s.vertexShader.replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\nvarying float vWorldY;')
    .replace('#include <fog_vertex>', '#include <fog_vertex>\nvWorldY = (modelMatrix * vec4(transformed, 1.0)).y;');
  s.fragmentShader = s.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nvarying float vWorldY; uniform float uHeightK;')
    .replace('#include <fog_fragment>', `#ifdef USE_FOG
      float f = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
      f *= exp(-max(vWorldY, 0.0) * uHeightK);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(f, 0.0, 1.0));
    #endif`);
};
```

> **WebGL / Mobile trap:** fogDensity is only declared when scene.fog is FogExp2 (FOG_EXP2 define); swapping to linear Fog breaks the patched shader. vFogDepth is view-space depth, which makes fog rotate with the camera at the screen edges; use distance to camera for wide FOVs.

### Agent Brief
> Add aerial perspective with 4–5 clear depth bands: each band mixes 15–25 % toward the horizon colour, loses chroma, and gets valley height fog; the nearest band stays darkest.

---

<a id="wrapped-lighting"></a>
## 23. Wrapped Lighting & Warm Terminator

- **ID:** `wrapped-lighting` · **Aliases:** Half-Lambert · light wrap · ramp
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=wrapped-lighting
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/wrapped-lighting.png`
- **Core idea:** Let light wrap past the 90° line and tint the transition band warm red. Round forms read soft and fleshy instead of having a hard black edge.
- **Symptoms fixed:** `harsh shadow`, `plastic`, `cg look`, `hard terminator`, `black edge`, `skin`
- **Reads as:** A soft terminator with a warm, saturated band
- **Fails as:** A hard black terminator; plastic, CG-looking skin
- **Verification check:** Sample across the terminator: chroma peaks in the band instead of dipping to grey.
- **12-frame inspection cue:** Rotating sphere/character under one key, 12 frames: frames 1-4 show a grey, desaturated terminator between lit and shadow; frames 5-12 show a warm, saturated band hugging the terminator. Pass: sampled OKLCH chroma along a line across the terminator peaks in the band at ≥ 1.3× the lit-side chroma instead of dipping to grey.

![Wrapped Lighting & Warm Terminator — 12-frame before/after sheet](../assets/sheets/wrapped-lighting.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Wrap w` | 0.25-0.5 | Softens terminator; > 0.6 looks flat |
| `Band position` | ramp 0.35-0.5 | Sits on the terminator |
| `Band chroma` | ≥ 1.3× lit chroma | Warm subsurface feel |

### Unity (URP 6)

**Packages / APIs:** `Shader Graph Custom Function`, `Sample Texture 2D (ramp)`, `URP Lighting.hlsl`

- Diffuse = saturate((NdotL + w)/(1 + w)) with wrap w ≈ 0.3-0.5.
- Look up a 1D ramp (cool shadow → warm terminator band → lit) with that value.
- Multiply by light colour and shadow attenuation; add ambient.

```hlsl
#ifndef SHADERGRAPH_PREVIEW
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
#endif
void WrapRamp_float(float3 PositionWS, float3 NormalWS, float Wrap, UnityTexture2D Ramp, UnitySamplerState SS, out float3 Diffuse)
{
#ifdef SHADERGRAPH_PREVIEW
    Diffuse = 1; return;
#else
    Light l = GetMainLight(TransformWorldToShadowCoord(PositionWS));
    float ndl = dot(normalize(NormalWS), l.direction);
    float w = saturate((ndl + Wrap) / (1.0 + Wrap)) * lerp(0.35, 1.0, l.shadowAttenuation);
    float3 ramp = SAMPLE_TEXTURE2D(Ramp.tex, SS.samplerstate, float2(w, 0.5)).rgb;  // warm band near 0.35-0.5
    Diffuse = ramp * l.color;
#endif
}
```

> **URP / Mobile trap:** Ramp textures must be imported with Wrap Mode = Clamp and no mipmaps / compression (or ASTC 4x4) or the band bleeds and ends wrap around to the opposite colour at w = 1. Also set sRGB to match how you authored the ramp.

### Three.js (r170+ / WebGL2)

**APIs:** `MeshToonMaterial.gradientMap`, `DataTexture (NearestFilter)`, `onBeforeCompile (RE_Direct)`

- Quick path: MeshToonMaterial with a 3-5 texel gradientMap that has a warm band.
- Custom path: replace dotNL with (dotNL + w)/(1 + w) in the lambert/toon direct-light function.
- Sample across the terminator: chroma should peak in the band.

```ts
const ramp = new Uint8Array([ 70, 80, 140, 255,   // cool shadow
  205, 120, 80, 255,  // warm terminator band
  255, 225, 190, 255, // lit
]);
const gradientMap = new THREE.DataTexture(ramp, 3, 1, THREE.RGBAFormat);
gradientMap.minFilter = gradientMap.magFilter = THREE.LinearFilter;
gradientMap.colorSpace = THREE.SRGBColorSpace;
gradientMap.needsUpdate = true;
const toon = new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap });
toon.onBeforeCompile = (s) => {
  // includes are NOT expanded yet in onBeforeCompile: swap the whole chunk for a patched copy
  const chunk = THREE.ShaderChunk.lights_toon_pars_fragment.replace(
    'vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;',
    'float ndl = (dot(geometryNormal, directLight.direction) + 0.4) / 1.4; vec3 irradiance = texture2D(gradientMap, vec2(ndl, 0.0)).rgb * directLight.color;');
  s.fragmentShader = s.fragmentShader.replace('#include <lights_toon_pars_fragment>', chunk);
};
```

> **WebGL / Mobile trap:** onBeforeCompile receives shaders with #include lines still unexpanded, so you cannot string-match code inside a chunk directly: replace the #include with a patched THREE.ShaderChunk copy (as above). Assert the inner replace matched and pin your three version; chunk text changes between releases. MeshToonMaterial's default gradient uses NearestFilter for hard bands; Linear gives a painted band.

### Agent Brief
> Use wrapped diffuse (w ≈ 0.5) through a 3-stop ramp: cool shadow, warm saturated terminator band, lit. Characters and round props only, not hard architecture.

---

<a id="god-rays"></a>
## 24. Crepuscular God Rays & Dust Motes

- **ID:** `god-rays` · **Aliases:** Light shafts · radial scattering
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=god-rays
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/god-rays.png`
- **Core idea:** Blur the visible sky radially toward the sun so light streams through the gaps, and let dust glint only inside the beams. The air gains volume and the scene a direction.
- **Symptoms fixed:** `empty air`, `flat`, `no atmosphere`, `boring light`, `dull forest`, `no depth`
- **Reads as:** Beams cut by branches, motes glinting inside them
- **Fails as:** A uniform glow over everything; beams through solid walls
- **Verification check:** Rays appear only where the sky shows through occluders; motes outside beams stay dark.
- **12-frame inspection cue:** Camera pans past a tree line against the sun, 12 frames: frames 1-4 show uniform haze or rays crossing solid geometry; frames 5-12 show shafts only through gaps in the canopy, motes lit inside beams and dark outside. Pass: ray luminance > 0 only where sky is visible through occluders; motes outside beams ≤ 20 % of in-beam brightness.

![Crepuscular God Rays & Dust Motes — 12-frame before/after sheet](../assets/sheets/god-rays.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Samples` | 32-64 (mobile 24-32) | Banding vs cost |
| `Decay` | 0.9-0.97 | Ray length |
| `Resolution scale` | 0.25-0.5 | Rays are low-frequency; full res wastes fill rate |
| `Weight/exposure` | 0.3-0.6 | Visible shafts without washing out |

### Unity (URP 6)

**Packages / APIs:** `URP ScriptableRendererFeature + ScriptableRenderPass (RecordRenderGraph, Unity 6)`, `RenderGraphUtils.AddBlitPass`, `Particle System (motes)`

- Occlusion prepass: render a low-res mask (sky = white, geometry = black) from the depth texture.
- Radial blur that mask toward the sun's screen position (GPU Gems 3 ch.13, 32-64 samples) at 1/2-1/4 res.
- Composite additively; drive mote particle alpha by the same mask.

```csharp
using UnityEngine; using UnityEngine.Rendering;
using UnityEngine.Rendering.RenderGraphModule;
using UnityEngine.Rendering.RenderGraphModule.Util;
using UnityEngine.Rendering.Universal;
public class GodRaysPass : ScriptableRenderPass {
  readonly Material mat; public Vector4 sunUV;
  public GodRaysPass(Material m) { mat = m; renderPassEvent = RenderPassEvent.BeforeRenderingPostProcessing; requiresIntermediateTexture = true; }
  public override void RecordRenderGraph(RenderGraph rg, ContextContainer frame) {
    var res = frame.Get<UniversalResourceData>();
    if (res.isActiveTargetBackBuffer) return;
    var desc = rg.GetTextureDesc(res.activeColorTexture); desc.name = "_GodRays"; desc.width /= 2; desc.height /= 2; desc.clearBuffer = false;
    TextureHandle rays = rg.CreateTexture(desc);
    mat.SetVector("_SunUV", sunUV);
    rg.AddBlitPass(new RenderGraphUtils.BlitMaterialParameters(res.activeColorTexture, rays, mat, 0), "GodRays Radial");   // pass 0: mask+radial blur
    rg.AddBlitPass(new RenderGraphUtils.BlitMaterialParameters(rays, res.activeColorTexture, mat, 1), "GodRays Composite"); // pass 1: additive
  } }
```

> **URP / Mobile trap:** Unity 6 URP uses RenderGraph: Execute()/OnCameraSetup are Compatibility-Mode only (obsolete); implement RecordRenderGraph. Blitting back into activeColorTexture you also read needs requiresIntermediateTexture = true and a separate texture, and the pass-1 shader must blend additively (Blend One One) — reading and writing the same handle in one pass is illegal.

### Three.js (r170+ / WebGL2)

**APIs:** `postprocessing (pmndrs): EffectComposer, EffectPass, GodRaysEffect`, `Vector3.project`

- Create a bright sun mesh (MeshBasicMaterial, transparent false) as the light source.
- postprocessing GodRaysEffect(camera, sunMesh, {samples, density, decay, weight, resolutionScale}).
- Motes: Points whose opacity is multiplied by a screen-space shaft mask or fade by sun proximity.

```ts
import { EffectComposer, RenderPass, EffectPass, GodRaysEffect } from 'postprocessing';
import { HalfFloatType } from 'three';
const composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType });
composer.addPass(new RenderPass(scene, camera));
const sun = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 16), new THREE.MeshBasicMaterial({ color: '#ffe2a8' }));
sun.position.set(60, 40, -120); scene.add(sun);
const rays = new GodRaysEffect(camera, sun, {
  samples: 48, density: 0.94, decay: 0.92, weight: 0.4, exposure: 0.55, clampMax: 1, resolutionScale: 0.5,
});
composer.addPass(new EffectPass(camera, rays));
renderer.setAnimationLoop(() => composer.render());
```

> **WebGL / Mobile trap:** GodRaysEffect renders the light source into its own mask pass: if the sun mesh is transparent or uses depthWrite false it can disappear from the mask. With renderer.toneMapping set, pmndrs postprocessing expects you to disable renderer tone mapping and add a ToneMappingEffect at the end, or colours double-tonemap.

### Agent Brief
> Add crepuscular rays through foliage from an occlusion mask + radial blur (32 samples, decay 0.96), additive warm, and dust motes whose brightness is read from the shaft mask.

---

<a id="hemisphere-ao"></a>
## 25. Hemisphere Bounce & Warm-Tinted AO

- **ID:** `hemisphere-ao` · **Aliases:** Sky/ground ambient · coloured occlusion
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=hemisphere-ao
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/hemisphere-ao.png`
- **Core idea:** Light undersides with the ground's colour and tops with the sky's, and let crevices darken toward warm brown instead of soot grey. Objects sit in the world, not a void.
- **Symptoms fixed:** `dirty ao`, `grey`, `flat ambient`, `floating`, `sooty`, `lifeless`, `black ao`
- **Reads as:** Undersides take the ground colour; crevices are warm and soft
- **Fails as:** Uniform grey ambient; dirty black AO halos
- **Verification check:** A sampled crevice is warm, not neutral grey; the underside of a white object takes the ground hue.
- **12-frame inspection cue:** Close-up of a white prop on a warm floor, 12 frames orbit: frames 1-4 show neutral grey crevices and a blue-grey underside; frames 5-12 show warm crevices and the underside taking the floor's hue. Pass: sampled crevice pixel hue is warm (20-50°) not neutral; underside hue within 30° of the ground colour.

![Hemisphere Bounce & Warm-Tinted AO — 12-frame before/after sheet](../assets/sheets/hemisphere-ao.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Sky/ground intensity` | 0.6-1.0 | Fill without flattening the key |
| `AO tint` | rgb(0.6,0.32,0.22) ≈ warm umber | Crevices warm |
| `SSAO direct strength` | 0.1-0.25 | AO mostly in ambient |
| `SSAO radius` | 0.3-0.5 m | Contact-scale occlusion |

### Unity (URP 6)

**Packages / APIs:** `Lighting → Environment Lighting Source: Gradient`, `URP Screen Space Ambient Occlusion renderer feature`, `Shader Graph (Ambient node / Baked GI)`

- Environment Lighting = Gradient: sky (cool), equator (neutral), ground (warm bounce of the dominant floor colour).
- SSAO renderer feature: Direct Lighting Strength low (0.1-0.25), radius 0.3-0.5, After Opaque off on mobile.
- Custom shaders: tint occlusion instead of darkening: color *= lerp(aoTint, 1, ao).

```hlsl
// Custom Function: warm AO tint + hemisphere ambient (URP 17)
#ifndef SHADERGRAPH_PREVIEW
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/AmbientOcclusion.hlsl"
#endif
void WarmAO_float(float2 ScreenUV, float BakedAO, float3 NormalWS, float3 Albedo, float3 Sky, float3 Ground, float3 AOTint, out float3 Ambient)
{
    float ssao = 1.0;
#if !defined(SHADERGRAPH_PREVIEW) && defined(_SCREEN_SPACE_OCCLUSION)
    ssao = SampleAmbientOcclusion(ScreenUV);
#endif
    float ao = BakedAO * ssao;
    float3 hemi = lerp(Ground, Sky, NormalWS.y * 0.5 + 0.5);    // underside takes ground hue
    Ambient = Albedo * hemi * lerp(AOTint, 1.0, ao);            // warm crevices, not grey
}
```

> **URP / Mobile trap:** SSAO on mobile tile-based GPUs costs a depth-normals prepass plus a blur at full res; use Downsample, 'Depth' source (not Depth Normals) and Low sample count, or bake AO into vertex colours/lightmaps for static props. The _SCREEN_SPACE_OCCLUSION keyword must be declared (multi_compile_fragment) or SSAO is silently ignored.

### Three.js (r170+ / WebGL2)

**APIs:** `HemisphereLight`, `MeshStandardMaterial.aoMap (uses uv1 since r151 via aoMap channel)`, `onBeforeCompile aomap_fragment`

- HemisphereLight(sky, ground, ~0.8) as the bounce.
- Bake AO into a texture or vertex colour; assign aoMap.
- Patch aomap_fragment to tint occlusion warm instead of multiplying to grey.

```ts
scene.add(new THREE.HemisphereLight('#9fb7ff', '#b07a52', 0.8));
mat.aoMap = aoTexture;           // uses mat.aoMap.channel (default 0 = uv) in r151+
mat.aoMapIntensity = 1.0;
mat.onBeforeCompile = (s) => {
  s.uniforms.uAOTint = { value: new THREE.Color(0.62, 0.32, 0.22) };
  s.fragmentShader = 'uniform vec3 uAOTint;\n' + s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
  #ifdef USE_AOMAP
    // three already darkened by ambientOcclusion (multi-bounce + specular occlusion kept); now warm the occluded part
    reflectedLight.indirectDiffuse *= mix( uAOTint * 1.6, vec3( 1.0 ), ambientOcclusion );
  #endif`);
};
```

> **WebGL / Mobile trap:** Since r151 maps choose their UV set via texture.channel (aoMap no longer forces uv2); old tutorials that add a 'uv2' attribute silently do nothing now. Append after #include <aomap_fragment> instead of replacing it: the current chunk applies computeMultiBounceOcclusion and specular occlusion for STANDARD materials, which a hand-copied replacement silently drops.

### Agent Brief
> Hemisphere ambient (sky colour above, ground bounce below) and AO tinted warm brown (≈ #9e5238) instead of black; AO strength ≤ 0.6 on lit surfaces.

---

<a id="contact-shadows"></a>
## 26. Contact Shadows & Altitude-Scaled Blobs

- **ID:** `contact-shadows` · **Aliases:** Grounding · drop shadow
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=contact-shadows
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/contact-shadows.png`
- **Core idea:** Put a soft dark shadow under every object: tight and dark when touching, wider and fainter as it rises. Altitude becomes readable and nothing floats.
- **Symptoms fixed:** `floating`, `hovering`, `not grounded`, `sliding`, `depth unclear`, `no shadow`
- **Reads as:** Objects sit on the ground; jump height reads from the shadow
- **Fails as:** Floating characters, unreadable jump height
- **Verification check:** Crop at the base: every grounded object has a shadow; its size changes with height.
- **12-frame inspection cue:** Character jumps over 12 frames: frames 1-4 show feet floating with no shadow or a fixed blob; frames 5-12 show a dark blob under the feet that shrinks and fades as height increases and snaps back on landing. Pass: 100 % of grounded objects have a contact shadow in a base crop; blob radius shrinks to ~50 % and alpha to ~25 % at max height, monotonically.

![Contact Shadows & Altitude-Scaled Blobs — 12-frame before/after sheet](../assets/sheets/contact-shadows.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Grounded radius r0` | 0.6-1.0 × footprint | Anchors the object |
| `Grounded alpha a0` | 0.6-0.85 | Reads in daylight |
| `Shrink at hMax` | to 50 % | Height cue |
| `Fade at hMax` | to 25 % | Altitude cue |

### Unity (URP 6)

**Packages / APIs:** `URP Decal Projector (Decal renderer feature)`, `or a pooled blob quad + Physics.Raycast`, `URP Screen Space Shadows (optional)`

- Under each mover place a blob (DecalProjector with a radial gradient, or a quad).
- Each frame raycast down; radius = r0·(1 − 0.5·h/hmax), alpha = a0·(1 − 0.75·h/hmax).
- Keep real-time shadows for the hero only; blobs for everyone else on mobile.

```csharp
using UnityEngine;
using UnityEngine.Rendering.Universal;
public class BlobShadow : MonoBehaviour {
  public DecalProjector blob; public LayerMask ground; public float r0 = 0.8f, a0 = 0.75f, hMax = 3f;
  void LateUpdate() {
    if (Physics.Raycast(transform.position + Vector3.up * 0.1f, Vector3.down, out var hit, hMax + 0.1f, ground)) {
      float k = Mathf.Clamp01(hit.distance / hMax);
      float r = r0 * (1f - 0.5f * k);
      blob.enabled = true;
      blob.transform.SetPositionAndRotation(hit.point + hit.normal * 0.05f, Quaternion.LookRotation(-hit.normal));
      blob.size = new Vector3(r * 2f, r * 2f, 0.5f);
      blob.fadeFactor = a0 * (1f - 0.75f * k);
    } else blob.enabled = false;
  }
}
```

> **URP / Mobile trap:** DecalProjector projects along its local +Z: orient it with LookRotation(−normal) and keep the projection depth (size.z) small or the blob smears down walls and onto stairs below. Many projectors break batching per material instance — share one material and vary only size/fadeFactor (they're per-projector properties, not material properties).

### Three.js (r170+ / WebGL2)

**APIs:** `Mesh(PlaneGeometry) + MeshBasicMaterial (radial alpha map)`, `Raycaster`, `InstancedMesh for crowds`, `ContactShadows (drei, R3F)`

- Radial gradient texture (CanvasTexture) on a plane with transparent, depthWrite false, polygonOffset.
- Per frame raycast from each mover downward; scale and opacity from height.
- For crowds use one InstancedMesh and per-instance opacity via instanceColor alpha trick or a custom attribute.

```ts
const c = document.createElement('canvas'); c.width = c.height = 64;
const g = c.getContext('2d')!, grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
grad.addColorStop(0, 'rgba(30,20,40,1)'); grad.addColorStop(1, 'rgba(30,20,40,0)');
g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
const blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat);
const ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0);
export function blobUpdate(mover: THREE.Object3D, r0 = 0.8, a0 = 0.75, hMax = 3) {
  ray.set(mover.position, DOWN); ray.far = hMax;
  const hit = ray.intersectObject(ground, false)[0]; blob.visible = !!hit; if (!hit) return;
  const k = hit.distance / hMax;
  blob.position.copy(hit.point).y += 0.01;
  blob.scale.setScalar(2 * r0 * (1 - 0.5 * k)); blobMat.opacity = a0 * (1 - 0.75 * k);
}
```

> **WebGL / Mobile trap:** Raycasting against a high-poly ground per mover per frame is O(triangles); use three-mesh-bvh (computeBoundsTree) or a heightfield lookup. Transparent blobs sort by object centre; set renderOrder so blobs draw before characters' transparent parts.

### Agent Brief
> Give every character and dynamic prop an altitude-scaled contact blob (shrinks to 50 %, fades to 25 % at max height) plus a tight dark core while touching the ground.

---

<a id="practicals-inverse-square"></a>
## 27. Motivated Practicals & Inverse-Square Pools

- **ID:** `practicals-inverse-square` · **Aliases:** Lanterns · physical falloff
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=practicals-inverse-square
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/practicals-inverse-square.png`
- **Core idea:** Light night scenes from visible sources (lanterns, windows) and let their light fall off with distance squared: hot cores, long soft tails, believable pools.
- **Symptoms fixed:** `flat light`, `sticker`, `fake light`, `unmotivated`, `dark scene`, `night`
- **Reads as:** Bright pools under each lamp, fading into the dark
- **Fails as:** Flat hard-edged discs; light with no visible source
- **Verification check:** Every light pool has a visible emitter in view; luminance drops ~4× per doubling of distance.
- **12-frame inspection cue:** Walk past a lantern street, 12 frames: frames 1-4 show flat uniform lighting or pools with no visible emitter and a hard edge; frames 5-12 show each pool with a glowing lamp in view and luminance falling off smoothly with distance. Pass: every pool has a visible emitter; sampled luminance drops ~4× (±25 %) per doubling of distance; no cutoff ring.

![Motivated Practicals & Inverse-Square Pools — 12-frame before/after sheet](../assets/sheets/practicals-inverse-square.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Decay` | 2 (physical) | Correct pools |
| `Range/distance` | 0 (three) or ≥ 3× pool (Unity) | Avoid hard cutoff ring |
| `Flicker` | ±5-10 %, 1.5-4 Hz | Alive, not strobing |
| `Realtime lamps` | 1-2 near the hero | Mobile budget |

### Unity (URP 6)

**Packages / APIs:** `URP Point/Spot Light (physical inverse-square falloff)`, `Mixed lighting (baked)`, `Mathf.PerlinNoise`

- Every pool of light gets a visible emitter mesh (emissive lamp) in view.
- Point lights: range ≥ 3× pool radius so the physical falloff isn't clipped; bake static lamps, keep 1-2 realtime.
- Flicker: Perlin noise ±8 % on intensity (never Random per frame).

```csharp
using UnityEngine;
[RequireComponent(typeof(Light))]
public class LanternFlicker : MonoBehaviour {
  public float baseIntensity = 3f, amount = 0.08f, speed = 2.5f;
  public Renderer emitter; static readonly int Emission = Shader.PropertyToID("_EmissionColor");
  Light l; MaterialPropertyBlock mpb; float seed; Color emit;
  void Awake() { l = GetComponent<Light>(); mpb = new MaterialPropertyBlock(); seed = Random.value * 100f; emit = l.color * 4f; }
  void Update() {
    float n = Mathf.PerlinNoise(seed, Time.time * speed) * 2f - 1f;   // smooth -1..1
    float k = 1f + n * amount;
    l.intensity = baseIntensity * k;
    emitter.GetPropertyBlock(mpb); mpb.SetColor(Emission, emit * k); emitter.SetPropertyBlock(mpb);
  }
}
```

> **URP / Mobile trap:** URP Forward on mobile has a per-object additional-light limit (Per Object Limit, max 8; default 4) and Forward+ is required beyond that; extra lamps silently drop out as objects move. MaterialPropertyBlock on an SRP-Batcher material breaks batching for that renderer: fine for a few lamps, not for a whole street.

### Three.js (r170+ / WebGL2)

**APIs:** `PointLight(color, intensity, distance = 0, decay = 2)`, `MeshStandardMaterial.emissive`, `UnrealBloomPass / pmndrs BloomEffect`

- PointLight with decay = 2 (physical) and distance = 0 (no cutoff); intensity in candela since r155.
- Emissive lamp mesh with emissiveIntensity > 1 so bloom picks up the source.
- Flicker via smooth noise on intensity and emissiveIntensity together.

```ts
import { createNoise2D } from 'simplex-noise';
const noise = createNoise2D();
const lamp = new THREE.PointLight('#ffb36b', 18, 0, 2);       // candela, no cutoff, inverse-square
lamp.position.set(0, 2.2, 0); lamp.castShadow = false;
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12),
  new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffb36b', emissiveIntensity: 6 }));
bulb.position.copy(lamp.position); scene.add(lamp, bulb);
export function flicker(t: number) {
  const k = 1 + noise(t * 2.5, 3.1) * 0.08;
  lamp.intensity = 18 * k;
  (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = 6 * k;
}
```

> **WebGL / Mobile trap:** Since r155 (physically correct lights by default, legacy mode removed in r165) PointLight intensity is in candela; old tutorials' values like 1.0 look nearly black. Each PointLight with castShadow renders 6 shadow-map faces; on mobile keep shadows off for practicals.

### Agent Brief
> Light night areas with visible practicals only (lanterns, windows): physical inverse-square falloff, warm 2700 K, Perlin flicker ±8 %, every pool readable back to its source.

---

<a id="key-fill-ratio"></a>
## 28. Key-to-Fill Lighting Ratio

- **ID:** `key-fill-ratio` · **Aliases:** High-key · portrait 3:1 · chiaroscuro
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=key-fill-ratio
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/key-fill-ratio.png`
- **Core idea:** Decide how much brighter the lit side is than the shadow side: 1:1 is cheerful and flat, 3:1 a flattering portrait, 8:1 and beyond is drama.
- **Symptoms fixed:** `flat`, `washed out`, `too dark`, `no mood`, `crushed`, `harsh`, `contrast`
- **Reads as:** A deliberate mood: soft and friendly, or carved and dramatic
- **Fails as:** Accidental flatness, or crushed unreadable faces
- **Verification check:** Measured lit/shadow luminance on the face within ±20 % of the target ratio.
- **12-frame inspection cue:** Face probe under a slow key rotation, 12 frames: frames 1-4 show a flat-lit or crushed-black face with no consistent ratio; frames 5-12 show readable modelling with a stable lit/shadow relationship. Pass: measured linear lit/shadow luminance on the face within ±20 % of the target ratio on every frame.

![Key-to-Fill Lighting Ratio — 12-frame before/after sheet](../assets/sheets/key-fill-ratio.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Key:fill ratio` | 2:1 (friendly) - 4:1 (drama) | Casual mobile games sit at 2-3:1 |
| `Fill shadows` | off | One light casts shadows |
| `Measurement tolerance` | ±20 % | Practical accuracy |

### Unity (URP 6)

**Packages / APIs:** `Light (Directional/Spot)`, `RenderSettings.ambientIntensity`, `AsyncGPUReadback (measure)`

- Set key intensity I; fill = I / ratio (second light without shadows, or ambient).
- Measure: render a probe sphere/face, read back lit and shadow-side pixels with AsyncGPUReadback.
- Adjust until lit/shadow luminance matches the target ratio (2:1 friendly, 4:1 dramatic, 8:1 noir).

```csharp
using UnityEngine;
using UnityEngine.Rendering;
public class KeyFillProbe : MonoBehaviour {
  public Light key, fill; public float ratio = 3f; public RenderTexture probeRT; public Vector2Int litPx, shadowPx;
  void OnValidate() { if (key && fill) fill.intensity = key.intensity / ratio; }
  [ContextMenu("Measure")] void Measure() {
    AsyncGPUReadback.Request(probeRT, 0, TextureFormat.RGBAFloat, r => {
      if (r.hasError) return;
      var px = r.GetData<Color>();
      float L(Vector2Int p) { var c = px[p.y * probeRT.width + p.x]; return 0.2126f * c.r + 0.7152f * c.g + 0.0722f * c.b; }
      Debug.Log($"measured ratio {L(litPx) / Mathf.Max(1e-4f, L(shadowPx)):F2} (target {ratio})");
    });
  }
}
```

> **URP / Mobile trap:** Measure in linear HDR before tone mapping (an RGBAHalf/Float RT from a probe camera with post-processing off); measuring the final sRGB tonemapped frame compresses ratios and a 4:1 setup reads as ~2:1. AsyncGPUReadback isn't supported on some GLES devices: check SystemInfo.supportsAsyncGPUReadback.

### Three.js (r170+ / WebGL2)

**APIs:** `DirectionalLight`, `WebGLRenderTarget(type: HalfFloatType)`, `WebGLRenderer.readRenderTargetPixelsAsync`

- keyLight.intensity = I; fillLight.intensity = I / ratio.
- Render the probe into a HalfFloat target with toneMapping off.
- Read lit and shadow pixels and compare luminance.

```ts
key.intensity = 3; fill.intensity = key.intensity / RATIO;
const rt = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType });
export async function measureRatio(litXY: [number, number], shadowXY: [number, number]) {
  const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(rt); renderer.render(probeScene, probeCam); renderer.setRenderTarget(null);
  renderer.toneMapping = tm;
  const px = new Uint16Array(4);
  const lum = async ([x, y]: [number, number]) => {
    await renderer.readRenderTargetPixelsAsync(rt, x, y, 1, 1, px);
    const [r, g, b] = [px[0], px[1], px[2]].map(THREE.DataUtils.fromHalfFloat);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  return (await lum(litXY)) / Math.max(1e-4, await lum(shadowXY));
}
```

> **WebGL / Mobile trap:** Reading a HalfFloat target needs a Uint16Array and DataUtils.fromHalfFloat; passing a Float32Array throws or returns zeros on WebGL2. Render targets bypass renderer tone mapping/output colour space anyway, so measured values are linear — which is what you want.

### Agent Brief
> Set the lighting ratio by mood: menus and hub 2:1, gameplay 3:1, story beats 6–8:1; faces stay readable (shadow side ≥ 8 % luminance).
