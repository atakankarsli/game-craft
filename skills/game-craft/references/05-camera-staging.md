# Camera & Staging (8 Techniques)

> Lenses, framing and keeping the hero readable.

## Index

| # | ID | Technique | 12-Frame Sheet | Reads as | Fails as |
| --- | --- | --- | --- | --- | --- |
| 38 | `focal-dolly-zoom` | [Focal Length Compression & Dolly Zoom](#focal-dolly-zoom) | [Sheet](../assets/sheets/focal-dolly-zoom.png) | Deliberate depth: spacious wide, or compressed heroic tele | A default 60° FOV for every shot; distorted close faces |
| 39 | `portrait-fov-trap` | [Portrait 9:16 FOV Trap](#portrait-fov-trap) | [Sheet](../assets/sheets/portrait-fov-trap.png) | The same width of world in portrait as in landscape | Characters cut off at the sides on tall phones |
| 40 | `camera-deadzone-lookahead` | [Camera Deadzone & Velocity Look-Ahead](#camera-deadzone-lookahead) | [Sheet](../assets/sheets/camera-deadzone-lookahead.png) | A calm camera that moves with intent and shows the way | A twitchy world on every input; nothing visible ahead |
| 41 | `tilt-shift-dof` | [Tilt-Shift Miniature & DOF Band](#tilt-shift-dof) | [Sheet](../assets/sheets/tilt-shift-dof.png) | A cosy miniature with one sharp band of focus | Busy, flat, map-like views where everything competes |
| 42 | `multiplane-parallax` | [Multi-Plane Depth & Parallax](#multiplane-parallax) | [Sheet](../assets/sheets/multiplane-parallax.png) | A deep layered world, foreground framing the action | One flat sliding wallpaper |
| 43 | `occluder-cutout` | [Camera Occluder Cutout](#occluder-cutout) | [Sheet](../assets/sheets/occluder-cutout.png) | The hero always visible; walls stay solid | Character lost behind buildings; whole walls popping transparent |
| 44 | `silhouette-test` | [150 px Silhouette Test & Figure-Ground](#silhouette-test) | [Sheet](../assets/sheets/silhouette-test.png) | Every character recognisable by outline alone at gameplay scale | Generic blobs; characters melting into backgrounds |
| 45 | `composition-thirds` | [Thirds, Lead Room & Planimetric Symmetry](#composition-thirds) | [Sheet](../assets/sheets/composition-thirds.png) | Deliberate framing: motion with room, or symmetry on purpose | Everything dead centre, horizon splitting the frame |

---

<a id="focal-dolly-zoom"></a>
## 38. Focal Length Compression & Dolly Zoom

- **ID:** `focal-dolly-zoom` · **Aliases:** 18 mm vs 100 mm · Vertigo shot
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=focal-dolly-zoom
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/focal-dolly-zoom.png`
- **Core idea:** Wide lenses push the background far away; long lenses stack it right behind the subject. Pull back while zooming in and the hero stays put while the world warps.
- **Symptoms fixed:** `distorted`, `fisheye`, `flat background`, `boring camera`, `wide angle`, `lens`
- **Reads as:** Deliberate depth: spacious wide, or compressed heroic tele
- **Fails as:** A default 60° FOV for every shot; distorted close faces
- **Verification check:** Lens per shot type logged in mm; faces never shot below 35 mm at close range.
- **12-frame inspection cue:** 12-frame dolly zoom: frames 1-4 (zoom only) show the subject growing while the background stays proportionally fixed; frames 5-12 show the subject constant in size while the background compresses/expands. Pass: subject frame height constant within ±3 %; lens per shot type logged in mm; faces never shot below 35 mm at close range.

![Focal Length Compression & Dolly Zoom — 12-frame before/after sheet](../assets/sheets/focal-dolly-zoom.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Wide shot` | 18-28 mm | Establishing, exaggerated depth |
| `Medium` | 35-50 mm | Natural perspective |
| `Close-up` | 50-85 mm | Flattering faces |
| `Dolly zoom duration` | 1-2.5 s | Vertigo beat |

### Unity (URP 6)

**Packages / APIs:** `com.unity.cinemachine@3.1 (CinemachineCamera.Lens: LensSettings)`, `Camera.FocalLengthToFieldOfView`

- Log lens per shot type in mm (35 mm sensor): wide 24 mm, medium 35-50 mm, close 50-85 mm; faces never < 35 mm up close.
- Convert mm → vertical FOV with Camera.FocalLengthToFieldOfView(mm, 24) (full-frame sensor height 24 mm) and write CinemachineCamera.Lens.FieldOfView.
- Dolly zoom: keep the subject's frame height H constant with distance = H / (2·tan(fov/2)) while the focal length animates.

```csharp
using Unity.Cinemachine;
using UnityEngine;
public class DollyZoom : MonoBehaviour {
  public CinemachineCamera cam; public Transform subject;
  public float frameHeight = 2.2f, fromMm = 24f, toMm = 85f, seconds = 1.6f;
  float t;
  void LateUpdate() {
    t = Mathf.Min(1f, t + Time.deltaTime / seconds);
    float mm = Mathf.Lerp(fromMm, toMm, Mathf.SmoothStep(0f, 1f, t));
    float fov = Camera.FocalLengthToFieldOfView(mm, 24f);          // vertical FOV, 36x24 sensor
    var lens = cam.Lens; lens.FieldOfView = fov; cam.Lens = lens;    // LensSettings is a struct
    float dist = frameHeight / (2f * Mathf.Tan(fov * 0.5f * Mathf.Deg2Rad));
    cam.transform.position = subject.position - cam.transform.forward * dist;
  }
}
```

> **URP / Mobile trap:** Cinemachine 3 LensSettings is a struct on CinemachineCamera.Lens: modify a copy and assign it back. If a Position Control behaviour (Follow/PositionComposer) is on the camera, it overrides your transform write; disable it during the dolly or drive CameraDistance on the CinemachinePositionComposer instead.

### Three.js (r170+ / WebGL2)

**APIs:** `PerspectiveCamera.setFocalLength(mm)`, `PerspectiveCamera.filmGauge (default 35)`, `getFocalLength()`

- Set camera.filmGauge = 36 for full-frame equivalence (three defaults to 35).
- camera.setFocalLength(mm) updates fov (vertical) and the projection.
- Dolly zoom: distance = H / (2·tan(fov/2)) each frame.

```ts
camera.filmGauge = 36;                     // three's default is 35 mm
const H = 2.2, from = 24, to = 85, dur = 1.6;
let t = 0;
export function dollyZoom(dt: number, subject: THREE.Vector3) {
  t = Math.min(1, t + dt / dur);
  const k = t * t * (3 - 2 * t);
  camera.setFocalLength(THREE.MathUtils.lerp(from, to, k));   // also calls updateProjectionMatrix
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const dist = H / (2 * Math.tan(fov / 2));
  const fwd = camera.getWorldDirection(new THREE.Vector3());
  camera.position.copy(subject).addScaledVector(fwd, -dist);
}
```

> **WebGL / Mobile trap:** PerspectiveCamera.filmGauge defaults to 35, not 36, and applies to the larger film dimension: setFocalLength gives different FOVs in portrait vs landscape (getFilmHeight uses min(aspect, 1)). Fix filmGauge and test both orientations.

### Agent Brief
> Pick lenses on purpose: 24–35 mm for exploration, 50–85 mm for character framing, 100 mm+ for heroic compressed shots; save the dolly zoom for one big reveal.

---

<a id="portrait-fov-trap"></a>
## 39. Portrait 9:16 FOV Trap

- **ID:** `portrait-fov-trap` · **Aliases:** Vertical vs horizontal FOV lock
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=portrait-fov-trap
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/portrait-fov-trap.png`
- **Core idea:** Engines lock the vertical field of view, so a tall phone shows a narrow sliver of the world. Lock the horizontal coverage and portrait players see the same width, plus more sky and ground.
- **Symptoms fixed:** `cropped`, `cut off`, `zoomed in`, `narrow view`, `portrait`, `aspect ratio`, `phone`
- **Reads as:** The same width of world in portrait as in landscape
- **Fails as:** Characters cut off at the sides on tall phones
- **Verification check:** Same world-space width visible on 9:16, 9:19.5 and 16:9 captures (± 3 %).
- **12-frame inspection cue:** Same scene captured at 9:16, 9:19.5 and 16:9 (4 frames each): frames 1-4 (fixed vertical FOV) show the playfield cropped at the sides in portrait; frames 5-12 show identical world width across aspects. Pass: visible world-space width matches across 9:16, 9:19.5 and 16:9 within ±3 %.

![Portrait 9:16 FOV Trap — 12-frame before/after sheet](../assets/sheets/portrait-fov-trap.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Design horizontal FOV` | 55-70° | Same playfield width on every phone |
| `Vertical clamp` | 40-100° | Avoid fisheye in portrait, tunnel in landscape |
| `Pixel ratio cap` | ≤ 2 | Mobile fill-rate budget |

### Unity (URP 6)

**Packages / APIs:** `Camera.HorizontalToVerticalFieldOfView`, `com.unity.cinemachine@3.1 LensSettings.FieldOfView (vertical)`

- Decide the design constraint in horizontal FOV (what width must be visible).
- On start and every resolution/orientation change, set vertical FOV = HorizontalToVerticalFieldOfView(hFov, aspect).
- Clamp vertical FOV so landscape tablets don't zoom out absurdly.

```csharp
using Unity.Cinemachine;
using UnityEngine;
public class FixedHorizontalFov : MonoBehaviour {
  public CinemachineCamera cam; public float horizontalFov = 62f; public Vector2 vClamp = new(40f, 100f);
  float lastAspect;
  void LateUpdate() {
    float aspect = (float)Screen.width / Screen.height;
    if (Mathf.Approximately(aspect, lastAspect)) return;
    lastAspect = aspect;
    float v = Camera.HorizontalToVerticalFieldOfView(horizontalFov, aspect);
    var lens = cam.Lens; lens.FieldOfView = Mathf.Clamp(v, vClamp.x, vClamp.y); cam.Lens = lens;
  }
}
```

> **URP / Mobile trap:** Unity's Camera.fieldOfView and CM3 Lens.FieldOfView are vertical: a value tuned on a 16:9 Editor Game view shows ~45 % less width on a 9:19.5 phone. Test on Device Simulator presets; Screen.width/height can change on safe-area or split-screen without an orientation event, so check every frame cheaply.

### Three.js (r170+ / WebGL2)

**APIs:** `PerspectiveCamera.fov (vertical, degrees)`, `PerspectiveCamera.aspect`, `updateProjectionMatrix()`

- Keep a design horizontal FOV.
- On resize: camera.aspect = w/h; camera.fov = 2·atan(tan(hFov/2)/aspect) in degrees; clamp.
- updateProjectionMatrix() and renderer.setSize.

```ts
const H_FOV = THREE.MathUtils.degToRad(62);
function fitHorizontal() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h;
  const v = 2 * Math.atan(Math.tan(H_FOV / 2) / camera.aspect);
  camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(v), 40, 100);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h);
}
addEventListener('resize', fitHorizontal);
fitHorizontal();
```

> **WebGL / Mobile trap:** iOS Safari fires resize before the visual viewport settles on rotation; use visualViewport.addEventListener('resize') or a ResizeObserver on the canvas parent. Uncapped devicePixelRatio of 3 on phones triples fill cost—cap at 2.

### Agent Brief
> Lock horizontal FOV (e.g. 60°) and derive vertical FOV from aspect on every resize, so 9:16 and 19.5:9 phones show the same world width; check iPhone SE to Pro Max.

---

<a id="camera-deadzone-lookahead"></a>
## 40. Camera Deadzone & Velocity Look-Ahead

- **ID:** `camera-deadzone-lookahead` · **Aliases:** Soft zone · lead room · damping
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=camera-deadzone-lookahead
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/camera-deadzone-lookahead.png`
- **Core idea:** Let the player move freely inside a box before the camera follows, and shift the camera ahead of their velocity. The world stops jittering with every step and players see what's coming.
- **Symptoms fixed:** `jittery camera`, `nauseous`, `motion sick`, `twitchy`, `can't see ahead`, `camera lag`
- **Reads as:** A calm camera that moves with intent and shows the way
- **Fails as:** A twitchy world on every input; nothing visible ahead
- **Verification check:** Camera x trace is smooth (no reversal spikes) while the player trace jitters.
- **12-frame inspection cue:** Plot camera x vs player x over 12 frames of jittery input: frames 1-4 (hard follow) show the camera trace copying every player wiggle; frames 5-12 show a flat camera trace while the player stays in the deadzone, then a smooth lead in the movement direction. Pass: 0 reversal spikes in the camera x trace while the player trace jitters; camera stays still for player moves < 15 % of screen width.

![Camera Deadzone & Velocity Look-Ahead — 12-frame before/after sheet](../assets/sheets/camera-deadzone-lookahead.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Dead zone size` | 0.1-0.2 of screen | Small moves don't move the camera |
| `Lookahead time` | 0.3-0.5 s | Shows where the player is going |
| `Lookahead smoothing` | 5-10 | No lurching on direction changes |
| `Damping` | 0.5-1 s | Weighted, not floaty |

### Unity (URP 6)

**Packages / APIs:** `com.unity.cinemachine@3.1: CinemachineCamera + CinemachinePositionComposer (replaces CM2 CinemachineFramingTransposer)`

- CinemachineCamera with Position Control = Position Composer; Tracking Target = player.
- Composition.DeadZone: Enabled, Size 0.1-0.2; Damping (0.5-1, 0.5-1, 1).
- Lookahead: Enabled, Time 0.3-0.5 s, Smoothing 5-10, IgnoreY for platformers.

```csharp
using Unity.Cinemachine;
using UnityEngine;
public class FollowCamSetup : MonoBehaviour {
  public CinemachineCamera cam; public Transform player;
  void Awake() {
    cam.Follow = player;                                   // = Target.TrackingTarget
    var pc = cam.GetComponent<CinemachinePositionComposer>() ?? cam.gameObject.AddComponent<CinemachinePositionComposer>();
    pc.CameraDistance = 12f;
    pc.Damping = new Vector3(0.7f, 0.7f, 1f);
    var comp = pc.Composition;                             // ScreenComposerSettings (struct)
    comp.DeadZone.Enabled = true; comp.DeadZone.Size = new Vector2(0.15f, 0.12f);
    pc.Composition = comp;
    pc.Lookahead = new LookaheadSettings { Enabled = true, Time = 0.4f, Smoothing = 7f, IgnoreY = true };
  }
}
```

> **URP / Mobile trap:** CinemachineFramingTransposer (CM2, namespace Cinemachine) no longer exists in Cinemachine 3: it's CinemachinePositionComposer in Unity.Cinemachine with PascalCase fields (m_DeadZoneWidth → Composition.DeadZone.Size). Lookahead on a jittery (non-interpolated) Rigidbody target amplifies jitter: set the Rigidbody to Interpolate and the CinemachineBrain update method to match.

### Three.js (r170+ / WebGL2)

**APIs:** `Vector3 / spring smoothing`, `Object3D.position`, `custom follow controller`

- Convert target to camera-plane offset; if outside the deadzone rectangle, move the camera so the target sits on the edge.
- Lead: add spring-smoothed velocity × lookahead time.
- Exponential damping with dt so it's frame-rate independent.

```ts
const camTarget = new THREE.Vector3(), lead = new THREE.Vector3(), prev = new THREE.Vector3();
const DZ = { x: 1.6, y: 1.0 }, LOOK = 0.4, DAMP = 6, LEAD_SMOOTH = 7;
export function followUpdate(dt: number, player: THREE.Vector3) {
  const vel = player.clone().sub(prev).divideScalar(Math.max(dt, 1e-4)); prev.copy(player);
  lead.lerp(vel.multiplyScalar(LOOK).setY(0), 1 - Math.exp(-LEAD_SMOOTH * dt));
  const want = player.clone().add(lead);
  const dx = want.x - camTarget.x, dy = want.y - camTarget.y;
  if (Math.abs(dx) > DZ.x) camTarget.x += dx - Math.sign(dx) * DZ.x;     // push only outside deadzone
  if (Math.abs(dy) > DZ.y) camTarget.y += dy - Math.sign(dy) * DZ.y;
  camTarget.z = want.z;
  const goal = camTarget.clone().add(CAM_OFFSET);
  camera.position.lerp(goal, 1 - Math.exp(-DAMP * dt));
  camera.lookAt(camTarget);
}
```

> **WebGL / Mobile trap:** Velocity from position deltas spikes on frame hitches (dt tiny or teleports); clamp lead length and reset prev on respawn or the camera whips across the level. Use world units for the deadzone only with a fixed camera distance; otherwise scale it by distance.

### Agent Brief
> Camera follow with a deadzone (15 % width), velocity look-ahead (0.4 s, smoothed) and critically damped follow; ease look-ahead over 300 ms on direction change.

---

<a id="tilt-shift-dof"></a>
## 41. Tilt-Shift Miniature & DOF Band

- **ID:** `tilt-shift-dof` · **Aliases:** Toy-town blur · focus band
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=tilt-shift-dof
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/tilt-shift-dof.png`
- **Core idea:** Blur the top and bottom of a high-angle view and keep a horizontal band sharp. The brain reads it as a tiny model, which makes city builders and dioramas charming.
- **Symptoms fixed:** `busy`, `flat`, `map like`, `cluttered`, `sterile`, `boring top-down`, `diorama`
- **Reads as:** A cosy miniature with one sharp band of focus
- **Fails as:** Busy, flat, map-like views where everything competes
- **Verification check:** Edge sharpness inside the band ≥ 3× outside it.
- **12-frame inspection cue:** 12 frames of a high-angle town pan: frames 1-4 show uniform sharpness; frames 5-12 show a sharp horizontal band on the subject with smoothly increasing blur above and below. Pass: Laplacian edge sharpness inside the band ≥ 3× outside it; no hard edge at the band boundary.

![Tilt-Shift Miniature & DOF Band — 12-frame before/after sheet](../assets/sheets/tilt-shift-dof.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Focus band` | 30-45 % of screen height | Miniature read |
| `Feather` | 0.2-0.3 | Soft falloff |
| `Max blur` | 6-12 px @1080p | Toy look without smearing UI-sized detail |
| `Saturation boost` | +5-15 % | Model-railway colours |

### Unity (URP 6)

**Packages / APIs:** `URP Volume: DepthOfField (mode Gaussian: gaussianStart/End/MaxRadius)`, `or Full Screen Pass Renderer Feature (vertical-band blur)`, `Blit.hlsl`

- Cheapest mobile path: a full-screen pass that blurs by a vertical mask (sharp band around the focus line), no depth needed.
- Or Volume Depth of Field, Gaussian mode, start/end around the subject distance, High Quality Sampling off.
- Add +10 % saturation in Color Adjustments for the toy look.

```hlsl
// Full Screen Pass shader body (URP 17 Blit.hlsl provides _BlitTexture and Varyings.texcoord)
#include "Packages/com.unity.render-pipelines.core/Runtime/Utilities/Blit.hlsl"
float _FocusY, _Band, _Feather, _MaxRadiusPx;
half4 TiltShiftFrag(Varyings i) : SV_Target
{
    float2 uv = i.texcoord;
    float d = saturate((abs(uv.y - _FocusY) - _Band) / _Feather);   // 0 in band, 1 outside
    float2 px = _BlitTexture_TexelSize.xy * _MaxRadiusPx * d;
    half4 c = 0;
    [unroll] for (int k = -3; k <= 3; k++)                              // 7-tap separable-ish
        c += SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv + float2(k * 0.5, k) * px / 3.0);
    return c / 7.0;
}
```

> **URP / Mobile trap:** URP Bokeh DOF is very expensive on mobile (multiple full-res passes); Gaussian mode only blurs the far field (no near blur), so the foreground of a top-down tilt-shift stays sharp. A depth-free screen-space band is cheaper and matches the miniature look better from high angles.

### Three.js (r170+ / WebGL2)

**APIs:** `postprocessing (pmndrs): TiltShiftEffect({ offset, rotation, focusArea, feather, kernelSize })`, `EffectComposer / EffectPass`

- EffectComposer → RenderPass → EffectPass(camera, TiltShiftEffect).
- focusArea 0.3-0.45, feather 0.2-0.3; offset moves the band to the subject.
- Optionally a HueSaturationEffect with saturation +0.1.

```ts
import { EffectComposer, RenderPass, EffectPass, TiltShiftEffect, HueSaturationEffect, KernelSize } from 'postprocessing';
const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
composer.addPass(new RenderPass(scene, camera));
const tilt = new TiltShiftEffect({ offset: 0.05, rotation: 0, focusArea: 0.38, feather: 0.25, kernelSize: KernelSize.MEDIUM });
const sat = new HueSaturationEffect({ saturation: 0.1 });
composer.addPass(new EffectPass(camera, tilt, sat));
renderer.setAnimationLoop(() => composer.render());
addEventListener('resize', () => composer.setSize(innerWidth, innerHeight));
```

> **WebGL / Mobile trap:** pmndrs postprocessing expects renderer.toneMapping = NoToneMapping with a ToneMappingEffect at the end of the chain if you need tone mapping; leaving renderer tone mapping on with the composer gives inconsistent results. Blur kernels scale with resolution: on 3× DPR phones cap the composer resolution or the band edge costs too much.

### Agent Brief
> On top-down/diorama views add a tilt-shift band (sharp middle 25–35 %, smooth blur to the edges), +10 % saturation, a touch more contrast; disable when UI-critical detail is zoomed in.

---

<a id="multiplane-parallax"></a>
## 42. Multi-Plane Depth & Parallax

- **ID:** `multiplane-parallax` · **Aliases:** Speed ratios · foreground framing
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=multiplane-parallax
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/multiplane-parallax.png`
- **Core idea:** Split the backdrop into planes that scroll at different speeds: far slow, near fast, foreground faster than the action. A flat scroller gains real depth.
- **Symptoms fixed:** `flat`, `no depth`, `wallpaper`, `2d looks flat`, `boring background`, `side scroller`
- **Reads as:** A deep layered world, foreground framing the action
- **Fails as:** One flat sliding wallpaper
- **Verification check:** Measured screen speed per plane matches the ratios ± 10 %.
- **12-frame inspection cue:** 12-frame side scroll: frames 1-4 show all layers moving together (flat cardboard); frames 5-12 show far layers moving slowest and foreground fastest. Pass: measured screen-space speed per plane matches the designed ratios within ±10 %.

![Multi-Plane Depth & Parallax — 12-frame before/after sheet](../assets/sheets/multiplane-parallax.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Planes` | 3-5 | Depth read |
| `Speed ratios` | far 0.05-0.2, mid 0.4-0.6, near 1.0, fg 1.2-1.5 | Classic multiplane |
| `Transparent full-screen layers` | ≤ 4 on mobile | Overdraw budget |

### Unity (URP 6)

**Packages / APIs:** `Transform (layer planes)`, `or a perspective Camera with real Z depth`, `SpriteRenderer / Quad`

- Preferred: place background layers at real Z depths with a perspective camera — parallax is free and correct.
- For orthographic 2D: each layer moves by cameraDelta × (1 − factor) where factor 0 = locked to world, 1 = locked to camera.
- Use 3 planes minimum (far, mid, near) plus a foreground occluder plane.

```csharp
using UnityEngine;
public class ParallaxLayer : MonoBehaviour {
  [Range(0f, 1f)] public float factor = 0.5f;           // 0 = foreground world speed, 1 = moves with camera (sky)
  Transform cam; Vector3 lastCam;
  void Start() { cam = Camera.main.transform; lastCam = cam.position; }
  void LateUpdate() {                                     // after the camera moved
    Vector3 delta = cam.position - lastCam;
    transform.position += new Vector3(delta.x * factor, delta.y * factor, 0f);
    lastCam = cam.position;
  }
}
```

> **URP / Mobile trap:** Script order: if the camera follows in LateUpdate (Cinemachine does), parallax in LateUpdate may run before it and lag a frame, causing layers to jitter; subscribe to CinemachineCore.CameraUpdatedEvent or set Script Execution Order after the brain. Large layered sprites with alpha cause overdraw: mobile budget ~3-4 full-screen transparent layers.

### Three.js (r170+ / WebGL2)

**APIs:** `PerspectiveCamera (real z planes)`, `Texture.offset (for tiling skies)`, `Mesh(PlaneGeometry)`

- Place planes at real z with a perspective camera; scale each by distance so it fills the view.
- For infinite skies, scroll texture.offset.x = camera.x × factor / planeWidth.
- Set renderOrder far → near and depthWrite false for transparent layers.

```ts
const layers = [
  { z: -60, factor: 0.9, tex: farTex }, { z: -25, factor: 0.6, tex: midTex }, { z: -8, factor: 0.25, tex: nearTex },
].map(({ z, factor, tex }, i) => {
  tex.wrapS = THREE.RepeatWrapping;
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - z);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * camera.aspect * 1.5, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.position.z = z; m.renderOrder = i; scene.add(m);
  return { m, factor, tex };
});
export function parallaxUpdate() {
  for (const L of layers) { L.m.position.x = camera.position.x; L.tex.offset.x = camera.position.x * (1 - L.factor) * 0.01; }
}
```

> **WebGL / Mobile trap:** Mixing real-z planes and offset scrolling double-counts parallax (choose one per layer). Transparent planes sort by object centre distance; set renderOrder explicitly or layers flicker as the camera moves.

### Agent Brief
> Build 4–5 parallax planes with speed ratios ≈ 0.05 / 0.2 / 0.4 / 0.7 / 1.3 (foreground faster than gameplay), each with its own value and haze.

---

<a id="occluder-cutout"></a>
## 43. Camera Occluder Cutout

- **ID:** `occluder-cutout` · **Aliases:** Dither window · x-ray silhouette
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=occluder-cutout
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/occluder-cutout.png`
- **Core idea:** When the hero walks behind a wall, punch a dithered hole around them or draw their silhouette through it. The world stays solid and the player never loses their character.
- **Symptoms fixed:** `can't see character`, `hidden`, `lost player`, `occluded`, `wall blocks view`, `behind wall`
- **Reads as:** The hero always visible; walls stay solid
- **Fails as:** Character lost behind buildings; whole walls popping transparent
- **Verification check:** In a walk-behind capture the player is visible in 100 % of frames.
- **12-frame inspection cue:** Walk behind a building, 12 frames: frames 1-4 show the player fully hidden behind the wall; frames 5-12 show a dithered circular window revealing the player while the rest of the wall stays opaque. Pass: player visible in 100 % of walk-behind frames; occluders not in front stay solid.

![Camera Occluder Cutout — 12-frame before/after sheet](../assets/sheets/occluder-cutout.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Cutout radius` | 12-20 % of screen height | Player plus immediate surroundings |
| `Edge softness` | 0.03-0.06 | Dithered falloff, no hard ring |
| `Fade in/out` | 0.15-0.25 s | No popping as occluders change |

### Unity (URP 6)

**Packages / APIs:** `Shader.SetGlobalVector (_PlayerScreenPos)`, `Physics.Linecast (occlusion test)`, `URP Render Objects feature (ZTest Greater silhouette, alternative)`

- Each frame Linecast camera → player; for hit occluders set a per-renderer _Cutout = 1 (MaterialPropertyBlock), else ease back to 0.
- Global _PlayerScreenPos = Camera.WorldToViewportPoint(player).
- In the occluder shader, dither-clip pixels inside a radius around the player's screen position (aspect-corrected).

```hlsl
// Occluder fragment (URP HLSL): dithered circular cutout around the player
float4 _PlayerScreenPos;   // xy = viewport 0..1, set via Shader.SetGlobalVector
float _Cutout, _Radius, _Softness;
void CutoutClip(float4 positionCS, float4 screenPos)
{
    float2 uv = screenPos.xy / screenPos.w;
    float2 d = (uv - _PlayerScreenPos.xy) * float2(_ScreenParams.x / _ScreenParams.y, 1.0);
    float inside = 1.0 - smoothstep(_Radius - _Softness, _Radius, length(d));
    const float T[16] = { 1, 9, 3, 11, 13, 5, 15, 7, 4, 12, 2, 10, 16, 8, 14, 6 };
    uint2 p = uint2(positionCS.xy) % 4;
    float bayer = T[p.x * 4 + p.y] / 17.0;
    clip(bayer - inside * _Cutout);                      // stays opaque, no sorting issues
}
```

> **URP / Mobile trap:** Setting _Cutout through MaterialPropertyBlock breaks SRP Batcher compatibility for those renderers; alternatively make _Cutout part of the material's UnityPerMaterial CBUFFER and switch to per-occluder material instances only while occluding. Clip in the shadow-caster pass too, or the cutout still casts a full shadow on the player.

### Three.js (r170+ / WebGL2)

**APIs:** `Vector3.project (world → NDC)`, `Raycaster (camera→player occluders)`, `Material.onBeforeCompile`, `material.depthFunc = GreaterDepth (silhouette alt.)`

- Raycast from camera to player; mark hit meshes' uCutout target = 1.
- uPlayerScreen uniform from player.position.project(camera).
- Discard by Bayer threshold vs radial falloff in the occluder shader.

```ts
const shared = { uPlayer: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() }, uRadius: { value: 0.18 } };
export function patchOccluder(mat: THREE.Material) {
  mat.userData.cut = { value: 0 };                          // eased 0↔1 when a camera→player ray hits this mesh
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { uCut: mat.userData.cut });
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec2 uPlayer, uRes; uniform float uRadius, uCut;
    float bayer4(vec2 p) { ivec2 i = ivec2(mod(p, 4.0)); float t[16] = float[16](1.,9.,3.,11.,13.,5.,15.,7.,4.,12.,2.,10.,16.,8.,14.,6.); return t[i.x * 4 + i.y] / 17.0; }
    void main() {
      vec2 d = (gl_FragCoord.xy / uRes - uPlayer) * vec2(uRes.x / uRes.y, 1.0);
      float inside = 1.0 - smoothstep(uRadius - 0.04, uRadius, length(d));
      if (bayer4(gl_FragCoord.xy) < inside * uCut) discard;`);
  }; } export function occluderUpdate(player: THREE.Object3D) {
  const ndc = player.getWorldPosition(new THREE.Vector3()).project(camera);
  shared.uPlayer.value.set(ndc.x * 0.5 + 0.5, ndc.y * 0.5 + 0.5);
  renderer.getDrawingBufferSize(shared.uRes.value);        // DPR-correct pixels
}
```

> **WebGL / Mobile trap:** gl_FragCoord is in drawing-buffer pixels (includes devicePixelRatio): divide by renderer.getDrawingBufferSize(), not innerWidth, or the hole drifts off the player on retina phones. Also patch customDepthMaterial so the occluder doesn't keep shadowing the player through the hole.

### Agent Brief
> When an occluder sits between camera and player (raycast), cut a 1.2 m dithered window centred on the player; fall back to an x-ray silhouette for thin gaps.

---

<a id="silhouette-test"></a>
## 44. 150 px Silhouette Test & Figure-Ground

- **ID:** `silhouette-test` · **Aliases:** Readability · contrast ratio
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=silhouette-test
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/silhouette-test.png`
- **Core idea:** Fill each character solid black at 150 px tall: if you can still tell who it is, the design reads. Then check figure-ground contrast against your real backgrounds.
- **Symptoms fixed:** `generic`, `unreadable`, `blob`, `can't tell apart`, `same silhouette`, `low contrast`, `character design`
- **Reads as:** Every character recognisable by outline alone at gameplay scale
- **Fails as:** Generic blobs; characters melting into backgrounds
- **Verification check:** Blind test identifies each character from black silhouettes at 150 px; contrast ≥ 3:1.
- **12-frame inspection cue:** 12 frames of gameplay with characters rendered flat black: frames 1-4 show silhouettes blending into dark backgrounds or identical blobs; frames 5-12 show distinct shapes with clear negative space against lighter backgrounds. Pass: blind test identifies every character from black silhouettes at 150 px; luminance contrast vs local background ≥ 3:1.

![150 px Silhouette Test & Figure-Ground — 12-frame before/after sheet](../assets/sheets/silhouette-test.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Character height` | 150 px | Phone-scale readability |
| `Silhouette contrast` | ≥ 3:1 vs background | Figure-ground |
| `Blind ID accuracy` | 100 % of roster | Distinct shapes |

### Unity (URP 6)

**Packages / APIs:** `URP Render Objects renderer feature (Override Material)`, `ScreenCapture.CaptureScreenshotAsTexture`, `Editor/dev menu`

- Put characters on a 'Characters' layer; add a Render Objects feature (AfterRenderingOpaques) with an unlit black override material, disabled by default.
- Debug toggle enables the feature, captures at the game camera at the target size (character ~150 px tall).
- Compute luminance contrast between character pixels and surrounding background; run a blind identification test.

```csharp
using System.Collections;
using UnityEngine;
using UnityEngine.Rendering.Universal;
public class SilhouetteTest : MonoBehaviour {
  public ScriptableRendererFeature blackOverride;       // Render Objects feature, layer = Characters
  public IEnumerator Capture(string path) {
    blackOverride.SetActive(true);
    yield return new WaitForEndOfFrame();
    var tex = ScreenCapture.CaptureScreenshotAsTexture();
    System.IO.File.WriteAllBytes(path, tex.EncodeToPNG());
    Destroy(tex);
    blackOverride.SetActive(false);
  }
}
```

> **URP / Mobile trap:** Camera.SetReplacementShader does not work in URP (Built-in only); use a Render Objects feature or a custom pass with an override material. ScriptableRendererFeature.SetActive changes the renderer asset at runtime in the Editor—reset it in OnDisable or the black override persists into Play mode next time.

### Three.js (r170+ / WebGL2)

**APIs:** `Scene.overrideMaterial`, `Layers / Object3D.layers`, `WebGLRenderer.readRenderTargetPixels`

- Render characters only (camera.layers) with scene.overrideMaterial = black MeshBasicMaterial into a target, then the background normally.
- Composite or read back pixels to compute contrast of silhouette vs background.
- Save PNG at a resolution where characters are ~150 px tall.

```ts
const black = new THREE.MeshBasicMaterial({ color: 0x000000 });
export function silhouetteFrame() {
  renderer.autoClear = false; renderer.clear();
  camera.layers.set(0); renderer.render(scene, camera);           // environment normally
  scene.overrideMaterial = black;
  camera.layers.set(1); renderer.render(scene, camera);           // characters (layer 1) flat black
  scene.overrideMaterial = null; camera.layers.enableAll(); renderer.autoClear = true;
  return renderer.domElement.toDataURL('image/png');              // needs preserveDrawingBuffer or call right after render
}
```

> **WebGL / Mobile trap:** toDataURL returns a blank image unless the renderer was created with preserveDrawingBuffer: true or you call it synchronously right after rendering in the same task. scene.overrideMaterial also overrides skinning-incompatible materials fine, but InstancedMesh/BatchedMesh need the override to support instancing (MeshBasicMaterial does).

### Agent Brief
> Every character must pass the 150 px silhouette test (distinct hat, weapon or shoulder shape) and keep ≥ 3:1 luminance contrast against main backgrounds; change shape language, not just colour.

---

<a id="composition-thirds"></a>
## 45. Thirds, Lead Room & Planimetric Symmetry

- **ID:** `composition-thirds` · **Aliases:** Headroom · framing
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=composition-thirds
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/composition-thirds.png`
- **Core idea:** Put the subject on a third with space in front of where they look or walk and keep the horizon off the centre line, or go fully frontal and symmetric on purpose. Frames tell a story.
- **Symptoms fixed:** `boring framing`, `static`, `centered`, `cramped`, `awkward composition`, `framing`
- **Reads as:** Deliberate framing: motion with room, or symmetry on purpose
- **Fails as:** Everything dead centre, horizon splitting the frame
- **Verification check:** Thirds overlay: subject within 5 % of a third line; horizon never on the centre line.
- **12-frame inspection cue:** Thirds overlay on 12 frames of a run with a turnaround: frames 1-4 show the subject dead centre and the horizon on the middle line; frames 5-12 show the subject on the trailing third with space ahead, swapping smoothly after the turn. Pass: subject within 5 % of a third line; horizon never on the centre line.

![Thirds, Lead Room & Planimetric Symmetry — 12-frame before/after sheet](../assets/sheets/composition-thirds.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Subject X` | ±1/6 from centre (CM3) / 1/3 & 2/3 (normalised) | Rule of thirds with lead room |
| `Facing blend` | 0.4-0.8 s | No whip on turnarounds |
| `Horizon` | 1/3 or 2/3 of height | Never bisect the frame |

### Unity (URP 6)

**Packages / APIs:** `com.unity.cinemachine@3.1: CinemachinePositionComposer.Composition.ScreenPosition (centre-based, ±0.5 = screen edge)`

- Lead room: ScreenPosition.x = −1/6 when facing right (subject on left third), +1/6 when facing left.
- Blend the switch over ~0.6 s so a turn doesn't whip the camera.
- Keep the horizon ≈ 1/3 from top or bottom via camera pitch, never on the centre line.

```csharp
using Unity.Cinemachine;
using UnityEngine;
public class LeadRoom : MonoBehaviour {
  public CinemachinePositionComposer composer; public Transform player;
  const float Third = 1f / 6f;                  // CM3: 0 = centre, ±0.5 = edge → thirds at ±0.1667
  float x;
  void LateUpdate() {
    float facing = Mathf.Sign(Vector3.Dot(player.forward, Camera.main.transform.right));
    float target = -facing * Third;             // facing right → subject on left third
    x = Mathf.Lerp(x, target, 1f - Mathf.Exp(-4f * Time.deltaTime));
    var c = composer.Composition; c.ScreenPosition = new Vector2(x, c.ScreenPosition.y); composer.Composition = c;
  }
}
```

> **URP / Mobile trap:** Cinemachine 2's Screen X/Y were 0..1 (thirds at 0.33/0.67); Cinemachine 3's ScreenPosition is centre-based (0 = centre, ±0.5 = edge), so porting 0.33 literally pushes the subject near the right edge. Thirds are ±1/6 in CM3.

### Three.js (r170+ / WebGL2)

**APIs:** `PerspectiveCamera.setViewOffset (off-axis framing)`, `or target offset in world units`

- Offset the camera target by facing × 1/6 of the view width at the subject distance.
- Smooth the facing switch.
- Pitch so the horizon sits on a third line.

```ts
let lead = 0;
export function thirdsUpdate(dt: number, player: THREE.Object3D, facing: 1 | -1) {
  const dist = camera.position.distanceTo(player.position);
  const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
  const viewW = viewH * camera.aspect;
  lead = THREE.MathUtils.damp(lead, facing * viewW / 6, 4, dt);   // subject on the opposite third
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const look = player.position.clone().addScaledVector(right, lead);
  camera.lookAt(look);
}
```

> **WebGL / Mobile trap:** camera.lookAt changes pitch to the target height; if you also pitch for the horizon, apply the horizon pitch after lookAt, or use setViewOffset to shift the frame without rotating (keeps verticals straight).

### Agent Brief
> Frame gameplay with the hero on a third and ~2/3 lead room in their facing direction, horizon on a third; planimetric (frontal, symmetric) framing only for menus and story plates.
