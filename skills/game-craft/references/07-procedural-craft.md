# Procedural Craft (6 Techniques)

> Algorithms that grow terrain, scatter, layouts and crowds.

## Index

| # | ID | Technique | 12-Frame Sheet | Reads as | Fails as |
| --- | --- | --- | --- | --- | --- |
| 54 | `noise-fields` | [Perlin, Simplex & Worley Noise](#noise-fields) | [Sheet](../assets/sheets/noise-fields.png) | The right organic pattern for terrain, clouds, stone or water | Blocky grid-aligned value noise everywhere |
| 55 | `domain-warping` | [Domain Warping f(p + f(p))](#domain-warping) | [Sheet](../assets/sheets/domain-warping.png) | Swirling, flowing, painterly organic patterns | Generic cotton-wool fBm clouds |
| 56 | `poisson-disc` | [Poisson-Disc Sampling](#poisson-disc) | [Sheet](../assets/sheets/poisson-disc.png) | Natural forests and props, evenly spaced but organic | Orchard grids, or random clumps and overlaps |
| 57 | `wfc` | [Wave Function Collapse](#wfc) | [Sheet](../assets/sheets/wfc.png) | Coherent, hand-made-looking layouts that obey your rules | Random tile soup, or the same hand-built map every run |
| 58 | `sdf-plane-cut-rocks` | [SDF Sculpting & Plane-Cut Rocks](#sdf-plane-cut-rocks) | [Sheet](../assets/sheets/sdf-plane-cut-rocks.png) | Chiselled stone with crisp lit facets | Lumpy potato rocks with mushy lighting |
| 59 | `boids` | [Boids Flocking](#boids) | [Sheet](../assets/sheets/boids.png) | Fluid schools and flocks that react as one | Random gnats, or a rigid formation |

---

<a id="noise-fields"></a>
## 54. Perlin, Simplex & Worley Noise

- **ID:** `noise-fields` · **Aliases:** Gradient noise · cellular noise
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=noise-fields
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/noise-fields.png`
- **Core idea:** Pick the right noise: value noise is blocky, Perlin makes smooth hills, simplex drops the grid bias, Worley makes cells, cracks and caustics. Name the one you want and get it.
- **Symptoms fixed:** `blocky noise`, `grid artifacts`, `repetitive`, `fake terrain`, `tiling`, `voronoi`
- **Reads as:** The right organic pattern for terrain, clouds, stone or water
- **Fails as:** Blocky grid-aligned value noise everywhere
- **Verification check:** No visible axis-aligned grid in a 4× zoom capture.
- **12-frame inspection cue:** 4× zoomed noise capture, 12 frames panning: frames 1-4 (value noise/Perlin at lattice) show axis-aligned blocky grid patterns; frames 5-12 show isotropic organic structure. Pass: no visible axis-aligned grid in a 4× zoom; 2D FFT shows no spikes on the axes.

![Perlin, Simplex & Worley Noise — 12-frame before/after sheet](../assets/sheets/noise-fields.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Octaves` | 4-6 | Detail vs cost |
| `Lacunarity` | 1.9-2.1 (not exactly 2) | Avoid octave alignment |
| `Gain` | 0.45-0.55 | Roughness |
| `Worley mix` | 10-30 % | Cellular structure without tiles |

### Unity (URP 6)

**Packages / APIs:** `com.unity.mathematics (Unity.Mathematics.noise: snoise, cnoise, cellular)`, `Shader Graph Gradient Noise / Voronoi nodes`, `Unity.Burst`

- CPU: use Unity.Mathematics noise.snoise (simplex) and noise.cellular (Worley, returns F1/F2) inside Burst jobs; avoid Mathf.PerlinNoise for anything 3D (it's 2D only, value-repeating at integer lattice).
- fBm: sum octaves with lacunarity ~2 and gain ~0.5, rotate the domain per octave to kill axis artefacts.
- GPU: Shader Graph Gradient Noise / Voronoi or the same functions in HLSL.

```csharp
using Unity.Burst;
using Unity.Collections;
using Unity.Jobs;
using Unity.Mathematics;
[BurstCompile]
public struct FbmJob : IJobParallelFor {
  public int size; public float scale; [WriteOnly] public NativeArray<float> heights;
  public void Execute(int i) {
    float2 p = new float2(i % size, i / size) * scale;
    float sum = 0, amp = 0.5f; float2x2 rot = float2x2.Rotate(0.5f);
    for (int o = 0; o < 5; o++) { sum += amp * noise.snoise(p); p = math.mul(rot, p) * 2.03f; amp *= 0.5f; }
    float2 worley = noise.cellular(p * 0.25f);                  // x = F1, y = F2
    heights[i] = sum * 0.8f + (worley.y - worley.x) * 0.2f;     // ridged cells
  }
}
```

> **URP / Mobile trap:** Mathf.PerlinNoise returns ~0.5 at integer coordinates and repeats with period 256 on large worlds; it also has no 3D form. noise.snoise returns roughly −1..1 (not 0..1)—remap before writing to textures. Large world coordinates lose float precision: offset by a per-chunk origin.

### Three.js (r170+ / WebGL2)

**APIs:** `simplex-noise (createNoise2D/3D)`, `GLSL snoise (Ashima/webgl-noise)`, `TSL mx_noise_float / mx_worley_noise_float (three/tsl)`

- CPU: simplex-noise createNoise2D seeded with alea for reproducible terrain.
- GPU: Ashima snoise in GLSL, or TSL MaterialX noise nodes on WebGPURenderer.
- fBm with per-octave rotation to avoid grid alignment.

```ts
import { createNoise2D } from 'simplex-noise';
import alea from 'alea';
const n2 = createNoise2D(alea('seed-42'));
export function fbm(x: number, y: number, oct = 5) {
  let sum = 0, amp = 0.5;
  const c = Math.cos(0.5), s = Math.sin(0.5);
  for (let o = 0; o < oct; o++) {
    sum += amp * n2(x, y);
    [x, y] = [(c * x - s * y) * 2.03, (s * x + c * y) * 2.03];   // rotate + lacunarity
    amp *= 0.5;
  }
  return sum;
}
// TSL: import { mx_noise_float, mx_worley_noise_float, positionWorld } from 'three/tsl';
// mat.colorNode = mx_noise_float(positionWorld.mul(0.2)).mul(0.5).add(0.5);
```

> **WebGL / Mobile trap:** Math.random-seeded noise differs every load, breaking replays and baked collisions; seed with a PRNG (alea). GLSL noise in mediump on mobile produces visible banding and lattice artefacts at large coordinates; force highp or wrap coordinates.

### Agent Brief
> Use Perlin/simplex fBm (4–6 octaves) for terrain and clouds and Worley F1/F2 for stone, cracks and caustics; avoid value noise for anything organic.

---

<a id="domain-warping"></a>
## 55. Domain Warping f(p + f(p))

- **ID:** `domain-warping` · **Aliases:** Warped fBm · Quilez warp
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=domain-warping
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/domain-warping.png`
- **Core idea:** Feed noise into the coordinates of more noise. Plain cloudy fBm turns into flowing marble, smoke swirls and painterly skies.
- **Symptoms fixed:** `generic clouds`, `boring noise`, `fake sky`, `repetitive pattern`, `marble`, `lava`
- **Reads as:** Swirling, flowing, painterly organic patterns
- **Fails as:** Generic cotton-wool fBm clouds
- **Verification check:** Side by side with plain fBm: visibly directional, folded structures.
- **12-frame inspection cue:** Side-by-side warped vs plain fBm, 12 frames of k sweep: frames 1-4 (k = 0) show isotropic blobs; frames 5-12 show directional, folded, marble-like structures. Pass: visibly directional folds; the gradient-orientation histogram's peak bin is ≥ 2× its mean (plain fBm stays ≤ 1.3×).

![Domain Warping f(p + f(p)) — 12-frame before/after sheet](../assets/sheets/domain-warping.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Warp strength k` | 2-4 | Folded structures without mush |
| `Octaves per fbm` | 4-5 | Detail vs cost |
| `Bake size` | 512-1024 px | Memory vs detail |

### Unity (URP 6)

**Packages / APIs:** `Unity.Mathematics noise`, `Texture2D.SetPixelData / Apply (bake)`, `Shader Graph Gradient Noise (runtime)`

- q = fbm(p), r = fbm(p + k·q), final = fbm(p + k·r) (Inigo Quilez).
- On mobile bake to a Texture2D (R8/R16) at build time instead of computing 15+ noise calls per pixel.
- Use the baked texture for terrain tint, cloud shapes, marble.

```csharp
using Unity.Mathematics;
using UnityEngine;
public static class WarpBaker {
  static float Fbm(float2 p) { float s = 0, a = 0.5f; for (int i = 0; i < 4; i++) { s += a * noise.snoise(p); p = p * 2.02f + 17.1f; a *= 0.5f; } return s; }
  public static Texture2D Bake(int size, float scale, float k) {
    var tex = new Texture2D(size, size, TextureFormat.R8, true);
    var px = new byte[size * size];
    for (int y = 0; y < size; y++) for (int x = 0; x < size; x++) {
      float2 p = new float2(x, y) * scale;
      float2 q = new float2(Fbm(p), Fbm(p + new float2(5.2f, 1.3f)));
      float2 r = new float2(Fbm(p + k * q + new float2(1.7f, 9.2f)), Fbm(p + k * q + new float2(8.3f, 2.8f)));
      px[y * size + x] = (byte)(math.saturate(Fbm(p + k * r) * 0.5f + 0.5f) * 255f);
    }
    tex.SetPixelData(px, 0); tex.Apply(true, true);              // mips, then make non-readable
    return tex;
  } }
```

> **URP / Mobile trap:** Non-tiling by default: a baked warp texture shows seams when repeated; bake on a torus (4D noise) or sample with periodic noise (noise.psrnoise with period). Apply(true, true) frees the CPU copy—call it only after all writes.

### Three.js (r170+ / WebGL2)

**APIs:** `GLSL fragment shader`, `WebGLRenderTarget (bake once)`, `DataTexture`

- Write the IQ warp in a fragment shader.
- Render once into a WebGLRenderTarget (bake) at load, reuse its texture.
- Compare side by side with plain fBm.

```glsl
export const warpFrag = /* glsl */ `
precision highp float;
uniform float uK; varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = m * p; a *= 0.5; } return s; }
void main() {
  vec2 p = vUv * 4.0;
  vec2 q = vec2(fbm(p), fbm(p + vec2(5.2, 1.3)));
  vec2 r = vec2(fbm(p + uK * q + vec2(1.7, 9.2)), fbm(p + uK * q + vec2(8.3, 2.8)));
  float f = fbm(p + uK * r);
  gl_FragColor = vec4(vec3(f), 1.0);
}`;
```

> **WebGL / Mobile trap:** sin-based hash breaks down on mobile GPUs (precision loss above ~1e3 inputs → visible patterns); use an integer/PCG hash or keep coordinates small. Evaluating 15 fbm calls per pixel per frame is ~75 noise evaluations: bake it.

### Agent Brief
> Generate skies, lava, magic and marble from domain-warped fBm (two warp levels, k ≈ 2–4), baked to textures on mobile tiers; animate by sliding the third noise dimension.

---

<a id="poisson-disc"></a>
## 56. Poisson-Disc Sampling

- **ID:** `poisson-disc` · **Aliases:** Blue-noise scatter · Bridson
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=poisson-disc
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/poisson-disc.png`
- **Core idea:** Scatter objects so none are closer than a minimum distance. You get natural spacing with clusters and clearings, instead of grids or random clumps.
- **Symptoms fixed:** `grid`, `clumps`, `overlapping props`, `unnatural`, `repetitive scatter`, `forest`
- **Reads as:** Natural forests and props, evenly spaced but organic
- **Fails as:** Orchard grids, or random clumps and overlaps
- **Verification check:** Nearest-neighbour distance histogram has nothing below r; no visible grid.
- **12-frame inspection cue:** Top-down scatter capture, 12 frames: frames 1-4 (uniform random) show clumps and overlaps, or a visible grid (jittered grid); frames 5-12 show even, natural spacing with clearings. Pass: 0 nearest-neighbour distances below r in the histogram; mean NN distance between 1.0r and 1.5r; no visible grid alignment.

![Poisson-Disc Sampling — 12-frame before/after sheet](../assets/sheets/poisson-disc.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Min distance r` | 1.5-3× prop radius | No overlaps, natural spacing |
| `Candidates k` | 30 | Bridson's standard |
| `Max/min ratio` | 1-2 | Density variation |

### Unity (URP 6)

**Packages / APIs:** `Editor tool (EditorWindow / MenuItem)`, `System.Collections.Generic`, `Texture2D mask (density)`

- Bridson: cell = r/√2 grid, k = 30 candidates per active sample in the annulus [r, 2r].
- Scale r by a mask texture for clearings (r / density).
- Bake points into a ScriptableObject or instantiate props in an editor tool; seed it.

```csharp
using System.Collections.Generic; using UnityEngine; public static class Bridson {
  public static List<Vector2> Sample(Vector2 size, float r, int k = 30, int seed = 1) {
    var rng = new System.Random(seed); float cell = r / Mathf.Sqrt(2);
    int gw = Mathf.CeilToInt(size.x / cell), gh = Mathf.CeilToInt(size.y / cell);
    var grid = new int[gw * gh]; for (int i = 0; i < grid.Length; i++) grid[i] = -1;
    var pts = new List<Vector2>(); var active = new List<int>();
    void Add(Vector2 p) { pts.Add(p); active.Add(pts.Count - 1); grid[(int)(p.y / cell) * gw + (int)(p.x / cell)] = pts.Count - 1; }
    Add(new Vector2((float)rng.NextDouble() * size.x, (float)rng.NextDouble() * size.y));
    while (active.Count > 0) { int ai = rng.Next(active.Count); Vector2 c = pts[active[ai]]; bool found = false;
      for (int t = 0; t < k && !found; t++) { float a = (float)rng.NextDouble() * Mathf.PI * 2, d = r * (1 + (float)rng.NextDouble());
        Vector2 p = c + new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * d;
        if (p.x < 0 || p.y < 0 || p.x >= size.x || p.y >= size.y) continue;
        int gx = (int)(p.x / cell), gy = (int)(p.y / cell); bool ok = true;
        for (int y = Mathf.Max(0, gy - 2); y <= Mathf.Min(gh - 1, gy + 2) && ok; y++)
          for (int x = Mathf.Max(0, gx - 2); x <= Mathf.Min(gw - 1, gx + 2) && ok; x++) { int g = grid[y * gw + x]; if (g >= 0 && (pts[g] - p).sqrMagnitude < r * r) ok = false; }
        if (ok) { Add(p); found = true; } } if (!found) active.RemoveAt(ai); } return pts; } }
```

> **URP / Mobile trap:** Variable radius from a density mask breaks the fixed r/√2 grid guarantee; size the grid for the minimum radius and check neighbours within the max radius. Spawning thousands of prefab GameObjects from the result kills mobile CPU—feed the points to GPU instancing (Graphics.RenderMeshInstanced) or the GPU Resident Drawer.

### Three.js (r170+ / WebGL2)

**APIs:** `poisson-disk-sampling (npm): new PoissonDiskSampling({ shape, minDistance, maxDistance, tries }).fill()`, `InstancedMesh.setMatrixAt`, `Web Worker`

- Generate points (in a Worker for large areas) with the poisson-disk-sampling package.
- Write one InstancedMesh matrix per point with random rotation/scale from a seeded PRNG.
- Clear points where a mask texture says 'clearing'.

```ts
import PoissonDiskSampling from 'poisson-disk-sampling';
import alea from 'alea';
const rng = alea('forest-1');
const pds = new PoissonDiskSampling({ shape: [200, 200], minDistance: 3, maxDistance: 6, tries: 30 }, rng);
const pts = pds.fill().filter(([x, z]) => clearingMask(x, z) > 0.5);
const trees = new THREE.InstancedMesh(treeGeo, treeMat, pts.length);
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
pts.forEach(([x, z], i) => {
  q.setFromAxisAngle(Y, rng() * Math.PI * 2); s.setScalar(0.8 + rng() * 0.4);
  trees.setMatrixAt(i, m.compose(p.set(x - 100, 0, z - 100), q, s));
});
trees.instanceMatrix.needsUpdate = true; trees.computeBoundingSphere();
scene.add(trees);
```

> **WebGL / Mobile trap:** Without the rng argument PoissonDiskSampling uses Math.random and the forest changes every load (breaks baked colliders and screenshots). One InstancedMesh for the whole forest can't be frustum-culled per tree: split into spatial chunks or use BatchedMesh with per-instance culling.

### Agent Brief
> Scatter vegetation and props with Poisson-disc sampling (Bridson, min distance by asset size), density from a mask for paths and clearings, random scale ±25 % and rotation.

---

<a id="wfc"></a>
## 57. Wave Function Collapse

- **ID:** `wfc` · **Aliases:** WFC · tile adjacency propagation
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=wfc
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/wfc.png`
- **Core idea:** Start every cell as 'could be anything', collapse the most certain cell, and propagate which neighbours are still allowed. Rules you write grow coherent maps that never repeat.
- **Symptoms fixed:** `repetitive levels`, `random mess`, `incoherent map`, `same layout`, `level generation`
- **Reads as:** Coherent, hand-made-looking layouts that obey your rules
- **Fails as:** Random tile soup, or the same hand-built map every run
- **Verification check:** 100 seeded runs: 0 rule violations, contradiction restarts < 10 %.
- **12-frame inspection cue:** 100 seeded runs rendered as a 12-frame contact sheet: frames 1-4 (random tiles) show broken roads and walls mid-air; frames 5-12 show coherent layouts with every edge matching. Pass: 100 seeded runs give 0 adjacency rule violations and contradiction restarts < 10 %.

![Wave Function Collapse — 12-frame before/after sheet](../assets/sheets/wfc.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Grid size` | 16×16 to 64×64 per chunk | Solve time vs variety |
| `Tile count` | 8-30 | Variety vs contradictions |
| `Restart budget` | ≤ 10 per seed | Fail fast, log seed |
| `Contradiction rate` | < 10 % | Healthy rule set |

### Unity (URP 6)

**Packages / APIs:** `System.Collections.Generic`, `ScriptableObject (tile set + adjacency)`, `seeded System.Random`

- Tiles with per-side socket IDs; adjacency = sockets match.
- Loop: pick the min-entropy uncollapsed cell (random tie-break), collapse weighted, propagate with a stack.
- On contradiction restart (or backtrack) with seed+1; log restarts.

```csharp
using System.Collections.Generic; public class Wfc {
  readonly int w, h, T; readonly bool[][] allowed; readonly int[][,] adj;   // adj[dir][a,b] != 0 → b may sit in dir of a
  readonly System.Random rng; static readonly int[] DX = { 1, 0, -1, 0 }, DY = { 0, 1, 0, -1 };
  public Wfc(int w, int h, int tiles, int[][,] adj, int seed) { this.w = w; this.h = h; T = tiles; this.adj = adj; rng = new System.Random(seed);
    allowed = new bool[w * h][]; for (int i = 0; i < allowed.Length; i++) { allowed[i] = new bool[T]; for (int t = 0; t < T; t++) allowed[i][t] = true; } }
  int Count(int c) { int n = 0; foreach (var b in allowed[c]) if (b) n++; return n; }
  public bool Run() { while (true) { int best = -1, bestN = int.MaxValue;
      for (int c = 0; c < allowed.Length; c++) { int n = Count(c); if (n == 0) return false; if (n > 1 && n + rng.NextDouble() < bestN) { bestN = n; best = c; } }
      if (best < 0) return true;                                        // all collapsed
      var opts = new List<int>(); for (int t = 0; t < T; t++) if (allowed[best][t]) opts.Add(t);
      int pick = opts[rng.Next(opts.Count)]; for (int t = 0; t < T; t++) allowed[best][t] = t == pick;
      var stack = new Stack<int>(); stack.Push(best);
      while (stack.Count > 0) { int c = stack.Pop(), cx = c % w, cy = c / w;
        for (int d = 0; d < 4; d++) { int nx = cx + DX[d], ny = cy + DY[d]; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; int n = ny * w + nx; bool changed = false;
          for (int b = 0; b < T; b++) { if (!allowed[n][b]) continue; bool ok = false; for (int a = 0; a < T && !ok; a++) ok = allowed[c][a] && adj[d][a, b] != 0; if (!ok) { allowed[n][b] = false; changed = true; } }
          if (changed) stack.Push(n); } } } } }
```

> **URP / Mobile trap:** Running WFC on the main thread for large grids freezes a frame for hundreds of ms on phones; run it in a background Task (no Unity API calls inside) and instantiate on the main thread. Always store the seed with the level so bug reports replay exactly.

### Three.js (r170+ / WebGL2)

**APIs:** `Uint8Array / Uint32Array bitmask grid`, `InstancedMesh per tile type`, `Web Worker + postMessage (transferable)`

- Represent each cell's possibilities as a bitmask (≤ 32 tiles per Uint32).
- Min-entropy pick via popcount, collapse, propagate with an explicit stack.
- Render one InstancedMesh per tile type; run the solver in a Worker.

```ts
const popcnt = (v: number) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0xf0f0f0f) * 0x1010101) >>> 24; };
// compat[d][a] = bitmask of tiles allowed in direction d of tile a
export function wfc(W: number, H: number, T: number, compat: Uint32Array[], rng: () => number) {
  const cells = new Uint32Array(W * H).fill((1 << T) - 1 >>> 0), DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  for (;;) {
    let best = -1, bestE = Infinity;
    for (let c = 0; c < cells.length; c++) { const n = popcnt(cells[c]); if (n === 0) return null; if (n > 1 && n + rng() < bestE) { bestE = n + rng(); best = c; } }
    if (best < 0) return cells;
    const opts = [...Array(T).keys()].filter((t) => cells[best] & (1 << t));
    cells[best] = 1 << opts[Math.floor(rng() * opts.length)];
    const stack = [best];
    while (stack.length) { const c = stack.pop()!, x = c % W, y = (c / W) | 0;
      for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        let allow = 0; for (let a = 0; a < T; a++) if (cells[c] & (1 << a)) allow |= compat[d][a];
        const n = ny * W + nx, next = (cells[n] & allow) >>> 0; if (next !== cells[n]) { cells[n] = next; stack.push(n); } } }
  } }
```

> **WebGL / Mobile trap:** JS bitwise ops are signed 32-bit: tile 31 makes masks negative; use >>> 0 and keep T ≤ 31, or switch to multiple words. A null return means contradiction—retry with a new seed and count restarts (target < 10 %).

### Agent Brief
> Generate layouts with WFC: adjacency rules from a small example, weighted min-entropy collapse, BFS propagation, restart on contradiction, seeded; designers pin key tiles first.

---

<a id="sdf-plane-cut-rocks"></a>
## 58. SDF Sculpting & Plane-Cut Rocks

- **ID:** `sdf-plane-cut-rocks` · **Aliases:** Faceted stone · half-space cuts
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=sdf-plane-cut-rocks
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/sdf-plane-cut-rocks.png`
- **Core idea:** Make stylised rock by intersecting a blob with a handful of random planes. You get chiselled facets that catch light in clean planes, not lumpy noise potatoes.
- **Symptoms fixed:** `potato`, `lumpy rocks`, `blobby`, `mushy stone`, `bad rocks`, `stylized rock`
- **Reads as:** Chiselled stone with crisp lit facets
- **Fails as:** Lumpy potato rocks with mushy lighting
- **Verification check:** Facet normals cluster into ≥ 8 directions; the silhouette has straight segments.
- **12-frame inspection cue:** Turntable of 12 generated rocks: frames 1-4 (noise-displaced spheres) show blobby potato shapes; frames 5-12 show large flat facets with straight silhouette segments and lit edges. Pass: facet normals cluster into ≥ 8 directions; silhouette contains straight segments.

![SDF Sculpting & Plane-Cut Rocks — 12-frame before/after sheet](../assets/sheets/sdf-plane-cut-rocks.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Plane cuts / hull points` | 8-16 | Chiselled but rock-like |
| `Cut depth` | 55-85 % of radius | Big flat facets |
| `Bevel / crease angle` | small bevel; 20-35° crease | Catches light on edges |
| `Vertical squash` | 0.6-0.8 | Grounded boulders |

### Unity (URP 6)

**Packages / APIs:** `Blender (Bisect / Boolean + Bevel modifier) → FBX`, `or C# SDF + a marching-cubes mesher (runtime/editor)`, `Mesh.RecalculateNormals`

- Preferred for mobile: model in Blender — subdivided cube, 8-16 random plane bisects, small Bevel, export FBX with sharp-edge normals.
- Procedural alternative: SDF = max(sphere, max_i(dot(p, nᵢ) − dᵢ)) sampled on a grid and meshed with marching cubes (editor-time).
- Keep facet normals flat (split normals at sharp edges) for the chiselled read.

```csharp
using Unity.Mathematics; using UnityEngine; public class PlaneCutRockSdf {
  readonly float3[] n; readonly float[] d; readonly float radius;
  public PlaneCutRockSdf(int planes, float radius, uint seed) {
    var rng = new Unity.Mathematics.Random(seed); this.radius = radius;
    n = new float3[planes]; d = new float[planes];
    for (int i = 0; i < planes; i++) { n[i] = rng.NextFloat3Direction(); d[i] = radius * rng.NextFloat(0.55f, 0.85f); }
  }
  public float Eval(float3 p) {                               // < 0 inside
    float s = math.length(p) - radius;
    for (int i = 0; i < n.Length; i++) s = math.max(s, math.dot(p, n[i]) - d[i]);   // intersect half-spaces
    return s; }
  public float[] Sample(int res, float extent) {             // feed to any marching-cubes implementation
    var g = new float[res * res * res];
    for (int z = 0; z < res; z++) for (int y = 0; y < res; y++) for (int x = 0; x < res; x++)
      g[(z * res + y) * res + x] = Eval((new float3(x, y, z) / (res - 1) - 0.5f) * 2f * extent);
    return g; } }
```

> **URP / Mobile trap:** Marching cubes produces smooth, chamfered facets at grid resolution and huge triangle counts; for game-ready rocks decimate and re-split sharp normals, or skip SDF and compute a convex hull of plane intersections. Unity's Mesh default IndexFormat is 16-bit (65k vertices): set IndexFormat.UInt32 for dense MC output.

### Three.js (r170+ / WebGL2)

**APIs:** `ConvexGeometry (three/addons/geometries/ConvexGeometry.js)`, `MarchingCubes (three/addons/objects/MarchingCubes.js)`, `BufferGeometryUtils.toCreasedNormals`

- Fast path: random points on a squashed sphere → ConvexGeometry → naturally faceted rock.
- Flat facets: toCreasedNormals(geom, 30°) or non-indexed geometry with computeVertexNormals.
- SDF path: MarchingCubes addon with a custom field when you need concavities.

```ts
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import alea from 'alea';
export function makeRock(seed: string, facets = 14) {
  const rng = alea(seed), pts: THREE.Vector3[] = [];
  for (let i = 0; i < facets; i++) {
    const u = rng() * 2 - 1, a = rng() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    pts.push(new THREE.Vector3(r * Math.cos(a), u * 0.7, r * Math.sin(a)).multiplyScalar(0.8 + rng() * 0.4));
  }
  let g: THREE.BufferGeometry = new ConvexGeometry(pts);
  g = toCreasedNormals(g, THREE.MathUtils.degToRad(25));   // flat, chiselled facets
  g.computeBoundingSphere();
  return new THREE.Mesh(g, rockMat);
}
```

> **WebGL / Mobile trap:** ConvexGeometry output is non-indexed; merging hundreds of rocks with mergeGeometries is fine, but don't call mergeVertices afterwards or the facet normals get averaged and the rocks turn into blobs. Too few points (< 8) gives tetrahedral shards.

### Agent Brief
> Model stylised rocks by intersecting a rounded blob with 8–16 random planes and a small bevel; no noise displacement; facets lit with wrapped diffuse.

---

<a id="boids"></a>
## 59. Boids Flocking

- **ID:** `boids` · **Aliases:** Separation · alignment · cohesion
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=boids
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/boids.png`
- **Core idea:** Each fish or bird follows three local rules: don't crowd, match neighbours' heading, move toward the group. A living school emerges with no choreography.
- **Symptoms fixed:** `robotic`, `random movement`, `lifeless crowd`, `fake flock`, `fish`, `birds`
- **Reads as:** Fluid schools and flocks that react as one
- **Fails as:** Random gnats, or a rigid formation
- **Verification check:** Neighbour query O(1) via the grid; the flock stays cohesive for 60 s without collapsing.
- **12-frame inspection cue:** 60 s flock capture sampled to 12 frames: frames 1-4 show boids collapsing into a single point or scattering to infinity; frames 5-12 show a cohesive, flowing flock that splits around obstacles and re-forms. Pass: neighbour query is O(1) via the grid (pair checks scale ~linearly with N); flock stays cohesive for 60 s without collapse.

![Boids Flocking — 12-frame before/after sheet](../assets/sheets/boids.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Separation / alignment / cohesion` | 1.5 / 1.0 / 0.9 | Stable flock |
| `Neighbour radius` | 1.5-3 body lengths | Local behaviour |
| `Cell size` | = neighbour radius | 27-cell query covers the radius |
| `CPU limit` | ~1k (JS) / ~10k (Burst) | Beyond: GPGPU / VFX Graph |

### Unity (URP 6)

**Packages / APIs:** `com.unity.jobs / Unity.Burst`, `com.unity.collections (NativeParallelMultiHashMap<int,int>)`, `com.unity.mathematics`, `VFX Graph for 10k+`

- Job 1: hash each boid's cell (floor(pos / cellSize)) into a NativeParallelMultiHashMap.
- Job 2 (IJobParallelFor): iterate the 27 neighbouring cells, accumulate separation/alignment/cohesion with weights 1.5/1.0/0.9, clamp speed.
- Render via Graphics.RenderMeshInstanced or VFX Graph; double-buffer positions/velocities.

```csharp
using Unity.Burst; using Unity.Collections; using Unity.Jobs; using Unity.Mathematics;
[BurstCompile] public struct BoidStep : IJobParallelFor {
  [ReadOnly] public NativeArray<float3> pos, vel; [ReadOnly] public NativeParallelMultiHashMap<int, int> grid;
  [WriteOnly] public NativeArray<float3> outVel; public float cell, radius, dt, maxSpeed;
  static int Key(int3 c) => (int)math.hash(c);
  public void Execute(int i) {
    float3 p = pos[i], sep = 0, ali = 0, coh = 0; int n = 0; int3 c0 = (int3)math.floor(p / cell);
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++)
      if (grid.TryGetFirstValue(Key(c0 + new int3(x, y, z)), out int j, out var it)) do {
        if (j == i) continue; float3 d = pos[j] - p; float d2 = math.lengthsq(d);
        if (d2 > radius * radius || d2 < 1e-6f) continue;
        sep -= d / d2; ali += vel[j]; coh += pos[j]; n++;
      } while (grid.TryGetNextValue(out j, ref it)); float3 v = vel[i];
    if (n > 0) v += (1.5f * sep + 1.0f * (ali / n - v) + 0.9f * (coh / n - p)) * dt;
    outVel[i] = math.normalizesafe(v) * math.min(math.length(v), maxSpeed);
  } }
```

> **URP / Mobile trap:** 'continue' inside a do-while jumps to the while condition (TryGetNextValue), which is correct here—but a plain while loop with continue would skip advancing the iterator and hang. Hash collisions between distant cells are possible with math.hash; they only add extra distance checks, never wrong results, as long as you keep the radius test.

### Three.js (r170+ / WebGL2)

**APIs:** `GPUComputationRenderer (three/addons/misc/GPUComputationRenderer.js) for GPGPU`, `uniform grid Map<number, number[]> on CPU`, `InstancedMesh`

- Under ~1k boids: CPU with a uniform grid (cell = neighbour radius).
- Above: GPGPU with GPUComputationRenderer (position/velocity textures) as in the webgl_gpgpu_birds example.
- Render with one InstancedMesh; orient each boid along velocity.

```ts
const CELL = 2, R2 = 4, key = (x: number, y: number, z: number) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0;
const grid = new Map<number, number[]>();
export function boidsStep(pos: Float32Array, vel: Float32Array, n: number, dt: number) {
  grid.clear();
  for (let i = 0; i < n; i++) { const k = key(Math.floor(pos[i*3]/CELL), Math.floor(pos[i*3+1]/CELL), Math.floor(pos[i*3+2]/CELL)); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
  for (let i = 0; i < n; i++) {
    const px = pos[i*3], py = pos[i*3+1], pz = pos[i*3+2], cx = Math.floor(px/CELL), cy = Math.floor(py/CELL), cz = Math.floor(pz/CELL);
    let sx=0, sy=0, sz=0, ax=0, ay=0, az=0, hx=0, hy=0, hz=0, c=0;
    for (let z=-1; z<=1; z++) for (let y=-1; y<=1; y++) for (let x=-1; x<=1; x++) for (const j of grid.get(key(cx+x, cy+y, cz+z)) ?? []) {
      if (j === i) continue; const dx = pos[j*3]-px, dy = pos[j*3+1]-py, dz = pos[j*3+2]-pz, d2 = dx*dx+dy*dy+dz*dz;
      if (d2 > R2 || d2 < 1e-6) continue; sx -= dx/d2; sy -= dy/d2; sz -= dz/d2; ax += vel[j*3]; ay += vel[j*3+1]; az += vel[j*3+2]; hx += pos[j*3]; hy += pos[j*3+1]; hz += pos[j*3+2]; c++;
    }
    if (c) { vel[i*3] += (1.5*sx + (ax/c - vel[i*3]) + 0.9*(hx/c - px)) * dt; vel[i*3+1] += (1.5*sy + (ay/c - vel[i*3+1]) + 0.9*(hy/c - py)) * dt; vel[i*3+2] += (1.5*sz + (az/c - vel[i*3+2]) + 0.9*(hz/c - pz)) * dt; }
  }
}
```

> **WebGL / Mobile trap:** Updating velocities in place means later boids see this frame's updated neighbours (order bias, flock drifts); write to a second velocity buffer and swap. Allocating new arrays per cell per frame (grid.set(k, [])) churns GC: reuse arrays or use a counting-sort grid (cellStart/cellCount typed arrays).

### Agent Brief
> Ambient fish and birds as boids with a spatial-hash neighbour search, weights sep 1.5 / ali 1.0 / coh 0.9, speed 50–120 % of base, a flee radius around the player.
