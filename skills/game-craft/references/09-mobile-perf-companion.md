# Mobile Performance Companion Checklist (26 Checks)

These 26 GPU, memory, draw-call, and thermal checks pair with the 65 craft techniques without overlap. Check them whenever a visual upgrade raises fill-rate, batch count, or mobile watts.

## Pixels & fill rate

- **Render scale:** Render 3D below native resolution, UI at native.
- **Overdraw:** Cut stacked transparent pixels; measure the overdraw view.
- **Post-processing diet:** Fuse or drop full-screen passes on low tiers.
- **Framebuffer traffic:** Keep work in tile memory; avoid extra resolves.
- **Colour LUT:** One baked grading LUT instead of stacked colour passes.

## Lighting & shadows

- **Baked lighting:** Lightmaps for static light; realtime only where it moves.
- **Lighting coefficients:** Probes / SH coefficients for cheap dynamic GI.
- **Cached shadow proxies:** Low-poly shadow casters, shadows updated on demand.
- **Render caching:** Re-use rendered layers that did not change.

## Geometry & draw calls

- **Mesh merging:** Combine static meshes that share a material.
- **SRP Batcher:** Same-shader materials batched with persistent buffers.
- **GPU instancing / GRD:** Instanced or GPU-Resident drawing for repeats.
- **LOD & impostors:** Fewer triangles far away; billboards at distance.
- **Culling:** Frustum and distance culling before the GPU sees it.
- **Vertex format:** Compressed, minimal vertex attributes.

## Shaders & motion

- **Shader specialisation:** Strip variants; per-tier keyword sets.
- **Vertex shader wind:** Sway foliage in the vertex shader, not on CPU.
- **Vertex animation textures:** Bake crowds' skinning into textures.
- **Animation LOD:** Lower update rates for far or off-screen animators.
- **Flipbooks & pooling:** Sprite-sheet VFX and pooled emitters.
- **Shader / PSO prewarm:** Compile pipelines before gameplay to avoid hitches.

## Runtime & device

- **Change-driven UI:** Rebuild UI only when data changes.
- **Adaptive fps:** Drop to 30 fps in menus and idle screens.
- **Thermal governor:** Scale quality before the phone throttles.
- **Device tiers:** Quality presets chosen per measured device class.
- **Async loading & GC:** Load off the main thread; avoid per-frame garbage.
