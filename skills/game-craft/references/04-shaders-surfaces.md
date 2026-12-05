# Shaders & Surfaces (9 Techniques)

> Surface looks, colour discipline and stylised rendering.

## Index

| # | ID | Technique | 12-Frame Sheet | Reads as | Fails as |
| --- | --- | --- | --- | --- | --- |
| 29 | `triplanar` | [World-Space Triplanar Mapping](#triplanar) | [Sheet](../assets/sheets/triplanar.png) | Uniform texel density on every slope | Vertical streaks on cliffs, seams on rocks |
| 30 | `matcap` | [Single-Sample Matcap Shading](#matcap) | [Sheet](../assets/sheets/matcap.png) | A rich, art-directed material at almost zero cost | Lighting that ignores the world and swims when the camera spins |
| 31 | `radial-foliage-normals` | [Radial / Transferred Foliage Normals](#radial-foliage-normals) | [Sheet](../assets/sheets/radial-foliage-normals.png) | Canopies with big painterly light and shadow masses | Speckled noisy foliage, every card a different value |
| 32 | `bayer-dither` | [Bayer Ordered Dithering](#bayer-dither) | [Sheet](../assets/sheets/bayer-dither.png) | A smooth fade with correct depth and no sorting pops | Transparent objects popping in front of or behind each other |
| 33 | `notan-chroma-floor` | [Notan 3-Value Grouping & Chroma Floor](#notan-chroma-floor) | [Sheet](../assets/sheets/notan-chroma-floor.png) | Big light and dark shapes first, saturated colour inside them | Even grey mush; lifeless brown-grey palettes |
| 34 | `filmic-rolloff` | [Filmic Highlight Roll-Off & Split Toning](#filmic-rolloff) | [Sheet](../assets/sheets/filmic-rolloff.png) | Bright areas roll softly to white with colour intact | Flat clipped patches; hues shifting to yellow or cyan |
| 35 | `inverted-hull-outline` | [Inverted-Hull Ink & Painterly Dab Pass](#inverted-hull-outline) | [Sheet](../assets/sheets/inverted-hull-outline.png) | Clean ink contours and inner lines, painterly fills | Shapes melting together, or a blurry Kuwahara smear |
| 36 | `subsurface-scattering` | [Subsurface Scattering (Backlit)](#subsurface-scattering) | [Sheet](../assets/sheets/subsurface-scattering.png) | A warm glow through thin, soft materials when backlit | Dead dark silhouettes; plastic skin |
| 37 | `colour-script-halation` | [Colour Script, Halation & Chromatic Offset](#colour-script-halation) | [Sheet](../assets/sheets/colour-script-halation.png) | Each beat a distinct mood; lights glow like film | Every level the same palette; clinical digital lights |

---

<a id="triplanar"></a>
## 29. World-Space Triplanar Mapping

- **ID:** `triplanar` · **Aliases:** No UVs · cliff-stretch fix
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=triplanar
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/triplanar.png`
- **Core idea:** Project the texture from three axes and blend by the surface normal. Cliffs, rocks and terrain get even detail on every face with no UV stretching.
- **Symptoms fixed:** `stretching`, `streaks`, `smeared texture`, `uv seams`, `blurry cliffs`, `terrain`
- **Reads as:** Uniform texel density on every slope
- **Fails as:** Vertical streaks on cliffs, seams on rocks
- **Verification check:** On a cliff capture, texel density on vertical faces stays within 1.5× of flat ground.
- **12-frame inspection cue:** Orbit a cliff over 12 frames: frames 1-4 (UV mapped) show stretched streaks on vertical faces; frames 5-12 show consistent rock grain on walls and ground with soft seams at 45°. Pass: measured texel density on vertical faces within 1.5× of flat ground; no visible streaking.

![World-Space Triplanar Mapping — 12-frame before/after sheet](../assets/sheets/triplanar.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Blend sharpness` | 4-8 | Narrow seams, no smeared mix |
| `Tiling` | 0.1-0.5 per world unit | Match ground texel density |
| `Texel density ratio cliff/flat` | ≤ 1.5× | No stretched cliffs |

### Unity (URP 6)

**Packages / APIs:** `Shader Graph Triplanar node (Type Default/Normal, Blend)`, `Position/Normal Vector nodes (World or Object)`

- Triplanar node, Input Space = World for terrain/cliffs, Object for moving props (feed Object Position/Normal).
- Blend 4-8 for sharp transitions; tile via a world-scale multiplier.
- For normal maps set Type = Normal so the node reorients per plane; budget 3 samples per texture.

```hlsl
// Hand-written equivalent (URP HLSL), useful for a cheaper 2-sample variant on mobile
float3 TriplanarWeights(float3 n, float sharpness)
{
    float3 w = pow(abs(n), sharpness);
    return w / (w.x + w.y + w.z);
}
float3 SampleTriplanar(TEXTURE2D_PARAM(tex, smp), float3 posWS, float3 nWS, float tiling, float sharpness)
{
    float3 w = TriplanarWeights(nWS, sharpness);
    float3 x = SAMPLE_TEXTURE2D(tex, smp, posWS.zy * tiling).rgb;
    float3 y = SAMPLE_TEXTURE2D(tex, smp, posWS.xz * tiling).rgb;
    float3 z = SAMPLE_TEXTURE2D(tex, smp, posWS.xy * tiling).rgb;
    return x * w.x + y * w.y + z * w.z;
}
```

> **URP / Mobile trap:** World-space triplanar on moving or animated objects makes the texture swim; use Object space for props. Three samples × (albedo + normal + mask) = 9 fetches per pixel, often the most expensive shader on a mobile terrain: skip planes whose weight < 0.05 with a branch or bake for static rocks.

### Three.js (r170+ / WebGL2)

**APIs:** `TSL triplanarTexture / triplanarTextures (three/tsl)`, `positionWorld, normalWorld`, `onBeforeCompile (WebGL)`

- WebGPURenderer: triplanarTexture(texture(map), null, null, scale, positionWorld, normalWorld) as colorNode.
- WebGLRenderer: inject world position/normal varyings and blend three samples by pow(abs(N), k).
- Compare texel density on cliffs vs flat ground.

```ts
// WebGPU / TSL
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { texture, triplanarTexture, positionWorld, normalWorld, float } from 'three/tsl';
const rock = new MeshStandardNodeMaterial();
rock.colorNode = triplanarTexture(texture(rockMap), null, null, float(0.25), positionWorld, normalWorld);
// WebGL GLSL fragment helper (use with world-space varyings vWPos / vWNormal)
const triplanarGLSL = `
vec3 triplanar(sampler2D t, vec3 p, vec3 n, float k) {
  vec3 w = pow(abs(n), vec3(k)); w /= (w.x + w.y + w.z);
  return texture2D(t, p.zy).rgb * w.x + texture2D(t, p.xz).rgb * w.y + texture2D(t, p.xy).rgb * w.z;
}`;
```

> **WebGL / Mobile trap:** TSL triplanarTexture defaults to positionLocal/normalLocal (object space, per src/nodes/utils/TriplanarTextures.js); pass positionWorld/normalWorld explicitly for terrain. Without the 4th scale argument a 1-unit world tile looks huge on meter-scale scenes.

### Agent Brief
> Use world-space triplanar mapping (blend sharpness 4–6) for cliffs, rocks and terrain, object space for moving props, one shared tiling scale for texel density.

---

<a id="matcap"></a>
## 30. Single-Sample Matcap Shading

- **ID:** `matcap` · **Aliases:** Lit sphere · MatCap
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=matcap
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/matcap.png`
- **Core idea:** Store a whole material's lighting as a picture of a sphere and look it up with the view-space normal. Clay, gold, jade or velvet for one texture fetch, no lights needed.
- **Symptoms fixed:** `cheap material`, `plastic`, `expensive shader`, `flat`, `slow lighting`, `low end`
- **Reads as:** A rich, art-directed material at almost zero cost
- **Fails as:** Lighting that ignores the world and swims when the camera spins
- **Verification check:** Frame debugger: one texture sample per pixel for these materials, no light loops.
- **12-frame inspection cue:** Frame debugger over 12 frames with matcap vs lit materials: frames 1-4 show standard lit materials with light loops; frames 5-12 show matcap props with a single texture sample and consistent studio shading. Pass: frame debugger/Spector shows one texture sample per pixel and no light loop for matcap materials; no edge swimming at FOV 60°.

![Single-Sample Matcap Shading — 12-frame before/after sheet](../assets/sheets/matcap.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Matcap resolution` | 256-512 px | One sample, small memory |
| `Use cases` | icons, collectibles, low tier | Cheapest believable shading |
| `Mipmaps` | off | Avoid border bleed |

### Unity (URP 6)

**Packages / APIs:** `Shader Graph (Unlit)`, `Transform node (World → View, Direction)`, `Sample Texture 2D`

- Unlit graph: Normal Vector (World) → Transform World→View (Direction) → xy·0.5+0.5 → UV.
- Sample the matcap texture with that UV → Base Color.
- Use for UI 3D icons, collectibles and the low-end quality tier (one sample, no light loop).

```hlsl
// URP HLSL equivalent of the graph
TEXTURE2D(_MatCap); SAMPLER(sampler_MatCap);
half3 MatcapColor(float3 normalWS, float3 positionWS)
{
    float3 nVS = normalize(mul((float3x3)UNITY_MATRIX_V, normalWS));
    float3 vVS = normalize(TransformWorldToView(positionWS));      // perspective-correct variant
    float3 r = reflect(vVS, nVS);
    float m = 2.0 * sqrt(r.x * r.x + r.y * r.y + (r.z + 1.0) * (r.z + 1.0));
    float2 uv = r.xy / m + 0.5;
    return SAMPLE_TEXTURE2D(_MatCap, sampler_MatCap, uv).rgb;
}
```

> **URP / Mobile trap:** The simple n.xy·0.5+0.5 matcap swims at screen edges with wide FOVs (it assumes orthographic view); use the reflection-vector form above for perspective cameras. Import matcaps with Clamp wrap and mipmaps off, or the rim samples bleed the texture border.

### Three.js (r170+ / WebGL2)

**APIs:** `MeshMatcapMaterial({ matcap })`, `TSL matcapUV`

- new MeshMatcapMaterial({ matcap: texture }) — built in, no lights needed.
- Set matcap texture colorSpace = SRGBColorSpace.
- Use for icons/collectibles/low tier; it ignores scene lights by design.

```ts
const tex = await new THREE.TextureLoader().loadAsync('/matcaps/warm-clay.png');
tex.colorSpace = THREE.SRGBColorSpace;
tex.generateMipmaps = false;
tex.minFilter = THREE.LinearFilter;
const clay = new THREE.MeshMatcapMaterial({ matcap: tex, color: '#ffffff' });
for (const coin of coins) coin.material = clay;
// WebGPU/TSL: import { matcapUV, texture } from 'three/tsl';
// nodeMat.colorNode = texture(tex, matcapUV);
```

> **WebGL / Mobile trap:** Matcap ignores shadows and scene lights, so mixing matcap props into a lit scene looks pasted-on when the key light moves; reserve it for UI/collectibles or bake the scene's key direction into the matcap. Forgetting colorSpace = SRGB makes matcaps look washed out.

### Agent Brief
> Use matcap shading for collectibles, UI 3D icons and the low-end tier: one painted 256² matcap per material class, view-space normal lookup, optional rim on top.

---

<a id="radial-foliage-normals"></a>
## 31. Radial / Transferred Foliage Normals

- **ID:** `radial-foliage-normals` · **Aliases:** Canopy normals · painted trees
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=radial-foliage-normals
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/radial-foliage-normals.png`
- **Core idea:** Replace each leaf card's own normal with the direction from the canopy centre. Hundreds of leaves light as one soft cloud with a bright side and a cool shadow side.
- **Symptoms fixed:** `noisy foliage`, `speckled trees`, `confetti`, `busy leaves`, `messy trees`, `ghibli`
- **Reads as:** Canopies with big painterly light and shadow masses
- **Fails as:** Speckled noisy foliage, every card a different value
- **Verification check:** Squint at the canopy capture: one light side, one shadow side, no salt-and-pepper.
- **12-frame inspection cue:** Squint test on a canopy under a rotating sun, 12 frames: frames 1-4 show salt-and-pepper speckle of lit/dark cards; frames 5-12 show one coherent light side and one shadow side like a sphere. Pass: blurred (8 px) canopy luminance shows a single smooth gradient; speckle variance drops ≥ 60 % vs baseline.

![Radial / Transferred Foliage Normals — 12-frame before/after sheet](../assets/sheets/radial-foliage-normals.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Radial blend` | 0.65-0.9 | Volume read vs leaf detail |
| `Centre offset` | 10-20 % below bbox centre | Undersides darker |
| `Alpha cutoff` | 0.4-0.5 | Clean silhouettes |

### Unity (URP 6)

**Packages / APIs:** `DCC normal transfer (Blender Data Transfer modifier)`, `or Shader Graph vertex normal override`, `Mesh.SetNormals (bake at import)`

- Best: in Blender transfer normals from an ellipsoid proxy to the leaf cards before export.
- Runtime alternative: AssetPostprocessor that blends each normal toward normalize(pos − canopyCentre) by 0.65-0.9.
- Keep two-sided lighting consistent: flip normal for back faces in the shader only for transmission.

```csharp
using UnityEditor;
using UnityEngine;
public class RadialFoliageNormals : AssetPostprocessor {
  void OnPostprocessModel(GameObject root) {
    if (!assetPath.Contains("/Foliage/")) return;
    foreach (var mf in root.GetComponentsInChildren<MeshFilter>()) {
      var mesh = mf.sharedMesh; var v = mesh.vertices; var n = mesh.normals;
      Vector3 c = mesh.bounds.center + Vector3.down * mesh.bounds.extents.y * 0.2f;   // canopy centre
      for (int i = 0; i < v.Length; i++) n[i] = Vector3.Lerp(n[i], (v[i] - c).normalized, 0.8f).normalized;
      mesh.SetNormals(n);
      mesh.RecalculateTangents();
    }
  }
}
```

> **URP / Mobile trap:** Baking radial normals then letting the importer 'Calculate' normals (or Mesh Compression) overwrites them; set Normals = Import and avoid re-import settings that recalc. If foliage uses normal maps, the tangent frame must be recalculated after the edit or lighting inverts on half the cards.

### Three.js (r170+ / WebGL2)

**APIs:** `BufferGeometry.attributes.normal`, `Box3.getCenter`, `BufferAttribute.needsUpdate`

- After loading the canopy, compute its centre from the bounding box.
- Blend each vertex normal toward normalize(pos − centre) by 0.65-0.9.
- Mark the normal attribute dirty; keep side = DoubleSide only if needed.

```ts
export function radialNormals(geom: THREE.BufferGeometry, blend = 0.8) {
  geom.computeBoundingBox();
  const c = geom.boundingBox!.getCenter(new THREE.Vector3());
  c.y -= (geom.boundingBox!.max.y - geom.boundingBox!.min.y) * 0.1;
  const pos = geom.attributes.position, nor = geom.attributes.normal;
  const p = new THREE.Vector3(), n = new THREE.Vector3(), r = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i);
    r.subVectors(p, c).normalize();
    n.lerp(r, blend).normalize();
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  nor.needsUpdate = true;
}
```

> **WebGL / Mobile trap:** Do it per canopy (per tree), not on a merged forest geometry, or every tree points at the forest's single centre. With side = DoubleSide three flips normals for back faces (gl_FrontFacing), which re-introduces salt-and-pepper; use FrontSide cards with both faces modelled, or alphaTest + front side.

### Agent Brief
> Transfer foliage normals from a canopy proxy at 65–90 %, light the crown in three value zones, wrapped diffuse for soft transitions.

---

<a id="bayer-dither"></a>
## 32. Bayer Ordered Dithering

- **ID:** `bayer-dither` · **Aliases:** Screen-door transparency · dither fade
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=bayer-dither
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/bayer-dither.png`
- **Core idea:** Fade objects by discarding pixels in a fixed 4×4 pattern instead of alpha blending. They stay opaque, depth-correct and cheap, with no sorting errors.
- **Symptoms fixed:** `sorting`, `transparency pop`, `wrong order`, `overdraw`, `alpha sorting`, `lod fade`
- **Reads as:** A smooth fade with correct depth and no sorting pops
- **Fails as:** Transparent objects popping in front of or behind each other
- **Verification check:** No transparent-queue entries for faded props in the frame debugger; overlap order correct in captures.
- **12-frame inspection cue:** Camera moves through a hedge, 12 frames: frames 1-4 show alpha-blended props sorting wrong (character drawn behind leaves) or a hard pop; frames 5-12 show a regular stipple fade with correct overlap order. Pass: 0 faded props in the transparent queue (frame debugger), and overlap order correct in 12/12 captures.

![Bayer Ordered Dithering — 12-frame before/after sheet](../assets/sheets/bayer-dither.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Matrix` | 4×4 Bayer (16 levels) | Matches Shader Graph Dither |
| `Near-camera fade` | 0.8-2.5 m | Occluding props dissolve |
| `LOD cross-fade` | 0.2-0.5 s | Hides LOD pops |

### Unity (URP 6)

**Packages / APIs:** `Shader Graph Dither node → Alpha Clip Threshold`, `LODGroup (Fade Mode: Cross Fade, Animate Cross-fading)`, `LODCrossFade keyword`

- Opaque graph with Alpha Clipping on; Alpha = 1, Alpha Clip Threshold = Dither(In = 1 − fade).
- Drive fade from camera distance (near fades) or unity_LODFade.x for LOD cross-fade.
- Keep depth write on; the object stays in the opaque queue.

```hlsl
// Same math as the Shader Graph Dither node (4x4 Bayer, thresholds n/17), used for alpha-clip fades
float Bayer4(float2 pixel)
{
    const float T[16] = { 1, 9, 3, 11, 13, 5, 15, 7, 4, 12, 2, 10, 16, 8, 14, 6 };
    uint i = (uint(pixel.x) % 4) * 4 + uint(pixel.y) % 4;
    return T[i] / 17.0;
}
void DitherFade_float(float4 ScreenPos, float Fade, out float ClipValue)
{
    float2 px = ScreenPos.xy / ScreenPos.w * _ScreenParams.xy;
    ClipValue = Fade - Bayer4(px);     // feed to clip(): <0 discards
}
```

> **URP / Mobile trap:** Alpha-clipped (discard) shaders disable early-Z on many tile-based mobile GPUs (PowerVR/Mali) for that draw: use dither fade only on the few objects that need it, not every prop permanently. At 50 % fade the 4×4 pattern is visible at low resolution—combine with TAA or a temporal offset if you have it.

### Three.js (r170+ / WebGL2)

**APIs:** `Material.onBeforeCompile (alphatest)`, `gl_FragCoord`, `Material.alphaHash (r154+)`

- Quick path: material.alphaHash = true with opacity as fade (hashed alpha, stays opaque-sorted).
- Ordered dither: inject bayer4(gl_FragCoord.xy) and discard when fade < threshold.
- Keep transparent = false, depthWrite = true.

```ts
mat.transparent = false; mat.depthWrite = true;
mat.userData.fade = { value: 1 };
mat.onBeforeCompile = (s) => {
  s.uniforms.uFade = mat.userData.fade;
  s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float uFade;
  float bayer4(vec2 p) {
    ivec2 i = ivec2(mod(p, 4.0));
    int idx = i.x * 4 + i.y;
    float t[16] = float[16](1.,9.,3.,11.,13.,5.,15.,7.,4.,12.,2.,10.,16.,8.,14.,6.);
    return t[idx] / 17.0;
  }
  void main() {
    if (uFade < bayer4(gl_FragCoord.xy)) discard;`);
};
// per frame: mat.userData.fade.value = THREE.MathUtils.smoothstep(dist, 0.8, 2.5);
```

> **WebGL / Mobile trap:** Const arrays with float[16](...) need GLSL ES 3.00 (WebGL2, which three uses by default since r163 dropped WebGL1). Shadows still render the full object: also patch the customDepthMaterial/customDistanceMaterial or the faded prop keeps casting a solid shadow.

### Agent Brief
> Fade LOD transitions, camera-near props and occluders with 4×4 Bayer dither (alpha clip, depth write on) instead of alpha blending; TAA optional to smooth the pattern.

---

<a id="notan-chroma-floor"></a>
## 33. Notan 3-Value Grouping & Chroma Floor

- **ID:** `notan-chroma-floor` · **Aliases:** Squint test · OKLCH ≥ 0.08
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=notan-chroma-floor
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/notan-chroma-floor.png`
- **Core idea:** Organise the frame into three big value shapes (dark, mid, light) that read when you squint, and keep every intended colour above OKLCH chroma 0.08. Images read at a glance and never go muddy.
- **Symptoms fixed:** `muddy`, `grey`, `washed out`, `unreadable`, `busy`, `dull colours`, `low contrast`
- **Reads as:** Big light and dark shapes first, saturated colour inside them
- **Fails as:** Even grey mush; lifeless brown-grey palettes
- **Verification check:** The 3-value posterize shows ≥ 2 large connected shapes; palette chroma ≥ 0.08 except deliberate neutrals.
- **12-frame inspection cue:** 3-value posterize of 12 gameplay frames: frames 1-4 show salt-and-pepper value noise with the hero in the same value as the background; frames 5-12 show 2-3 big connected shapes and the hero isolated. Pass: ≥ 2 large connected value regions per frame; palette chroma ≥ 0.08 except listed neutrals.

![Notan 3-Value Grouping & Chroma Floor — 12-frame before/after sheet](../assets/sheets/notan-chroma-floor.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Value groups` | 3 (dark/mid/light) | Classic notan readability |
| `Large shapes` | ≥ 2 connected regions | Readable composition |
| `Palette chroma floor` | OKLCH C ≥ 0.08 | Saturated, not muddy |
| `Hero value` | isolated in its own group | Instant read |

### Unity (URP 6)

**Packages / APIs:** `URP Volume (Color Adjustments saturation -100)`, `Full Screen Pass Renderer Feature (posterize)`, `Editor tool (OKLCH palette audit)`

- Debug Volume: Color Adjustments saturation −100, plus a 3-level posterize full-screen pass toggled by a key in dev builds.
- Check that the 3-value image shows ≥ 2 large connected shapes and the hero sits in its own value group.
- Audit palette tokens in OKLCH: chroma ≥ 0.08 except deliberate neutrals.

```hlsl
// Fullscreen Shader Graph Custom Function: 3-value notan preview (dev builds only)
void Notan3_float(float3 SceneColor, float Low, float High, out float3 Color)
{
    float l = dot(SceneColor, float3(0.2126, 0.7152, 0.0722));   // linear luminance
    l = pow(saturate(l), 1.0 / 2.2);                              // perceptual-ish
    float v = l < Low ? 0.12 : (l < High ? 0.5 : 0.92);           // dark / mid / light
    Color = v.xxx;
}
// Typical thresholds: Low = 0.33, High = 0.66. Toggle the renderer feature with a debug key.
```

> **URP / Mobile trap:** Running the notan check after tonemapping is what players see; running it on HDR scene colour before tonemapping gives a different grouping. Put the pass at AfterRenderingPostProcessing. Strip it from release builds (scripting define) so it can't ship enabled.

### Three.js (r170+ / WebGL2)

**APIs:** `postprocessing EffectPass + custom Effect`, `culori (oklch conversion) for palette audit`

- A review-only posterize pass: luminance → 3 levels.
- Palette as OKLCH JSON; script asserts chroma ≥ 0.08 except listed neutrals.
- Run the audit in CI-free local check (node script).

```ts
import { converter } from 'culori';
const toOklch = converter('oklch');
const palette: Record<string, string> = { grass: '#6fb347', roof: '#ec5f8a', stone: '#8d8a86', sky: '#9fc4ff' };
const NEUTRAL = new Set(['stone']);
for (const [name, hex] of Object.entries(palette)) {
  const c = toOklch(hex)!;
  if (!NEUTRAL.has(name) && (c.c ?? 0) < 0.08) throw new Error(name + ' chroma ' + c.c!.toFixed(3) + ' < 0.08');
}
export const notanFrag = `uniform float uLow; uniform float uHigh;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float l = dot(inputColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  outputColor = vec4(vec3(l < uLow ? 0.12 : l < uHigh ? 0.5 : 0.92), 1.0);
}`;
```

> **WebGL / Mobile trap:** pmndrs Effect fragments receive inputColor in linear space before the final encoding; thresholds tuned on sRGB screenshots (0.33/0.66) need converting (≈ 0.09/0.39 linear). Keep the notan pass out of production bundles via a dev flag.

### Agent Brief
> Group each screen into 3 value masses (dark ≤ 30 %, mid, light ≥ 70 % L) that survive a 5 % thumbnail; intended colours at OKLCH chroma ≥ 0.08; check with squint and 3-value views.

---

<a id="filmic-rolloff"></a>
## 34. Filmic Highlight Roll-Off & Split Toning

- **ID:** `filmic-rolloff` · **Aliases:** Tone-map shoulder · ACES / AgX / Neutral
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=filmic-rolloff
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/filmic-rolloff.png`
- **Core idea:** Compress bright light smoothly into white instead of clipping it, and tint shadows and highlights slightly apart. Suns and lanterns keep their colour and the frame looks graded.
- **Symptoms fixed:** `blown out`, `clipped`, `overexposed`, `yellow highlights`, `harsh`, `flat white`, `hdr`
- **Reads as:** Bright areas roll softly to white with colour intact
- **Fails as:** Flat clipped patches; hues shifting to yellow or cyan
- **Verification check:** Histogram has no hard spike at 255; sampled sun and lantern hue match their source colours.
- **12-frame inspection cue:** Sunset frame with sun disc and lanterns, 12 frames exposure sweep: frames 1-4 (no tonemapping) show flat white blown areas and a histogram spike at 255; frames 5-12 show highlights rolling off with retained hue. Pass: < 0.5 % of pixels at 255; sampled sun and lantern hue within 15° of their source colours.

![Filmic Highlight Roll-Off & Split Toning — 12-frame before/after sheet](../assets/sheets/filmic-rolloff.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Tone mapper` | Neutral (UI/brand colours) or AgX/ACES (cinematic) | Hue fidelity vs filmic |
| `Exposure` | -0.5 to +0.7 EV | Scene-dependent |
| `Split-tone amount` | 10-20 % | Mood without colour cast |
| `Clipped pixels` | < 0.5 % at 255 | Highlights roll off |

### Unity (URP 6)

**Packages / APIs:** `URP Volume: Tonemapping (Neutral / ACES)`, `Split Toning`, `Color Adjustments (Post Exposure)`

- Camera: Post Processing on, HDR on in the URP Asset (needed for highlight roll-off).
- Volume: Tonemapping Neutral (keeps saturation) or ACES; Split Toning shadows teal, highlights warm at 10-20 % balance.
- Compare both on the same frame with sun and lantern in view; check histogram for a spike at 255.

```csharp
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
public class FilmicSetup : MonoBehaviour {
  public Volume volume;
  void Start() {
    var p = volume.profile;
    if (!p.TryGet(out Tonemapping tm)) tm = p.Add<Tonemapping>(true);
    tm.mode.Override(TonemappingMode.Neutral);
    if (!p.TryGet(out SplitToning st)) st = p.Add<SplitToning>(true);
    st.shadows.Override(new Color(0.36f, 0.62f, 0.66f));
    st.highlights.Override(new Color(0.98f, 0.76f, 0.52f));
    st.balance.Override(-15f);
    if (!p.TryGet(out ColorAdjustments ca)) ca = p.Add<ColorAdjustments>(true);
    ca.postExposure.Override(0.3f);
  } }
```

> **URP / Mobile trap:** volume.profile instantiates a per-volume copy (like renderer.material); editing sharedProfile changes the asset on disk in the Editor. Without HDR enabled on the URP Asset (often off on low-end mobile quality tiers) values clip at 1 before tonemapping and roll-off is lost.

### Three.js (r170+ / WebGL2)

**APIs:** `WebGLRenderer.toneMapping (AgXToneMapping = 6, NeutralToneMapping = 7, ACESFilmicToneMapping = 4)`, `toneMappingExposure`, `OutputPass (when using EffectComposer)`

- renderer.toneMapping = AgXToneMapping (filmic, desaturates highlights) or NeutralToneMapping (keeps hue/saturation).
- toneMappingExposure as EV (2^ev).
- With EffectComposer, end the chain with OutputPass so tone mapping + sRGB happen once; split tone in a custom pass before it.

```ts
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
renderer.toneMapping = THREE.NeutralToneMapping;          // or THREE.AgXToneMapping
renderer.toneMappingExposure = Math.pow(2, 0.3);
const split = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uShadow: { value: new THREE.Color(0.36, 0.62, 0.66) }, uHigh: { value: new THREE.Color(0.98, 0.76, 0.52) }, uAmt: { value: 0.15 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform vec3 uShadow, uHigh; uniform float uAmt; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(.2126,.7152,.0722)); vec3 tint = mix(uShadow, uHigh, smoothstep(0., 1., l / (l + 1.))); gl_FragColor = vec4(c.rgb * mix(vec3(1.), tint * 1.6, uAmt), c.a); }',
});
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera)); composer.addPass(split); composer.addPass(new OutputPass());
```

> **WebGL / Mobile trap:** With EffectComposer, renderer.toneMapping is only applied by OutputPass (render targets skip it); forgetting OutputPass gives an untonemapped, linear-looking image, while adding a ToneMapping shader as well double-tonemaps. ACESFilmic shifts saturated reds/blues toward yellow/purple; Neutral (Khronos PBR Neutral) preserves brand colours.

### Agent Brief
> Use a filmic tone mapper (Neutral for saturated art, AgX/ACES for cinematic), never clip; subtle split toning (shadows cool, highlights warm, ≤ 15 %); hue-preserving bloom.

---

<a id="inverted-hull-outline"></a>
## 35. Inverted-Hull Ink & Painterly Dab Pass

- **ID:** `inverted-hull-outline` · **Aliases:** Back-face outline · gouache filter
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=inverted-hull-outline
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/inverted-hull-outline.png`
- **Core idea:** Draw each mesh again, slightly inflated, back faces only, in ink colour for crisp outlines; then optionally paint the image in small oriented dabs while guarding the edges.
- **Symptoms fixed:** `flat`, `melting shapes`, `no outline`, `blurry`, `smeared`, `mushy`, `toon`
- **Reads as:** Clean ink contours and inner lines, painterly fills
- **Fails as:** Shapes melting together, or a blurry Kuwahara smear
- **Verification check:** Outline width stays constant on screen across distance within ±1 px.
- **12-frame inspection cue:** Dolly from 2 m to 30 m over 12 frames: frames 1-4 (object-space width) show the outline vanishing far away and fat up close, with gaps on cube corners; frames 5-12 show a constant-width, gapless ink line. Pass: measured outline width stays constant on screen within ±1 px across distance; no corner gaps.

![Inverted-Hull Ink & Painterly Dab Pass — 12-frame before/after sheet](../assets/sheets/inverted-hull-outline.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Outline width` | 1.5-3 px @1080p | Readable ink at arm's length |
| `Outline colour` | dark hue of the albedo, not pure black | Painterly, not cartoon-cheap |
| `Normals` | smoothed/baked | No corner gaps |

### Unity (URP 6)

**Packages / APIs:** `URP Renderer Feature: Render Objects (Override Material, Layer Mask)`, `custom outline shader (Cull Front)`

- Outline shader: Cull Front, vertex pushed along the normal in clip space × width so the screen width stays constant.
- Add a Render Objects renderer feature (AfterRenderingOpaques) with the outline material as override, filtered to an 'Outline' layer.
- Bake smoothed normals into a UV channel/tangents for hard-edged meshes to avoid split outlines.

```hlsl
// URP outline pass (vertex), constant screen-space width
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
float _OutlineWidthPx; half4 _OutlineColor;
struct A { float4 positionOS : POSITION; float3 normalOS : NORMAL; };
struct V { float4 positionCS : SV_POSITION; };
V vert(A i)
{
    V o;
    o.positionCS = TransformObjectToHClip(i.positionOS.xyz);
    float3 nCS = mul((float3x3)UNITY_MATRIX_VP, TransformObjectToWorldNormal(i.normalOS));
    float2 offset = normalize(nCS.xy) * (_OutlineWidthPx * 2.0 / _ScreenParams.xy) * o.positionCS.w;
    o.positionCS.xy += offset;                                     // Cull Front in the pass
    return o;
}
half4 frag(V i) : SV_Target { return _OutlineColor; }
```

> **URP / Mobile trap:** Hard-edged meshes (split normals) open gaps at corners because each split vertex pushes a different direction; bake averaged normals into UV3/tangent at import and push along those. Render Objects with override material breaks SRP batching per-object only slightly, but it doubles draw calls—restrict to the outline layer.

### Three.js (r170+ / WebGL2)

**APIs:** `Mesh clone with side: BackSide`, `Material.onBeforeCompile (project_vertex)`, `OutlineEffect (three/addons/effects/OutlineEffect.js)`

- Clone the mesh with a BackSide MeshBasicMaterial; share geometry.
- In onBeforeCompile push the clip-space position along the projected normal by width·w for constant pixel width.
- Or use OutlineEffect for a quick whole-scene version.

```ts
export function addOutline(mesh: THREE.Mesh, px = 2.5, color = '#2a1a1f') {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uPx = { value: px };
    s.uniforms.uRes = { value: renderer.getDrawingBufferSize(new THREE.Vector2()) };
    s.vertexShader = 'uniform float uPx; uniform vec2 uRes;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 nClip = mat3(projectionMatrix) * normalize(normalMatrix * normal);   // objectNormal is undefined in MeshBasic without envmap/skinning
      gl_Position.xy += normalize(nClip.xy) * (uPx * 2.0 / uRes) * gl_Position.w;`);
  };
  const hull = new THREE.Mesh(mesh.geometry, mat);
  hull.renderOrder = mesh.renderOrder - 1;
  mesh.add(hull);
  return hull;
}
```

> **WebGL / Mobile trap:** For SkinnedMesh use a SkinnedMesh clone bound to the same skeleton (hull.bind(mesh.skeleton, mesh.bindMatrix)) or the outline stays in bind pose. The uRes uniform must be updated on resize, or widths change after rotation on phones.

### Agent Brief
> Add inverted-hull outlines (2–3 px at phone scale, width scaled by distance, ink #2a1630 not black) and an edge-guarded painterly dab pass; no outlines on far LODs.

---

<a id="subsurface-scattering"></a>
## 36. Subsurface Scattering (Backlit)

- **ID:** `subsurface-scattering` · **Aliases:** SSS · translucency · thickness map
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=subsurface-scattering
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/subsurface-scattering.png`
- **Core idea:** Let light pass through thin parts (leaves, ears, gummy candy, wax) and come out tinted. Backlit objects glow from inside instead of turning into dark cardboard.
- **Symptoms fixed:** `plastic`, `cardboard`, `dead leaves`, `waxy`, `no glow`, `flat skin`, `backlit`
- **Reads as:** A warm glow through thin, soft materials when backlit
- **Fails as:** Dead dark silhouettes; plastic skin
- **Verification check:** In a backlit capture, thin areas are brighter and warmer than thick areas of the same material.
- **12-frame inspection cue:** Backlit turntable of an ear/leaf, 12 frames: frames 1-4 show uniformly dark backlit surfaces; frames 5-12 show thin edges glowing warm while thick areas stay dark. Pass: in a backlit capture thin areas are ≥ 1.5× brighter and warmer (hue shift toward red) than thick areas of the same material.

![Subsurface Scattering (Backlit) — 12-frame before/after sheet](../assets/sheets/subsurface-scattering.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Distortion` | 0.1-0.5 | How much the normal bends transmission |
| `Power` | 2-6 | Tightness of the backlit glow |
| `Scatter colour` | warm red-orange (skin/leaves) | Blood/chlorophyll tint |
| `Scale` | 0.5-2 | Brightness of thin areas |

### Unity (URP 6)

**Packages / APIs:** `Shader Graph Custom Function (fast SSS)`, `thickness map (baked inverted AO)`, `URP Lighting.hlsl`

- Bake a thickness map (inverted AO from inside) for ears, leaves, wax, jelly.
- Fast SSS: transmission = pow(saturate(dot(V, −(L + N·distortion))), power) × scale × (1 − thickness).
- Multiply by a warm scatter colour and the light colour; add to emission or diffuse.

```hlsl
#ifndef SHADERGRAPH_PREVIEW
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
#endif
void FastSSS_float(float3 PositionWS, float3 NormalWS, float3 ViewDirWS, float Thickness, float Distortion,
                   float Power, float Scale, float3 ScatterColor, out float3 Transmission)
{
#ifdef SHADERGRAPH_PREVIEW
    Transmission = 0; return;
#else
    Light l = GetMainLight();
    float3 H = normalize(l.direction + NormalWS * Distortion);
    float t = pow(saturate(dot(normalize(ViewDirWS), -H)), Power) * Scale;
    Transmission = t * (1.0 - Thickness) * ScatterColor * l.color;     // thin = bright and warm
#endif
}
```

> **URP / Mobile trap:** Don't multiply transmission by shadowAttenuation from the main shadow map: the lit back side is by definition in its own shadow, which kills the effect. Clamp Power ≥ 1 and keep Scale low on mobile HDR off, or the ears saturate to flat orange.

### Three.js (r170+ / WebGL2)

**APIs:** `MeshPhysicalMaterial.transmission / thickness / attenuationColor / attenuationDistance`, `onBeforeCompile fast SSS term (WebGL example webgl_materials_subsurface_scattering)`

- Physically-based: MeshPhysicalMaterial transmission + thickness + attenuationColor (costs an extra transmission render pass).
- Cheap: add the fast SSS term in RE_Direct via onBeforeCompile with a thickness map.
- Backlit capture: thin parts brighter and warmer.

```ts
// Cheap path: fast SSS added to direct diffuse (WebGLRenderer, MeshStandardMaterial)
mat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { uThick: { value: thicknessTex }, uSSS: { value: new THREE.Color('#ff7a4a') }, uPow: { value: 3.0 }, uDist: { value: 0.3 } });
  s.fragmentShader = 'uniform sampler2D uThick; uniform vec3 uSSS; uniform float uPow, uDist;\n' + s.fragmentShader.replace(
    '#include <lights_fragment_begin>', `#include <lights_fragment_begin>
    #if NUM_DIR_LIGHTS > 0
      vec3 Ld = directionalLights[0].direction;
      vec3 H = normalize(Ld + normal * uDist);
      float t = pow(clamp(dot(geometryViewDir, -H), 0.0, 1.0), uPow);
      float thin = 1.0 - texture2D(uThick, vUv).r;
      reflectedLight.directDiffuse += t * thin * uSSS * directionalLights[0].color;
    #endif`);
};
// Physical path: new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 0.4, attenuationColor: '#ff7a4a', attenuationDistance: 0.3 })
```

> **WebGL / Mobile trap:** MeshPhysicalMaterial transmission > 0 triggers an extra render of the opaque scene into a transmission target each frame — heavy on mobile. vUv only exists when the material has a map (USE_UV); otherwise declare your own varying. geometryViewDir is the r155+ name (formerly geometry.viewDir).

### Agent Brief
> Add a fast translucency term for leaves, ears, candy and wax: backlight transmission with a baked thickness map, warm scatter colour, strongest when the light is behind the object.

---

<a id="colour-script-halation"></a>
## 37. Colour Script, Halation & Chromatic Offset

- **ID:** `colour-script-halation` · **Aliases:** Beat palettes · film bloom · fringing
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=colour-script-halation
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/colour-script-halation.png`
- **Core idea:** Plan a palette per story beat across the game, then add film-style halation (a red-orange glow around bright lights) and a whisper of colour fringing at the edges. Every level gets its own mood.
- **Symptoms fixed:** `same look`, `boring palette`, `sterile`, `digital`, `no mood`, `monotonous`, `grading`
- **Reads as:** Each beat a distinct mood; lights glow like film
- **Fails as:** Every level the same palette; clinical digital lights
- **Verification check:** Level thumbnails side by side show distinct dominant hues; halation around emissives is warmer than the source.
- **12-frame inspection cue:** Level thumbnails side by side (12 frames: 4 from the flat build, 8 from the scripted build): frames 1-4 share one neutral grade; frames 5-12 show distinct dominant hues per beat and warm halos around emissives. Pass: dominant hues differ ≥ 40° between beats; halation ring hue is warmer than the source emitter.

![Colour Script, Halation & Chromatic Offset — 12-frame before/after sheet](../assets/sheets/colour-script-halation.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Bloom tint (halation)` | #ff6a3c-ish warm | Film halation is red-orange |
| `Chromatic aberration` | 0.05-0.1 (beats only) | Subtle lens character |
| `Beat blend time` | 1-3 s | Mood shifts without jarring |
| `Dominant hue per beat` | ≥ 40° apart | Distinct colour script |

### Unity (URP 6)

**Packages / APIs:** `URP Volume system (local Volumes with Blend Distance, priority)`, `Bloom (Tint), White Balance, Color Adjustments, Chromatic Aberration`

- One Volume profile per story beat (colour adjustments, white balance, bloom tint #ff6a3c, CA 0.05-0.1).
- Local Volumes with box colliders + Blend Distance blend beats spatially; or script Volume.weight over time.
- Halation: bloom with a warm tint and higher scatter on emissives only (threshold ≥ 1).

```csharp
using System.Collections;
using UnityEngine;
using UnityEngine.Rendering;
public class ColourBeat : MonoBehaviour {
  public Volume from, to;                    // global volumes, each with its own beat profile
  public IEnumerator Blend(float seconds) {
    to.weight = 0f; to.priority = from.priority + 1;
    for (float t = 0; t < seconds; t += Time.unscaledDeltaTime) {
      float k = Mathf.SmoothStep(0f, 1f, t / seconds);
      to.weight = k; from.weight = 1f - k;
      yield return null;
    }
    to.weight = 1f; from.weight = 0f;
  }
}
```

> **URP / Mobile trap:** Each enabled post effect costs a full-screen pass on mobile; Bloom (with High Quality Filtering off), Color Adjustments and White Balance are folded into the uber/LUT pass cheaply, but Chromatic Aberration and Lens Distortion add per-pixel taps—keep CA for beats, not always-on. Volumes with weight 0 are skipped.

### Three.js (r170+ / WebGL2)

**APIs:** `UnrealBloomPass (strength, radius, threshold)`, `LUTPass / LUT3dlLoader (three/addons)`, `custom ShaderPass (chroma offset)`

- Per beat store a uniform set (exposure, tint, bloom strength, CA amount) and a LUT.
- Interpolate uniforms over time between beats; crossfade LUT intensity.
- Bloom on a tinted emissive layer for halation; chroma offset in the final pass.

```ts
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { LUTPass } from 'three/addons/postprocessing/LUTPass.js';
type Beat = { bloom: number; threshold: number; ca: number; lut: THREE.Data3DTexture };
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.5, 1.0);
const lutPass = new LUTPass({ lut: beats[0].lut, intensity: 1 });
composer.addPass(bloom); composer.addPass(lutPass);
export function blendBeats(a: Beat, b: Beat, k: number) {
  bloom.strength = THREE.MathUtils.lerp(a.bloom, b.bloom, k);
  bloom.threshold = THREE.MathUtils.lerp(a.threshold, b.threshold, k);
  caPass.uniforms.uAmount.value = THREE.MathUtils.lerp(a.ca, b.ca, k);
  lutPass.lut = k < 0.5 ? a.lut : b.lut;
  lutPass.intensity = Math.abs(k - 0.5) * 2;           // dip-through-neutral crossfade
}
```

> **WebGL / Mobile trap:** UnrealBloomPass creates mip chains at full drawing-buffer size; on a 3× DPR phone that's huge—render the composer at a capped pixel ratio (≤ 2) and call bloom.setSize on resize. Bloom threshold is in linear HDR; with a HalfFloat composer emissive > 1 blooms, with UnsignedByte targets nothing exceeds 1.

### Agent Brief
> Write a colour script (one key palette per beat), blend Volume profiles between beats, halation as red-orange-tinted bloom around emissives, ≤ 1 px chromatic offset at frame edges only.
