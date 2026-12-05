# Rendering Tricks (6 Techniques)

> Engine-level geometry, filtering, culling and fixed-step wins.

## Index

| # | ID | Technique | 12-Frame Sheet | Reads as | Fails as |
| --- | --- | --- | --- | --- | --- |
| 60 | `trim-sheets` | [Trim Sheets & Shared-Material Architecture](#trim-sheets) | [Sheet](../assets/sheets/trim-sheets.png) | Rich, varied buildings from one texture and one material | Dozens of unique textures, memory blow-up, uneven texel density |
| 61 | `hi-z-occlusion` | [Hi-Z Depth-Pyramid Occlusion Culling](#hi-z-occlusion) | [Sheet](../assets/sheets/hi-z-occlusion.png) | Dense cities that only pay for what you can see | The GPU drawing thousands of hidden objects behind buildings |
| 62 | `msdf-typography` | [MSDF / SDF Typography](#msdf-typography) | [Sheet](../assets/sheets/msdf-typography.png) | Crisp text at every size, cheap outlines and glows | Blurry or jagged text when scaled; many font sizes baked |
| 63 | `mip-aniso` | [Mipmapping & Anisotropic Filtering](#mip-aniso) | [Sheet](../assets/sheets/mip-aniso.png) | Stable, crisp ground textures all the way to the horizon | Shimmering moiré in motion, or blurry floors |
| 64 | `meshlets-cluster-lod` | [Meshlets & Cluster LOD](#meshlets-cluster-lod) | [Sheet](../assets/sheets/meshlets-cluster-lod.png) | Seamless detail that follows the camera | Visible LOD pops; full detail paid for far away |
| 65 | `spatial-hash-fixed-timestep` | [Spatial Hashing & Fixed-Timestep Interpolation](#spatial-hash-fixed-timestep) | [Sheet](../assets/sheets/spatial-hash-fixed-timestep.png) | Many interacting objects; smooth motion at any display rate | O(N²) slowdowns; stuttery physics at mismatched rates |

---

<a id="trim-sheets"></a>
## 60. Trim Sheets & Shared-Material Architecture

- **ID:** `trim-sheets` · **Aliases:** Atlas strips · one-material town
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=trim-sheets
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/trim-sheets.png`
- **Core idea:** Paint one texture of horizontal strips (planks, stone, roof, windows, trim) and map every building's faces onto them. A whole town uses one material: tiny memory, batched draws, a consistent look.
- **Symptoms fixed:** `too many materials`, `draw calls`, `memory`, `texture memory`, `inconsistent`, `batching`
- **Reads as:** Rich, varied buildings from one texture and one material
- **Fails as:** Dozens of unique textures, memory blow-up, uneven texel density
- **Verification check:** Frame debugger: the town is 1 material, batched; building texture memory ≤ 8 MB.
- **12-frame inspection cue:** Frame debugger/Spector capture of the town over 12 frames: frames 1-4 show dozens of materials and draw calls per building; frames 5-12 show the town rendered with 1 material and a handful of batched draws. Pass: frame debugger shows 1 building material, batched; building texture memory ≤ 8 MB.

![Trim Sheets & Shared-Material Architecture — 12-frame before/after sheet](../assets/sheets/trim-sheets.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Trim sheet size` | 2048² (mobile: 1024-2048 ASTC) | Covers a town |
| `Texel density` | 256-512 px/m | Crisp at gameplay distance |
| `Materials per district` | 1 | Batching |
| `Building texture memory` | ≤ 8 MB | Mobile budget |

### Unity (URP 6)

**Packages / APIs:** `One 2048² trim sheet texture + one URP Lit material`, `ProBuilder / DCC UV snapping`, `Mesh.CombineMeshes or Static Batching / GPU Resident Drawer`

- Author one trim sheet (horizontal strips: wood, stone, roof, trims) and one material for all buildings.
- Model with UVs snapped to trim rows; vertex colour for tint/variation instead of new materials.
- Mark static and let static batching / GPU Resident Drawer merge, or combine per district in an editor tool.

```csharp
using System.Linq;
using UnityEngine;
using UnityEngine.Rendering;
public static class DistrictCombiner {
  public static GameObject Combine(Transform district, Material trimMat) {
    var filters = district.GetComponentsInChildren<MeshFilter>();
    var ci = filters.Select(f => new CombineInstance { mesh = f.sharedMesh, transform = district.worldToLocalMatrix * f.transform.localToWorldMatrix }).ToArray();
    var mesh = new Mesh { indexFormat = IndexFormat.UInt32, name = district.name + "_combined" };
    mesh.CombineMeshes(ci, mergeSubMeshes: true, useMatrices: true);
    var go = new GameObject(mesh.name);
    go.transform.SetParent(district, false);
    go.AddComponent<MeshFilter>().sharedMesh = mesh;
    go.AddComponent<MeshRenderer>().sharedMaterial = trimMat;     // 1 material → 1 draw (per light/shadow pass)
    foreach (var f in filters) f.gameObject.SetActive(false);
    return go;
  } }
```

> **URP / Mobile trap:** One huge combined mesh can't be frustum-culled in parts; combine per district/chunk (~30-60 m), not the whole town. mergeSubMeshes: true is only valid because everything shares the trim material—mixing materials collapses them into the first one silently.

### Three.js (r170+ / WebGL2)

**APIs:** `BufferGeometryUtils.mergeGeometries`, `MeshStandardMaterial({ vertexColors: true })`, `BatchedMesh (per-instance culling alternative)`

- One MeshStandardMaterial with the trim sheet map; vertexColors for tint.
- Bake world transforms into each geometry and mergeGeometries per district.
- Or use BatchedMesh when pieces must move/cull individually.

```ts
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const trimMat = new THREE.MeshStandardMaterial({ map: trimSheet, vertexColors: true, roughness: 0.85 });
export function mergeDistrict(meshes: THREE.Mesh[]) {
  const geos = meshes.map((m) => {
    m.updateWorldMatrix(true, false);
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (!g.attributes.color) {                                      // default white tint
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    }
    return g;
  });
  const merged = mergeGeometries(geos, false)!;                     // null if attribute sets differ
  merged.computeBoundingSphere();
  return new THREE.Mesh(merged, trimMat);
}
```

> **WebGL / Mobile trap:** mergeGeometries returns null when the inputs don't share the exact same attribute set (e.g. one has uv1 or tangents, or one is indexed and another isn't); normalise attributes first (toNonIndexed / delete extras). Clone before applyMatrix4 or you mutate shared geometry used elsewhere.

### Agent Brief
> Build all town architecture from one trim sheet (8–10 strips) and one material, UVs snapped to strips; variety from vertex-colour tints and a modular kit, not new textures.

---

<a id="hi-z-occlusion"></a>
## 61. Hi-Z Depth-Pyramid Occlusion Culling

- **ID:** `hi-z-occlusion` · **Aliases:** GPU occlusion · HZB
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=hi-z-occlusion
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/hi-z-occlusion.png`
- **Core idea:** Build a mip chain of the depth buffer that keeps the farthest depth per block, then test each object's bounds against the right mip in one lookup. Things hidden behind walls are never drawn.
- **Symptoms fixed:** `slow city`, `too many draws`, `hidden objects drawn`, `gpu bound`, `overdraw`, `occlusion`
- **Reads as:** Dense cities that only pay for what you can see
- **Fails as:** The GPU drawing thousands of hidden objects behind buildings
- **Verification check:** Draw count drops behind large occluders in a capture; no visible object popping.
- **12-frame inspection cue:** Walk behind a large building, 12 frames with draw-count overlay: frames 1-4 show draw count unchanged behind the occluder; frames 5-12 show draws dropping when hidden and objects appearing without visible popping when revealed. Pass: draw count drops ≥ 30 % behind large occluders; no object visibly pops in after a reveal frame.

![Hi-Z Depth-Pyramid Occlusion Culling — 12-frame before/after sheet](../assets/sheets/hi-z-occlusion.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Occluder size` | large opaque meshes only | Small occluders cost more than they save |
| `Hide hysteresis` | 2-4 frames | No flicker |
| `Instances for HZB benefit` | ≥ several thousand | Below that CPU culling is enough |

### Unity (URP 6)

**Packages / APIs:** `URP 17 GPU Resident Drawer (UniversalRenderPipelineAsset.gpuResidentDrawerMode)`, `GPU occlusion culling (gpuResidentDrawerEnableOcclusionCullingInCameras)`, `Forward+ rendering path`

- Project Settings → Graphics: BatchRendererGroup Variants = Keep All; URP Asset: SRP Batcher on, Rendering Path Forward+.
- URP Asset: GPU Resident Drawer = Instanced Drawing; enable GPU Occlusion Culling.
- Verify in Rendering Debugger (GPU Resident Drawer → occlusion stats) that draw count drops behind occluders.

```csharp
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
public static class GpuCullingSetup {
  [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
  static void Enable() {
    if (GraphicsSettings.currentRenderPipeline is not UniversalRenderPipelineAsset urp) return;
    if (!SystemInfo.supportsComputeShaders) return;                         // GLES / low-end fallback
    urp.gpuResidentDrawerMode = GPUResidentDrawerMode.InstancedDrawing;      // BatchRendererGroup under the hood
    urp.gpuResidentDrawerEnableOcclusionCullingInCameras = true;             // Hi-Z from current + previous depth
    Debug.Log($"GRD: {urp.gpuResidentDrawerMode}, occlusion: {urp.gpuResidentDrawerEnableOcclusionCullingInCameras}");
  }
}
```

> **URP / Mobile trap:** GPU Resident Drawer only takes renderers that are SRP-Batcher compatible, have no MaterialPropertyBlock and aren't skinned; it requires Forward+ and compute shaders (not GLES3), and stripping 'BatchRendererGroup Variants' silently falls back to normal draws on device. Its occlusion is conservative: tiny scenes with few occluders can get slower from the depth-pyramid cost.

### Three.js (r170+ / WebGL2)

**APIs:** `WebGPURenderer (three/webgpu)`, `Object3D.occlusionTest = true`, `renderer.isOccluded(object)`, `TSL compute (Hi-Z pyramid, advanced)`

- WebGPURenderer: set mesh.occlusionTest = true on big, expensive objects; query renderer.isOccluded(mesh) next frame (hardware occlusion queries).
- Hide/skip LOD-heavy children when occluded for N frames; show on the first visible frame.
- For thousands of instances: build a depth max-pyramid with TSL compute and cull instance AABBs into an indirect draw buffer.

```ts
import { WebGPURenderer } from 'three/webgpu';
const renderer = new WebGPURenderer({ antialias: true });
await renderer.init();
for (const b of buildings) b.occlusionTest = true;          // issues an occlusion query per draw
const hiddenFrames = new Map<THREE.Object3D, number>();
renderer.setAnimationLoop(() => {
  for (const b of buildings) {
    const occ = renderer.isOccluded(b);                       // result of the previous frame's query
    const n = occ ? (hiddenFrames.get(b) ?? 0) + 1 : 0;
    hiddenFrames.set(b, n);
    b.userData.detail.visible = n < 3;                        // hide interior/props after 3 occluded frames
  }
  renderer.render(scene, camera);
});
```

> **WebGL / Mobile trap:** Occlusion query results lag a frame (or more), so an object becoming visible pops in one frame late; only cull secondary detail, keep the cheap shell (the query proxy) always drawn. WebGLRenderer has no occlusion-query API—this needs WebGPURenderer (with its WebGL2 fallback backend, queries may be unavailable).

### Agent Brief
> Enable GPU occlusion culling: a max-depth Hi-Z pyramid each frame, instance bounds tested at the mip where they span ≤ 2 texels, indirect draws; always conservative (farthest depth).

---

<a id="msdf-typography"></a>
## 62. MSDF / SDF Typography

- **ID:** `msdf-typography` · **Aliases:** Distance-field fonts · TextMeshPro
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=msdf-typography
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/msdf-typography.png`
- **Core idea:** Store glyphs as distance fields instead of pixels. One small texture renders razor-sharp text at any zoom with free outlines and shadows; multi-channel SDF keeps corners sharp.
- **Symptoms fixed:** `blurry text`, `pixelated font`, `jagged text`, `fuzzy ui`, `text scaling`, `turkish glyphs`
- **Reads as:** Crisp text at every size, cheap outlines and glows
- **Fails as:** Blurry or jagged text when scaled; many font sizes baked
- **Verification check:** At 400 % zoom, text edges antialias within ≤ 1 px; every Turkish glyph is present.
- **12-frame inspection cue:** Text at 100-400 % zoom across 12 frames: frames 1-4 (bitmap fonts) show blurry or jagged edges and missing ğ/ş/İ as boxes; frames 5-12 show crisp antialiased edges at every zoom and every Turkish glyph rendered. Pass: at 400 % zoom edges antialias within ≤ 1 px; every Turkish glyph present (0 missing in the glyph check).

![MSDF / SDF Typography — 12-frame before/after sheet](../assets/sheets/msdf-typography.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `SDF sampling size` | 64-96 pt (TMP) / sdfGlyphSize 64-128 | Edge quality |
| `Padding` | ~10 % of sampling size | Room for outline/AA |
| `Min body text` | ≥ 18-20 pt equivalent on phone | 55+ players at arm's length |
| `Turkish glyph coverage` | 100 % | No tofu boxes |

### Unity (URP 6)

**Packages / APIs:** `TextMesh Pro (in com.unity.ugui 2.0 for Unity 6)`, `TMP_FontAsset.CreateFontAsset (GlyphRenderMode.SDFAA)`, `Font Asset Creator`

- Create the font asset with SDFAA, sampling 90 pt, padding 9 (10 % of point size), 1024-2048 atlas; Dynamic with a static Latin + Turkish base.
- Pre-add Turkish glyphs (ğ Ğ ş Ş ı İ ç Ç ö Ö ü Ü) and verify none are missing.
- Outline/underlay via material presets (not per-text instances) to keep batching.

```csharp
using TMPro;
using UnityEngine;
using UnityEngine.TextCore.LowLevel;
public class FontBootstrap : MonoBehaviour {
  public Font sourceFont; public TMP_FontAsset fallbackChain;
  const string Turkish = "ğĞşŞıİçÇöÖüÜâÂ₺";
  void Awake() {
    var fa = TMP_FontAsset.CreateFontAsset(sourceFont, 90, 9, GlyphRenderMode.SDFAA, 1024, 1024, AtlasPopulationMode.Dynamic);
    if (!fa.TryAddCharacters(Turkish, out string missing) || !string.IsNullOrEmpty(missing))
      Debug.LogError("Font is missing glyphs: " + missing);
    fa.fallbackFontAssetTable.Add(fallbackChain);
    TMP_Settings.defaultFontAsset = fa;
  }
}
```

> **URP / Mobile trap:** In Unity 6 TextMesh Pro lives in com.unity.ugui 2.0 (namespace TMPro unchanged); old projects still referencing com.unity.textmeshpro fail to resolve. Dynamic atlases add glyphs at runtime and re-upload the texture (hitch); pre-populate Turkish glyphs and clear dynamic data before builds. 'ı' and 'İ' case mapping needs CultureInfo('tr-TR') for ToUpper.

### Three.js (r170+ / WebGL2)

**APIs:** `troika-three-text: Text, preloadFont({ font, characters }, cb)`, `Text.sdfGlyphSize, outlineWidth, outlineColor`, `msdf-bmfont + median(r,g,b) shader (alternative)`

- Use troika-three-text: parses TTF/WOFF at runtime and generates SDF glyphs in a worker.
- preloadFont with every Turkish glyph during loading to avoid first-show hitches.
- Raise sdfGlyphSize (64-128) for large display text; outline via outlineWidth.

```ts
import { Text, preloadFont } from 'troika-three-text';
const FONT = '/fonts/Nunito-Bold.woff';
const CHARS = 'abcçdefgğhıijklmnoöprsştuüvyzABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ0123456789₺.,!?%+-:';
preloadFont({ font: FONT, characters: CHARS }, () => {
  const label = new Text();
  label.text = 'Günlük ödül: 250 altın';
  label.font = FONT; label.fontSize = 0.22; label.anchorX = 'center'; label.anchorY = 'middle';
  label.color = '#fff6e5'; label.outlineWidth = '6%'; label.outlineColor = '#3a1f2b';
  label.sdfGlyphSize = 96;                    // sharper edges for large text
  label.sync();
  scene.add(label);
});
```

> **WebGL / Mobile trap:** troika renders standard single-channel SDF (not MSDF), so very sharp corners round off at small sdfGlyphSize; bump sdfGlyphSize or use an msdf-bmfont atlas for display fonts. Text objects must be dispose()d when removed or their geometry/material leak; and fonts loaded cross-origin need CORS headers.

### Agent Brief
> All UI and world text as (M)SDF: one atlas per font with Latin Extended (ğ ş ı İ ç ö ü), outlines and shadows via the material, never scaled bitmap fonts.

---

<a id="mip-aniso"></a>
## 63. Mipmapping & Anisotropic Filtering

- **ID:** `mip-aniso` · **Aliases:** Texture LOD · AF 16×
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=mip-aniso
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/mip-aniso.png`
- **Core idea:** Distant textures need pre-shrunk mips or they shimmer into moiré; plain trilinear blurs grazing floors; anisotropic filtering keeps roads and floors crisp toward the horizon.
- **Symptoms fixed:** `shimmer`, `moire`, `flicker`, `crawling texture`, `blurry floor`, `aliasing`, `texture`
- **Reads as:** Stable, crisp ground textures all the way to the horizon
- **Fails as:** Shimmering moiré in motion, or blurry floors
- **Verification check:** Panning capture: no moiré flicker on the ground beyond 20 m.
- **12-frame inspection cue:** Slow pan over a cobblestone road to 40 m, 12 frames: frames 1-4 (no mips/aniso) show moiré shimmer and blur at grazing angles beyond 20 m; frames 5-12 show stable, sharp texture into the distance. Pass: no moiré flicker on the ground beyond 20 m (frame-to-frame high-frequency luminance change < 3 %).

![Mipmapping & Anisotropic Filtering — 12-frame before/after sheet](../assets/sheets/mip-aniso.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Aniso level (ground)` | 4-8 | Sharp at grazing angles |
| `Aniso level (props)` | 1-2 | No cost where unneeded |
| `Mip filter` | Kaiser / box | Sharper distant detail |
| `Max texture size (mobile)` | 1024-2048 | Memory |

### Unity (URP 6)

**Packages / APIs:** `TextureImporter (mipmapEnabled, anisoLevel, streamingMipmaps)`, `QualitySettings.anisotropicFiltering (Per Texture)`, `AssetPostprocessor`

- Mipmaps on for every 3D texture; off for UI sprites.
- Ground/roads/oblique surfaces: Aniso Level 4-8, Quality → Anisotropic Textures = Per Texture.
- Enable Mipmap Streaming for large worlds to cap memory.

```csharp
using UnityEditor;
public class GroundTextureRules : AssetPostprocessor {
  void OnPreprocessTexture() {
    var ti = (TextureImporter)assetImporter;
    if (ti.textureType == TextureImporterType.Sprite) { ti.mipmapEnabled = false; return; }
    ti.mipmapEnabled = true;
    ti.mipmapFilter = TextureImporterMipFilter.KaiserFilter;   // keeps detail in lower mips
    ti.streamingMipmaps = true;
    if (assetPath.Contains("/Ground/") || assetPath.Contains("/Roads/")) {
      ti.anisoLevel = 8;
      ti.filterMode = UnityEngine.FilterMode.Trilinear;
    } else ti.anisoLevel = 1;
  }
}
```

> **URP / Mobile trap:** anisoLevel is ignored when Quality Settings → Anisotropic Textures is Disabled (common on low mobile tiers) and forced to 9-16 when it's Forced On; set Per Texture. Mipmap streaming does nothing until enabled in Quality Settings (Texture Streaming) with a memory budget.

### Three.js (r170+ / WebGL2)

**APIs:** `Texture.anisotropy`, `WebGLRenderer.capabilities.getMaxAnisotropy()`, `Texture.minFilter = LinearMipmapLinearFilter`, `Texture.generateMipmaps`

- generateMipmaps = true (power-of-two not required on WebGL2) and minFilter = LinearMipmapLinearFilter.
- anisotropy = min(8, renderer.capabilities.getMaxAnisotropy()) for ground/roads.
- For KTX2/Basis textures ship pre-built mip chains.

```ts
const maxAniso = renderer.capabilities.getMaxAnisotropy();   // 0 if EXT_texture_filter_anisotropic is missing
export function groundTexture(tex: THREE.Texture) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, Math.min(8, maxAniso));
  tex.needsUpdate = true;
  return tex;
}
```

> **WebGL / Mobile trap:** getMaxAnisotropy() returns 0 when the extension is unavailable (per WebGLCapabilities.js), so clamp to ≥ 1. Compressed KTX2 textures can't generate mipmaps at runtime: if the file has a single level, minification shimmers regardless of anisotropy—encode with mips (toktx --genmipmap).

### Agent Brief
> All world textures mipmapped; ground, roads and floors with 8× anisotropic filtering (4× on low tier); UI textures without mips; verify shimmer-free camera pans.

---

<a id="meshlets-cluster-lod"></a>
## 64. Meshlets & Cluster LOD

- **ID:** `meshlets-cluster-lod` · **Aliases:** Nanite-style patches
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=meshlets-cluster-lod
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/meshlets-cluster-lod.png`
- **Core idea:** Split meshes into small clusters (~128 triangles) and pick detail per cluster from its screen size. Detail lives only where the camera is, with no whole-mesh pops.
- **Symptoms fixed:** `lod pop`, `popping`, `too many triangles`, `gpu bound`, `mesh detail`, `nanite`
- **Reads as:** Seamless detail that follows the camera
- **Fails as:** Visible LOD pops; full detail paid for far away
- **Verification check:** Triangle count scales with screen coverage; no pop flashes in a fly-through.
- **12-frame inspection cue:** Fly-through over hilly terrain, 12 frames with triangle-count overlay: frames 1-4 (distance LODs) show pop flashes at band boundaries and cracks between patches; frames 5-12 show smooth detail falloff with no cracks. Pass: triangle count scales with screen coverage (≤ 1 px projected error per patch); 0 pop flashes or cracks in the fly-through.

![Meshlets & Cluster LOD — 12-frame before/after sheet](../assets/sheets/meshlets-cluster-lod.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Cluster size` | 64 verts / 124 tris (meshoptimizer defaults) | GPU-friendly meshlets |
| `Patch size (mobile)` | 32-64 m | Culling granularity vs draw count |
| `Screen error threshold` | ≤ 1 px | No visible pops |
| `LOD ratio steps` | 1, 0.5, 0.25, 0.12 | Each level halves triangles |

### Unity (URP 6)

**Packages / APIs:** `meshoptimizer (offline, C API: meshopt_buildMeshlets, meshopt_simplify)`, `LODGroup / HLOD`, `GPU Resident Drawer (instanced draws)`

- Unity has no Nanite: pre-split big meshes/terrain into patches (~32-64 m) offline and simplify each patch into 3-4 LODs with meshoptimizer (lock borders).
- Select LOD per patch by projected screen error (≤ 1 px) instead of distance bands.
- Let the GPU Resident Drawer instance patches; for desktop/console experiments, meshlet culling in a compute shader.

```csharp
using UnityEngine;
public class PatchLod : MonoBehaviour {
  public Mesh[] lods;                 // offline: meshopt_simplify with meshopt_SimplifyLockBorder per patch
  public float[] geometricError;      // world-space error of each LOD (from meshopt_simplify's result_error × scale)
  public float maxPixelError = 1f;
  MeshFilter mf; Camera cam;
  void Awake() { mf = GetComponent<MeshFilter>(); cam = Camera.main; }
  void LateUpdate() {
    float dist = Mathf.Max(0.01f, Vector3.Distance(cam.transform.position, transform.position));
    float pxPerUnit = Screen.height / (2f * dist * Mathf.Tan(cam.fieldOfView * 0.5f * Mathf.Deg2Rad));
    int pick = 0;
    for (int i = lods.Length - 1; i >= 0; i--) if (geometricError[i] * pxPerUnit <= maxPixelError) { pick = i; break; }
    if (mf.sharedMesh != lods[pick]) mf.sharedMesh = lods[pick];
  }
}
```

> **URP / Mobile trap:** Simplifying patches independently opens cracks at borders unless each LOD is built with meshopt_SimplifyLockBorder (or skirts); neighbouring patches at different LODs still T-junction, so add skirts on mobile. Swapping sharedMesh per frame is cheap, but disables static batching for those renderers.

### Three.js (r170+ / WebGL2)

**APIs:** `meshoptimizer npm: MeshoptSimplifier.simplify, MeshoptClusterizer.buildMeshlets`, `BatchedMesh (per-cluster/patch draws)`, `WebGPU for GPU culling`

- Offline/at load: MeshoptClusterizer.buildMeshlets(indices, positions, 3, 64, 124) to cluster; MeshoptSimplifier.simplify per patch with LockBorder for LODs.
- Put all LOD geometries into one BatchedMesh; per frame setGeometryIdAt per instance from projected error.
- BatchedMesh frustum-culls per instance (perObjectFrustumCulled).

```ts
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;
export function buildLods(geo: THREE.BufferGeometry, ratios = [1, 0.5, 0.25, 0.12]) {
  const pos = geo.attributes.position.array as Float32Array;
  const idx = new Uint32Array(geo.index!.array);
  return ratios.map((r) => {
    const target = Math.max(3, Math.floor((idx.length * r) / 3) * 3);
    const [out, err] = MeshoptSimplifier.simplify(idx, pos, 3, target, 0.02, ['LockBorder']);
    const g = geo.clone(); g.setIndex(new THREE.BufferAttribute(out, 1));
    return { geometry: g, error: err * MeshoptSimplifier.getScale(pos, 3) };   // relative → world error
  });
}
export function pickLod(lods: { error: number }[], dist: number, pxPerUnitAt1m: number, maxPx = 1) {
  for (let i = lods.length - 1; i >= 0; i--) if ((lods[i].error * pxPerUnitAt1m) / dist <= maxPx) return i;
  return 0;
}
```

> **WebGL / Mobile trap:** MeshoptSimplifier.simplify returns a relative error; multiply by getScale(positions) for world units before comparing to pixels. All BatchedMesh geometries share one vertex/index budget fixed at construction—reserve enough maxVertexCount/maxIndexCount for every LOD up front, or addGeometry throws.

### Agent Brief
> Split large meshes and terrain into ~128-triangle clusters with a simplification hierarchy, choose LOD per cluster by projected error (≤ 1 px), lock cluster borders so neighbours stitch without cracks.

---

<a id="spatial-hash-fixed-timestep"></a>
## 65. Spatial Hashing & Fixed-Timestep Interpolation

- **ID:** `spatial-hash-fixed-timestep` · **Aliases:** O(1) grid · accumulator · render lerp
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=spatial-hash-fixed-timestep
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/spatial-hash-fixed-timestep.png`
- **Core idea:** Bucket objects into grid cells so each only checks its neighbours, and run physics at a fixed rate while rendering between the last two states. Thousands of objects, smooth at any frame rate.
- **Symptoms fixed:** `stutter`, `jitter`, `slow collision`, `physics stutter`, `frame rate dependent`, `120hz`
- **Reads as:** Many interacting objects; smooth motion at any display rate
- **Fails as:** O(N²) slowdowns; stuttery physics at mismatched rates
- **Verification check:** Pair checks scale ~linearly with N; no position stutter on 120 Hz displays.
- **12-frame inspection cue:** 120 Hz capture of a rolling ball plus a 2,000-object pile, 12 frames: frames 1-4 (raw physics at 50 Hz, O(N²)) show the ball holding positions for uneven frame counts and frame time spikes; frames 5-12 show even per-frame motion and stable frame time. Pass: pair checks scale ~linearly with N (log-log slope ≤ 1.2); no position stutter on 120 Hz displays (per-frame displacement variance < 10 %).

![Spatial Hashing & Fixed-Timestep Interpolation — 12-frame before/after sheet](../assets/sheets/spatial-hash-fixed-timestep.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Fixed rate` | 50-60 Hz | Stable physics, mobile budget |
| `Max frame dt` | 0.1-0.25 s | Prevents spiral of death |
| `Grid cell size` | ≈ largest collider diameter | 9/27-cell neighbourhood suffices |
| `Pair checks` | ~linear in N | Never O(N²) |

### Unity (URP 6)

**Packages / APIs:** `Rigidbody.interpolation = RigidbodyInterpolation.Interpolate`, `Time.fixedDeltaTime`, `com.unity.collections NativeParallelMultiHashMap (custom broad phase)`

- Time.fixedDeltaTime = 0.02 (50 Hz); visible Rigidbodies use Interpolate; move them only via MovePosition/forces, never transform.
- Custom simulations: accumulator in Update, step at fixed dt, render lerp(prev, cur, acc/dt).
- Broad phase via spatial hash (cell = largest collider diameter) in a Burst job: NativeParallelMultiHashMap<int, int>.ParallelWriter.

```csharp
using UnityEngine;
public class FixedSim : MonoBehaviour {
  const float Dt = 1f / 50f; float acc;
  Vector3[] prev, cur; public Transform[] views;
  void Start() { Time.fixedDeltaTime = Dt; prev = new Vector3[views.Length]; cur = new Vector3[views.Length];
    for (int i = 0; i < views.Length; i++) prev[i] = cur[i] = views[i].position; }
  void Update() {
    acc += Mathf.Min(Time.deltaTime, 0.25f);                   // avoid spiral of death after hitches
    while (acc >= Dt) { System.Array.Copy(cur, prev, cur.Length); Step(cur, Dt); acc -= Dt; }
    float alpha = acc / Dt;
    for (int i = 0; i < views.Length; i++) views[i].position = Vector3.LerpUnclamped(prev[i], cur[i], alpha);
  }
  void Step(Vector3[] p, float dt) { /* integrate + spatial-hash collisions here */ }
}
// For PhysX bodies instead: rb.interpolation = RigidbodyInterpolation.Interpolate; move with rb.MovePosition / rb.linearVelocity.
```

> **URP / Mobile trap:** Writing transform.position on an interpolated Rigidbody teleports it and breaks interpolation for that step (visible stutter); use MovePosition/linearVelocity. Interpolation renders one fixed step behind; for the player camera follow the interpolated transform (in LateUpdate), not rb.position.

### Three.js (r170+ / WebGL2)

**APIs:** `Timer (r183+: Clock deprecated)`, `fixed-step accumulator`, `Map<number, number[]> or counting-sort uniform grid`

- Accumulator: while (acc ≥ dt) { copy cur→prev; step(); acc −= dt }, clamp frame dt ≤ 0.25 s.
- Render positions = lerp(prev, cur, acc/dt).
- Broad phase: uniform grid keyed by cell coords; only test the 9 (2D) or 27 (3D) neighbouring cells.

```ts
import { Timer } from 'three';
const DT = 1 / 50, timer = new Timer(); timer.connect(document);
let acc = 0;
const prev = new Float32Array(N * 3), cur = new Float32Array(N * 3);
renderer.setAnimationLoop((t) => {
  timer.update(t);
  acc += Math.min(timer.getDelta(), 0.25);
  while (acc >= DT) { prev.set(cur); step(cur, DT); acc -= DT; }
  const a = acc / DT;
  for (let i = 0; i < N; i++) {
    const o = i * 3;
    dummy.position.set(prev[o] + (cur[o] - prev[o]) * a, prev[o+1] + (cur[o+1] - prev[o+1]) * a, prev[o+2] + (cur[o+2] - prev[o+2]) * a);
    dummy.updateMatrix(); balls.setMatrixAt(i, dummy.matrix);
  }
  balls.instanceMatrix.needsUpdate = true;
  renderer.render(scene, camera); });
```

> **WebGL / Mobile trap:** requestAnimationFrame runs at 120 Hz on ProMotion/high-refresh phones; without interpolation a 50 Hz sim shows uneven 2-3 frame holds (judder). Background tabs pause rAF: timer.connect(document) uses the Page Visibility API so the first frame back doesn't deliver a giant dt.

### Agent Brief
> Run gameplay physics at a fixed 50 Hz with render interpolation (alpha = acc/dt); broad phase via a uniform spatial hash sized to the largest collider; never O(N²).
