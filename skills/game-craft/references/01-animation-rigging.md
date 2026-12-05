# Animation & Rigging (10 Techniques)

> How bodies move, plant, overlap and hold poses.

## Index

| # | ID | Technique | 12-Frame Sheet | Reads as | Fails as |
| --- | --- | --- | --- | --- | --- |
| 01 | `ik-foot-locking` | [Inverse Kinematics & Foot Locking](#ik-foot-locking) | [Sheet](../assets/sheets/ik-foot-locking.png) | Feet plant on every step and stay pinned under weight | Floating feet, toes clipping into steps, skating soles |
| 02 | `smear-frames` | [Smear Frames & Motion Arcs](#smear-frames) | [Sheet](../assets/sheets/smear-frames.png) | One fast, directional stroke that follows a clean arc | Strobing doubles and pops between distant poses |
| 03 | `anticipation-overshoot` | [Anticipation, Overshoot & Settle](#anticipation-overshoot) | [Sheet](../assets/sheets/anticipation-overshoot.png) | Wind-up, fast commit, 5–10 % overshoot, one settle | Constant-speed starts and dead stops; robotic UI |
| 04 | `spring-follow-through` | [Second-Order Springs & Follow-Through](#spring-follow-through) | [Sheet](../assets/sheets/spring-follow-through.png) | Parts keep moving a beat after the body stops, then settle | Everything stops at once, or wobbles forever |
| 05 | `squash-stretch-volume` | [Volume-Preserving Squash & Stretch](#squash-stretch-volume) | [Sheet](../assets/sheets/squash-stretch-volume.png) | Rubbery stretch in flight, squash on contact, constant mass | A balloon inflating and deflating, or a rigid coin |
| 06 | `stepped-on-twos` | [Stepped Keys / Animating on 2s](#stepped-on-twos) | [Sheet](../assets/sheets/stepped-on-twos.png) | Crisp poses that snap, against a smooth camera | Floaty tween mush, or a whole game that just looks laggy |
| 07 | `root-motion-additive` | [Root Motion & Additive Masked Layers](#root-motion-additive) | [Sheet](../assets/sheets/root-motion-additive.png) | Legs keep their stride while the torso reacts on top | Legs freeze mid-step and skate whenever the upper body acts |
| 08 | `blend-shapes-lookat` | [Blend Shapes & Procedural Look-At](#blend-shapes-lookat) | [Sheet](../assets/sheets/blend-shapes-lookat.png) | Eyes track, blink irregularly, expressions blend smoothly | Mannequin stare, frozen mouth, eyes clipping |
| 09 | `motion-matching-inertialization` | [Motion Matching & Inertialization](#motion-matching-inertialization) | [Sheet](../assets/sheets/motion-matching-inertialization.png) | Instant response with no visible pop or mushy blend | One-frame pops, or floaty slides from long crossfades |
| 10 | `line-of-action` | [Line of Action & Contrapposto](#line-of-action) | [Sheet](../assets/sheets/line-of-action.png) | One readable curve, opposed hips and shoulders, weight on one leg | Stiff verticals, symmetric limbs, weight dead centre |

---

<a id="ik-foot-locking"></a>
## 01. Inverse Kinematics & Foot Locking

- **ID:** `ik-foot-locking` · **Aliases:** Two-bone IK · foot planting
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=ik-foot-locking
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/ik-foot-locking.png`
- **Core idea:** Solve the leg backwards from where the foot must land, then pin the foot while it carries weight. Feet meet stairs and slopes instead of floating above them or sinking in.
- **Symptoms fixed:** `floating`, `skating`, `sliding`, `clipping`, `foot sliding`, `feet in ground`, `stairs`, `hovering`
- **Reads as:** Feet plant on every step and stay pinned under weight
- **Fails as:** Floating feet, toes clipping into steps, skating soles
- **Verification check:** Foot world position drifts < 1 cm during stance; no sole-to-ground gap > 2 cm on a stair capture.
- **12-frame inspection cue:** Contact sheet of a 12-step stair climb: frames 1-4 (IK off) show sole-to-step gaps or toes sunk into risers and feet sliding during stance; frames 5-12 show soles flush to each tread and the planted foot pixel-still while the body passes over. Pass: planted-foot world drift < 1 cm across stance frames and no sole-to-ground gap > 2 cm.

![Inverse Kinematics & Foot Locking — 12-frame before/after sheet](../assets/sheets/ik-foot-locking.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `IK weight blend time` | 60-120 ms | Shorter pops, longer lets the foot slide before it locks |
| `Contact threshold` | 0.4-0.6 of curve | Hysteresis around 0.5 prevents flicker at heel-strike |
| `Ray start height` | 0.3-0.6 m above foot | Must clear the highest step you can stand on |
| `Pelvis drop limit` | 0.15-0.35 m | Beyond this the crouch reads as a different pose |

### Unity (URP 6)

**Packages / APIs:** `com.unity.animation.rigging@1.3`, `UnityEngine.Animations.Rigging.TwoBoneIKConstraint`, `RigBuilder`

- Add RigBuilder to the Animator root, a child Rig, and one TwoBoneIKConstraint per leg (root = thigh, mid = calf, tip = foot, target + hint transforms).
- Author a float curve 'LFootContact' / 'RFootContact' on each locomotion clip (1 = planted) and expose it as an Animator parameter of the same name.
- Each frame raycast from above the foot; on contact rising edge store the world plant point, keep the IK target there while contact > 0.5, ease weight over 80 ms.
- Lower the hips by the larger of the two foot drops (pelvis offset) so the higher leg does not hyper-extend.

```csharp
using UnityEngine;
using UnityEngine.Animations.Rigging;
public class FootLock : MonoBehaviour {
  public Animator anim; public TwoBoneIKConstraint ik; public Transform foot;
  public string contactParam = "LFootContact"; public LayerMask ground; public float footHeight = 0.08f;
  Vector3 plant; bool planted;
  void Update() {
    bool contact = anim.GetFloat(contactParam) > 0.5f;
    if (contact && !planted && Physics.Raycast(foot.position + Vector3.up * 0.5f, Vector3.down, out var hit, 1.2f, ground)) {
      plant = hit.point + hit.normal * footHeight; planted = true;
    } else if (!contact) planted = false;
    if (planted) ik.data.target.position = plant;               // Transform is a reference: OK through the struct copy
    ik.weight = Mathf.MoveTowards(ik.weight, planted ? 1f : 0f, Time.deltaTime / 0.08f);
  }
}
```

> **URP / Mobile trap:** ik.data is a struct property: ik.data.targetPositionWeight = 1 silently writes to a copy. Copy, modify, assign back (var d = ik.data; d.hint = h; ik.data = d) and call RigBuilder.Build() if you swap transforms at runtime. Also keep Animator Culling Mode on Always Animate for IK-critical actors or the rig freezes off-screen.

### Three.js (r170+ / WebGL2)

**APIs:** `SkinnedMesh`, `Skeleton.bones`, `CCDIKSolver (three/addons/animation/CCDIKSolver.js)`, `Raycaster`, `AnimationMixer`

- Add an extra target Bone to the skeleton per foot (CCDIKSolver reads ik.target as a bone index, not an Object3D).
- Build one IK entry per leg: effector = foot bone, links = [calf (knee limited to one axis), thigh], iteration 4-8.
- After mixer.update(dt): raycast down from the foot, latch the plant point while the contact curve is on, write it into the target bone (in its parent space), then solver.update(blend).

```ts
import { CCDIKSolver } from 'three/addons/animation/CCDIKSolver.js';
import { Raycaster, Vector3 } from 'three';
const ik = new CCDIKSolver(skinned, [{
  target: L_TARGET, effector: L_FOOT, iteration: 6, blendFactor: 1,
  links: [{ index: L_CALF, rotationMin: new Vector3(-2.6, 0, 0), rotationMax: new Vector3(0, 0, 0) }, { index: L_THIGH }],
}]);
const ray = new Raycaster(), down = new Vector3(0, -1, 0), plant = new Vector3(), p = new Vector3();
let planted = false;
function solveFeet(dt: number, contact: number) {
  mixer.update(dt); skinned.updateMatrixWorld(true);
  bones[L_FOOT].getWorldPosition(p); ray.set(p.clone().add(new Vector3(0, 0.5, 0)), down);
  const hit = ray.intersectObject(ground, false)[0];
  if (contact > 0.5 && !planted && hit) { plant.copy(hit.point).y += FOOT_H; planted = true; } else if (contact <= 0.5) planted = false;
  const tgt = bones[L_TARGET]; tgt.position.copy(tgt.parent!.worldToLocal(planted ? plant.clone() : p.clone()));
  ik.iks[0].blendFactor = planted ? 1 : 0; tgt.updateMatrixWorld(); ik.update();
}
```

> **WebGL / Mobile trap:** CCDIKSolver reads target.matrixWorld without recomputing it: call updateMatrixWorld on the target bone after moving it, and update the solver after mixer.update() or the animation overwrites the solve. Hard-switching blendFactor pops; lerp it over ~80 ms in production.

### Agent Brief
> Add two-bone IK foot placement with stance locking: raycast each foot to the ground, pin it in world space while its contact curve is on, lower the pelvis by the bigger drop, blend IK weight in/out over 80 ms.

---

<a id="smear-frames"></a>
## 02. Smear Frames & Motion Arcs

- **ID:** `smear-frames` · **Aliases:** Smears · multiples · drybrush
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=smear-frames
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/smear-frames.png`
- **Core idea:** On fast moves, draw one stretched, streaky frame along the motion arc instead of a crisp object in two far-apart places. The eye reads one fast stroke, not a strobe.
- **Symptoms fixed:** `strobing`, `stutter`, `choppy`, `flicker`, `teleport`, `too fast`, `doubled`
- **Reads as:** One fast, directional stroke that follows a clean arc
- **Fails as:** Strobing doubles and pops between distant poses
- **Verification check:** Frame-step the swing: no frame shows the weapon in two places more than its own width apart without a smear between.
- **12-frame inspection cue:** 12-frame step through a fast sword swing: frames 1-4 show the blade at two distant positions with empty gaps (strobing); frames 5-12 show a single tapered streak bridging each gap along a curved arc, clean mesh on slow frames. Pass: 0 frames with two blade images more than 1 blade-width apart without a smear between them; smear present on ≥ 1 frame of every swing faster than 1 body length/frame.

![Smear Frames & Motion Arcs — 12-frame before/after sheet](../assets/sheets/smear-frames.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Speed threshold` | ≥ 1 object width per frame | Below it the mesh reads fine without smear |
| `Smear amount` | 0.6-1.0 of previous-frame offset | > 1 overshoots behind the arc and looks like a lag ghost |
| `Frames smeared` | 1-2 | More reads as motion blur, not a drawn smear |
| `Tail noise` | 0.3-0.5 variation | Breaks the CG-clean wedge into a painted streak |

### Unity (URP 6)

**Packages / APIs:** `com.unity.render-pipelines.universal`, `com.unity.shadergraph`

- Track the weapon's world position each frame in C# and push _PrevPos / _Velocity to its renderer via MaterialPropertyBlock.
- In the vertex stage, for vertices whose normal faces away from velocity (dot(N, v) < 0), lerp them back toward the previous-frame position scaled by a smear amount.
- Fade the smear in only above a speed threshold (~1 body length/frame) and taper with a noise mask for a drybrush tail.

```hlsl
// URP HLSL vertex function (custom pass or Shader Graph Custom Function node, Object/World space)
float3 _PrevPosWS; float3 _VelocityWS; float _Smear; float _SpeedMin;
void Smear_float(float3 positionWS, float3 normalWS, float noise, out float3 outWS)
{
    float speed = length(_VelocityWS);
    float3 dir = speed > 1e-4 ? _VelocityWS / speed : 0;
    float behind = saturate(-dot(normalWS, dir));              // only trailing side stretches
    float amount = saturate((speed - _SpeedMin) / _SpeedMin);  // fade in above threshold
    float3 back = (_PrevPosWS - positionWS) * _Smear * behind * amount;
    outWS = positionWS + back * lerp(0.6, 1.0, noise);         // ragged drybrush tail
}
```

> **URP / Mobile trap:** Bounds: displaced vertices leave the renderer's AABB, so the smeared tail gets frustum-culled at screen edges; enlarge Renderer.bounds (or localBounds) along the swing. Feeding velocity through a MaterialPropertyBlock breaks the SRP Batcher for that renderer; on mobile keep the smear to the 1-2 hero weapons.

### Three.js (r170+ / WebGL2)

**APIs:** `Material.onBeforeCompile`, `WebGLProgramParametersWithUniforms`, `Object3D.getWorldPosition`, `Material.customProgramCacheKey`

- Keep last frame's world position of the weapon root; velocity = cur - prev each frame.
- Inject uniforms uPrev / uVel in onBeforeCompile and displace trailing vertices in the begin_vertex chunk.
- Zero the effect below a speed threshold so idle frames render the clean mesh.

```ts
const u = { uPrev: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uSmear: { value: 0.9 } };
mat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, u);
  s.vertexShader = 'uniform vec3 uPrev; uniform vec3 uVel; uniform float uSmear;\n' + s.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
    vec3 wn = normalize(mat3(modelMatrix) * objectNormal);
    float sp = length(uVel); vec3 d = sp > 1e-4 ? uVel / sp : vec3(0.0);
    float behind = clamp(-dot(wn, d), 0.0, 1.0) * smoothstep(0.05, 0.2, sp);
    wp += (uPrev - wp) * uSmear * behind;
    transformed = (inverse(modelMatrix) * vec4(wp, 1.0)).xyz;`);
};
mat.customProgramCacheKey = () => 'smear-v1';
```

> **WebGL / Mobile trap:** inverse() per vertex is fine on desktop but costly on low-end mobile GPUs: pass a uModelInv uniform from JS instead. Always set customProgramCacheKey or every patched material variant shares/clobbers one program; and frustumCulled may hide the tail at screen edges.

### Agent Brief
> On swings faster than ~1 body length per frame, add a 1–2 frame smear: stretch the mesh along its motion arc toward the previous position with a tapered, drybrush-streaked tail. Keep arcs curved, never straight.

---

<a id="anticipation-overshoot"></a>
## 03. Anticipation, Overshoot & Settle

- **ID:** `anticipation-overshoot` · **Aliases:** Wind-up · weighted easing
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=anticipation-overshoot
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/anticipation-overshoot.png`
- **Core idea:** Move a little backwards before the main move, pass the target by 5–10 %, then settle in one or two shrinking swings. Same duration as linear, but it reads as weight and intent.
- **Symptoms fixed:** `robotic`, `linear`, `stiff`, `mechanical`, `lifeless`, `dead stop`, `cheap ui`
- **Reads as:** Wind-up, fast commit, 5–10 % overshoot, one settle
- **Fails as:** Constant-speed starts and dead stops; robotic UI
- **Verification check:** Velocity from frame positions shows a negative dip, a peak past the target and settle within 2 swings.
- **12-frame inspection cue:** Track the element's x per frame across 12 frames: frames 1-4 (linear) show constant spacing and a dead stop; frames 5-12 show a small reverse step, wide middle spacing, a frame past the target and one smaller return. Pass: velocity trace has a negative dip, peak position overshoots target by 5-10 %, settles within 2 swings.

![Anticipation, Overshoot & Settle — 12-frame before/after sheet](../assets/sheets/anticipation-overshoot.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Counter-move distance` | 3-7 % of travel | Readable intent without looking like a mistake |
| `Overshoot` | 5-10 % past target | Weight without rubber |
| `Damping ratio ζ` | 0.45-0.65 | < 0.4 wobbles forever, > 0.8 is dead |
| `UI pop duration` | 180-260 ms | Feels instant yet shows the curve |

### Unity (URP 6)

**Packages / APIs:** `DOTween (Demigiant, Asset Store/OpenUPM)`, `UnityEngine.AnimationCurve`

- Split every 'move to target' into wind-up (≤ 7 % reverse, 2-4 frames), commit, overshoot and settle.
- Use a DOTween Sequence: small reverse with Ease.InQuad, then the main move with Ease.OutBack (overshoot 1.2-1.7).
- Pick durations by weight (UI 180-260 ms, heavy 400-600 ms) and drive them from one token table, never per-call magic numbers.

```csharp
using DG.Tweening;
using UnityEngine;
public static class Weighted {
  public static Sequence PopTo(RectTransform rt, Vector2 target, float dur = 0.24f) {
    Vector2 start = rt.anchoredPosition;
    Vector2 windup = start - (target - start) * 0.07f;          // ≤ 7 % counter-move
    return DOTween.Sequence()
      .Append(rt.DOAnchorPos(windup, dur * 0.25f).SetEase(Ease.InQuad))
      .Append(rt.DOAnchorPos(target, dur * 0.75f).SetEase(Ease.OutBack, 1.5f))
      .SetUpdate(true)                                         // UI ignores timeScale/hitstop
      .SetLink(rt.gameObject);                                 // auto-kill with the object
  }
}
```

> **URP / Mobile trap:** Without SetLink (or killing on disable) pooled UI objects keep running tweens after being recycled and jump on reuse. Ease.OutBack's overshoot parameter is in 'amplitude' units: 1.70158 ≈ 10 % overshoot; values above ~2.5 look rubbery on 55+ players' arm-length screens.

### Three.js (r170+ / WebGL2)

**APIs:** `gsap.timeline`, `back.out(1.6)`, `Timer (three r179+, Clock deprecated since r183)`, `custom damped spring`

- For one-shot UI/props use a GSAP timeline: power2.in counter-move then back.out to the target.
- For interruptible motion integrate an underdamped spring (ζ ≈ 0.5-0.6) toward the target each frame.
- Clamp dt (≤ 1/30 s) so background-tab resumes don't explode the spring.

```ts
import { Timer, Vector3 } from 'three';
const timer = new Timer(); timer.connect(document);        // Page Visibility aware
const x = new Vector3(), v = new Vector3(), tmp = new Vector3();
const f = 3.2, zeta = 0.55;                                  // Hz, damping ratio
const w = 2 * Math.PI * f;
function springTo(target: Vector3) {
  timer.update();
  const dt = Math.min(timer.getDelta(), 1 / 30);
  // semi-implicit Euler: a = w²(target - x) - 2ζw·v
  tmp.subVectors(target, x).multiplyScalar(w * w).addScaledVector(v, -2 * zeta * w);
  v.addScaledVector(tmp, dt);
  x.addScaledVector(v, dt);
  mesh.position.copy(x);
}
```

> **WebGL / Mobile trap:** THREE.Clock is deprecated since r183 (core/Clock.js marks it @deprecated); use THREE.Timer with timer.update() once per frame. Explicit Euler with large f·dt (> ~0.3) goes unstable on 30 fps phones: sub-step or clamp dt.

### Agent Brief
> Replace linear tweens with weighted curves: 2–4 frames of counter-move (≤ 7 % distance), fast commit, 5–10 % overshoot, settle in ≤ 2 swings. Durations by weight: UI pop 180–260 ms, heavy object 400–600 ms.

---

<a id="spring-follow-through"></a>
## 04. Second-Order Springs & Follow-Through

- **ID:** `spring-follow-through` · **Aliases:** Jiggle chains · f / ζ / r
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=spring-follow-through
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/spring-follow-through.png`
- **Core idea:** Drive ears, capes, antennas and UI with a spring defined by frequency, damping and response. They lag, overshoot and settle on their own after the body stops.
- **Symptoms fixed:** `rigid`, `stiff`, `wobbly`, `jelly`, `floppy`, `no follow through`, `glued on`
- **Reads as:** Parts keep moving a beat after the body stops, then settle
- **Fails as:** Everything stops at once, or wobbles forever
- **Verification check:** After the root stops, chain tips keep moving 150–400 ms and overshoot < 30 %.
- **12-frame inspection cue:** Fling then stop the character: frames 1-4 show ears/scarf stopping on the same frame as the body (glued); frames 5-12 show tips continuing past, swinging back once and settling. Pass: tips keep moving 150-400 ms after root stops, peak overshoot < 30 %, no oscillation after 600 ms.

![Second-Order Springs & Follow-Through — 12-frame before/after sheet](../assets/sheets/spring-follow-through.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Frequency f` | 1.5-4 Hz | Ears/scarf ~2 Hz, antenna ~3.5 Hz |
| `Damping ζ` | 0.3-0.7 | < 0.3 jelly, > 0.8 no follow-through |
| `Response r` | -0.5 to 2 | > 1 overshoots on start, < 0 anticipates |
| `Settle time` | 150-400 ms | Visible lag but done before next action |

### Unity (URP 6)

**Packages / APIs:** `com.unity.animation.rigging@1.3 (DampedTransform)`, `Unity.Mathematics (optional)`

- For ears/cape/antenna chains add a SecondOrderDynamics per bone (t3ssel8r f/ζ/r formulation) updated in LateUpdate after the Animator.
- Feed the animated pose as the target and write the spring result back to the bone.
- Clamp k2 for stability: k2 ≥ max(dt²/2 + dt·k1/2, dt·k1).

```csharp
using UnityEngine;
public class SecondOrder {
  float k1, k2, k3; Vector3 xp, y, yd;
  public SecondOrder(float f, float z, float r, Vector3 x0) {
    k1 = z / (Mathf.PI * f); k2 = 1f / ((2f * Mathf.PI * f) * (2f * Mathf.PI * f)); k3 = r * z / (2f * Mathf.PI * f);
    xp = y = x0; yd = Vector3.zero;
  }
  public Vector3 Update(float dt, Vector3 x) {
    if (dt <= 0f) return y;
    Vector3 xd = (x - xp) / dt; xp = x;
    float k2s = Mathf.Max(k2, dt * dt / 2f + dt * k1 / 2f, dt * k1);   // stability clamp
    y += dt * yd;
    yd += dt * (x + k3 * xd - y - k1 * yd) / k2s;
    return y;
  }
}
```

> **URP / Mobile trap:** Run it in LateUpdate (after the Animator and Animation Rigging) or the Animator overwrites the bone every frame. With Time.timeScale = 0 during hitstop dt is 0: guard it, or the xd division produces NaN and the bone vanishes.

### Three.js (r170+ / WebGL2)

**APIs:** `Bone.quaternion`, `Quaternion.slerp`, `AnimationMixer.update`, `Timer`

- After mixer.update(dt) read each chain bone's animated world position as the spring target.
- Integrate a second-order system per bone, then aim the bone toward the lagged child position.
- Clamp dt and k2 exactly as on the Unity side.

```ts
class SecondOrder {
  k1: number; k2: number; k3: number; xp: THREE.Vector3; y: THREE.Vector3; yd = new THREE.Vector3();
  constructor(f: number, z: number, r: number, x0: THREE.Vector3) {
    const w = 2 * Math.PI * f; this.k1 = z / (Math.PI * f); this.k2 = 1 / (w * w); this.k3 = r * z / w;
    this.xp = x0.clone(); this.y = x0.clone();
  }
  update(dt: number, x: THREE.Vector3) {
    if (dt <= 0) return this.y;
    const xd = x.clone().sub(this.xp).divideScalar(dt); this.xp.copy(x);
    const k2 = Math.max(this.k2, dt * dt / 2 + dt * this.k1 / 2, dt * this.k1);
    this.y.addScaledVector(this.yd, dt);
    const acc = x.clone().addScaledVector(xd, this.k3).sub(this.y).addScaledVector(this.yd, -this.k1).divideScalar(k2);
    this.yd.addScaledVector(acc, dt);
    return this.y;
  }
}
```

> **WebGL / Mobile trap:** The clone() calls allocate per bone per frame; in a 30-bone crowd that is GC stutter on mobile Safari. Preallocate scratch vectors. Apply results after mixer.update and before renderer.render, then bone.updateMatrixWorld().

### Agent Brief
> Add second-order spring follow-through to ears, cape and hair bones (f ≈ 2 Hz, ζ ≈ 0.35, r = 0), one system per joint in LateUpdate, constrained to segment length so chains never stretch.

---

<a id="squash-stretch-volume"></a>
## 05. Volume-Preserving Squash & Stretch

- **ID:** `squash-stretch-volume` · **Aliases:** scaleX × scaleY = 1
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=squash-stretch-volume
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/squash-stretch-volume.png`
- **Core idea:** Stretch along the direction of travel and squash on impact, but always shrink the other axis by the same factor. The ball deforms like rubber instead of inflating.
- **Symptoms fixed:** `rubbery`, `inflating`, `rigid`, `no impact`, `balloon`, `mass changes`, `stiff bounce`
- **Reads as:** Rubbery stretch in flight, squash on contact, constant mass
- **Fails as:** A balloon inflating and deflating, or a rigid coin
- **Verification check:** Product of axis scales stays within 1.00 ± 0.02 every frame.
- **12-frame inspection cue:** Bounce cycle across 12 frames: frames 1-4 (scale only Y) show the ball growing/shrinking in volume; frames 5-12 show it thin while fast, wide on contact, and the base staying on the ground during squash. Pass: product of the three axis scales stays 1.00 ± 0.02 on every frame and contact point does not lift.

![Volume-Preserving Squash & Stretch — 12-frame before/after sheet](../assets/sheets/squash-stretch-volume.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Stretch gain k` | 0.03-0.08 per m/s | Readable at speed without spaghetti |
| `Max stretch` | 1.2-1.4 | Above 1.5 reads as a different shape |
| `Landing squash` | 0.7-0.85 | Weight without pancaking |
| `Recovery rate` | 10-18 /s | ~100-200 ms back to neutral |

### Unity (URP 6)

**Packages / APIs:** `UnityEngine.Transform`, `Rigidbody.linearVelocity (Unity 6 rename of velocity)`

- Hierarchy: Root (physics) → Orient (rotated to velocity) → Squash (pivot at contact point) → Mesh.
- Each frame set s = 1 + k·|v|, clamp, and scale (1/√s, s, 1/√s) so the product stays 1.
- On landing, drive s below 1 briefly with a spring for the squash, then release.

```csharp
using UnityEngine;
public class VolumeSquash : MonoBehaviour {
  public Rigidbody body; public Transform orient, squash;
  public float k = 0.06f, maxStretch = 1.35f, minSquash = 0.7f;
  float impact;                                             // set negative on landing
  void OnCollisionEnter(Collision c) { impact = -Mathf.Clamp(c.relativeVelocity.magnitude * 0.04f, 0f, 0.3f); }
  void LateUpdate() {
    Vector3 v = body.linearVelocity;                         // Unity 6: velocity is obsolete
    if (v.sqrMagnitude > 0.01f) orient.rotation = Quaternion.FromToRotation(Vector3.up, v.normalized);
    impact = Mathf.Lerp(impact, 0f, 1f - Mathf.Exp(-14f * Time.deltaTime));
    float s = Mathf.Clamp(1f + k * v.magnitude + impact, minSquash, maxStretch);
    float side = 1f / Mathf.Sqrt(s);                          // volume: side·s·side = 1
    squash.localScale = new Vector3(side, s, side);
  }
}
```

> **URP / Mobile trap:** Never scale the GameObject that owns the Collider/Rigidbody: non-uniform runtime scale on a parent of colliders forces PhysX to rebake shapes and breaks contacts. Scale a visual-only child. Also Rigidbody.velocity is obsolete in Unity 6 (use linearVelocity).

### Three.js (r170+ / WebGL2)

**APIs:** `Object3D.quaternion.setFromUnitVectors`, `Object3D.scale`, `Group (pivot nodes)`

- Nest: body → orient (aligned to velocity) → pivot (origin at the base) → mesh.
- Compute s from speed, apply (side, s, side) with side = 1/√s.
- On impact inject a negative offset that decays exponentially.

```ts
import { Vector3 } from 'three';
const UP = new Vector3(0, 1, 0), dir = new Vector3();
let impact = 0;
export function onLand(speed: number) { impact = -Math.min(speed * 0.04, 0.3); }
export function squashUpdate(vel: Vector3, dt: number) {
  const speed = vel.length();
  if (speed > 0.1) orient.quaternion.setFromUnitVectors(UP, dir.copy(vel).divideScalar(speed));
  impact *= Math.exp(-14 * dt);
  const s = THREE.MathUtils.clamp(1 + 0.06 * speed + impact, 0.7, 1.35);
  const side = 1 / Math.sqrt(s);
  pivot.scale.set(side, s, side);
}
```

> **WebGL / Mobile trap:** setFromUnitVectors(UP, v) is singular when v points straight down (antiparallel): three handles it, but the roll axis snaps, so the mesh spins on a vertical drop. For round characters, skip orientation when |v.y|/speed > 0.98 and squash on the world Y axis.

### Agent Brief
> Add velocity-aligned squash & stretch that preserves volume (3D: s·(1/√s)² = 1), stretch ≤ 1.35 in flight, a 1–2 frame squash ≥ 0.6 on landing, pivot at the contact point.

---

<a id="stepped-on-twos"></a>
## 06. Stepped Keys / Animating on 2s

- **ID:** `stepped-on-twos` · **Aliases:** Holds · on twos · Spider-Verse look
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=stepped-on-twos
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/stepped-on-twos.png`
- **Core idea:** Hold each character pose for two frames while the camera and effects still move every frame. Motion gets a snappy, hand-drawn bite instead of floaty interpolation.
- **Symptoms fixed:** `floaty`, `mushy`, `too smooth`, `lacks punch`, `laggy`, `choppy`, `weightless`
- **Reads as:** Crisp poses that snap, against a smooth camera
- **Fails as:** Floaty tween mush, or a whole game that just looks laggy
- **Verification check:** Frame-step: character pose changes every 2nd frame; camera moves every frame.
- **12-frame inspection cue:** Frame-step 12 frames with the camera panning: frames 1-4 show the pose changing every frame (smooth CG); frames 5-12 show identical pose pairs (5=6, 7=8 …) while background parallax moves every frame. Pass: character pose hash changes on exactly every 2nd frame (100 % of pairs identical); camera transform changes on 12/12 frames.

![Stepped Keys / Animating on 2s — 12-frame before/after sheet](../assets/sheets/stepped-on-twos.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Hold` | 2-3 frames (at 24-30 fps base) or 1/12 s | Classic stylised cadence |
| `Camera rate` | every frame | Stepped camera causes nausea |
| `VFX rate` | every frame or on 2s for hand-drawn FX | Mixed cadence must be intentional |

### Unity (URP 6)

**Packages / APIs:** `UnityEngine.Animator`, `Animator.Update(float)`

- Set animator.speed = 0 (or disable automatic evaluation) and accumulate deltaTime yourself.
- Every second rendered frame call animator.Update(accumulated) once, then reset the accumulator.
- Leave camera, VFX and UI on the normal Update so only the character pose steps.

```csharp
using UnityEngine;
[RequireComponent(typeof(Animator))]
public class OnTwos : MonoBehaviour {
  public int hold = 2;                         // 2 = on twos, 3 = on threes
  Animator anim; float acc; int frame;
  void Awake() { anim = GetComponent<Animator>(); anim.enabled = false; }   // we drive it
  void Update() {
    acc += Time.deltaTime;
    if (++frame % hold != 0) return;
    anim.Update(acc);                          // evaluate the accumulated time once
    acc = 0f;
  }
}
```

> **URP / Mobile trap:** Manual Animator.Update applies root motion only on stepped frames, so a root-motion character visibly judders forward in 2-frame jumps (the Scripting API warns manual updates 'might not work well with the physics engine'). Move the root from your controller every frame and step only the pose; Animation Rigging constraints step with the pose too. Don't use animator.speed = 0 + Update(dt): speed multiplies dt, so nothing advances.

### Three.js (r170+ / WebGL2)

**APIs:** `AnimationMixer.update`, `Timer`, `Clock (deprecated r183)`

- Accumulate dt every frame; call mixer.update(acc) only on even frames.
- Keep camera controls, particles and the world on every frame.
- Gate by frame count, not time, so the cadence is exactly 2 at any refresh rate (or by 1/12 s for true 12 fps).

```ts
import { AnimationMixer, Timer } from 'three';
const mixer = new AnimationMixer(character);
const timer = new Timer(); timer.connect(document);
let acc = 0, frame = 0; const HOLD = 2;
renderer.setAnimationLoop(() => {
  timer.update(); const dt = timer.getDelta();
  acc += dt;
  if (++frame % HOLD === 0) { mixer.update(acc); acc = 0; }   // pose steps
  controls.update(dt);                                         // camera stays smooth
  particles.update(dt);
  renderer.render(scene, camera);
});
```

> **WebGL / Mobile trap:** On 120 Hz ProMotion iPads 'every second frame' is 60 fps, not 12/24 — the stylisation vanishes. If the target is a 12/24 fps look, step on a fixed wall-clock interval (acc ≥ 1/12) instead of frame parity.

### Agent Brief
> Put character animation on 2s (12 fps holds) while camera, VFX and UI stay at 60 fps; allow per-move overrides to 1s for fast actions.

---

<a id="root-motion-additive"></a>
## 07. Root Motion & Additive Masked Layers

- **ID:** `root-motion-additive` · **Aliases:** Avatar mask · upper-body layer
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=root-motion-additive
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/root-motion-additive.png`
- **Core idea:** Let the walk cycle move the root so feet never slide, and layer a recoil on the upper body only, added on top. The legs keep walking while the torso kicks back.
- **Symptoms fixed:** `skating`, `sliding`, `legs freeze`, `ice skating`, `foot sliding`, `recoil`
- **Reads as:** Legs keep their stride while the torso reacts on top
- **Fails as:** Legs freeze mid-step and skate whenever the upper body acts
- **Verification check:** During a recoil while walking, foot contacts drift < 1 cm.
- **12-frame inspection cue:** 12-frame capture firing while walking: frames 1-4 (override layer) show legs freezing into the shoot pose and feet skating; frames 5-12 show the walk cycle continuing below with the torso kicking back and recovering. Pass: foot contact drift < 1 cm during recoil frames and walk phase continuous.

![Root Motion & Additive Masked Layers — 12-frame before/after sheet](../assets/sheets/root-motion-additive.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Additive layer weight` | 0.7-1.0 | Full weight keeps recoil punchy |
| `Mask` | spine1→hands only | Legs/root in the mask breaks foot planting |
| `Recoil length` | 150-300 ms | Longer competes with the next shot |
| `Reference frame` | 0 | First frame must equal the neutral pose |

### Unity (URP 6)

**Packages / APIs:** `UnityEngine.Animator`, `AvatarMask`, `Animator layers (Additive blending)`

- Base layer: locomotion with Apply Root Motion on; feed motion to a CharacterController in OnAnimatorMove.
- Layer 2: Blending = Additive, Avatar Mask = spine + arms, weight 1; author recoil as delta from its first frame (Additive Reference Pose in the clip import).
- Trigger the additive state from code; base locomotion keeps planting feet underneath.

```csharp
using UnityEngine;
[RequireComponent(typeof(Animator), typeof(CharacterController))]
public class RootMotionDriver : MonoBehaviour {
  Animator anim; CharacterController cc; float vy;
  static readonly int Recoil = Animator.StringToHash("Recoil");
  void Awake() { anim = GetComponent<Animator>(); cc = GetComponent<CharacterController>(); anim.applyRootMotion = true; }
  void OnAnimatorMove() {                       // replaces automatic root motion
    vy = cc.isGrounded ? -1f : vy + Physics.gravity.y * Time.deltaTime;
    Vector3 d = anim.deltaPosition; d.y = vy * Time.deltaTime;
    cc.Move(d);
    transform.rotation *= anim.deltaRotation;
  }
  public void Fire() { anim.SetTrigger(Recoil); }   // state lives on the Additive, spine/arms-masked layer
}
```

> **URP / Mobile trap:** An additive clip without a correct reference pose adds its absolute pose on top (double rotation, character folds over). Set 'Additive Reference Pose' in the clip's import settings, and make sure the mask excludes the root/legs or the recoil injects root motion and the feet skate.

### Three.js (r170+ / WebGL2)

**APIs:** `AnimationUtils.makeClipAdditive`, `AnimationUtils.subclip`, `AdditiveAnimationBlendMode`, `AnimationMixer.clipAction(clip, root, blendMode)`

- Clone the recoil clip, keep only spine/arm tracks, then makeClipAdditive (it mutates the clip in place).
- Play it on a second action (blendMode Additive) over the locomotion action.
- For root motion, strip the hip track's XZ from the clip and apply it to the character object yourself.

```ts
import { AnimationUtils, AdditiveAnimationBlendMode, LoopOnce } from 'three';
const UPPER = /^(Spine|Spine1|Spine2|Neck|Head|.*Shoulder|.*Arm|.*ForeArm|.*Hand)/;
const recoil = recoilSrc.clone();
recoil.tracks = recoil.tracks.filter((t) => UPPER.test(t.name.split('.')[0]));
AnimationUtils.makeClipAdditive(recoil, 0);          // in place; ref = frame 0
const walk = mixer.clipAction(walkClip).play();
const shot = mixer.clipAction(recoil, undefined, AdditiveAnimationBlendMode);
shot.setLoop(LoopOnce, 1); shot.clampWhenFinished = false;
export function fire() { shot.reset().setEffectiveWeight(1).play(); }
// root motion: read hips XZ delta each frame, add to character.position, then zero hips.position.x/z
```

> **WebGL / Mobile trap:** makeClipAdditive mutates and returns the same clip object (it sets clip.blendMode = AdditiveAnimationBlendMode); calling it on a clip that is also used as a normal action corrupts both. Always clone() first. Track names from Mixamo carry a 'mixamorig' prefix: match on suffix.

### Agent Brief
> Split animation into a root-motion locomotion base layer and an additive upper-body layer (spine, chest, arms mask) for recoil, hit and wave; no full-body overrides during movement.

---

<a id="blend-shapes-lookat"></a>
## 08. Blend Shapes & Procedural Look-At

- **ID:** `blend-shapes-lookat` · **Aliases:** Morph targets · eye tracking · blinks
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=blend-shapes-lookat
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/blend-shapes-lookat.png`
- **Core idea:** Mix sculpted face shapes by weight for expressions, and aim eyes and head at what matters with springy, clamped look-at plus blinks every 2–5 s. A static face becomes a character.
- **Symptoms fixed:** `dead eyes`, `mannequin`, `static face`, `creepy`, `lifeless`, `stare`, `uncanny`
- **Reads as:** Eyes track, blink irregularly, expressions blend smoothly
- **Fails as:** Mannequin stare, frozen mouth, eyes clipping
- **Verification check:** 10 s capture: ≥ 2 blinks, ≥ 1 gaze change, no eye-white clipping.
- **12-frame inspection cue:** 10 s idle capture sampled to 12 frames: frames 1-4 show a frozen stare (no blinks, no gaze shift); frames 5-12 show at least one closed-eye frame and a head/eye turn toward a new target, eyes leading head. Pass: ≥ 2 blinks and ≥ 1 gaze change in 10 s; no eye-white/lid clipping and neck rotation ≤ 25°.

![Blend Shapes & Procedural Look-At — 12-frame before/after sheet](../assets/sheets/blend-shapes-lookat.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Blink interval` | 2-5 s random | Regular blinks read robotic |
| `Blink close/hold/open` | 60 / 40 / 100 ms | Fast close, slower open |
| `Head aim weight` | 0.5-0.7 (eyes 1.0) | Eyes lead, head follows |
| `Aim clamp` | ±20-30° | Beyond this the neck breaks |

### Unity (URP 6)

**Packages / APIs:** `SkinnedMeshRenderer.SetBlendShapeWeight`, `com.unity.animation.rigging@1.3 (MultiAimConstraint)`

- Cache blend shape indices with sharedMesh.GetBlendShapeIndex(name) once.
- Head/eyes: MultiAimConstraint on head (weight 0.6) and each eye (1.0) with limits ±25°; move a single look target.
- Blink coroutine with Random.Range(2, 5) s intervals; close 60 ms, hold 40 ms, open 100 ms.

```csharp
using System.Collections;
using UnityEngine;
public class FaceLife : MonoBehaviour {
  public SkinnedMeshRenderer face; public string blinkShape = "Blink";
  int blink;
  void Start() { blink = face.sharedMesh.GetBlendShapeIndex(blinkShape); StartCoroutine(BlinkLoop()); }
  IEnumerator BlinkLoop() {
    while (true) {
      yield return new WaitForSeconds(Random.Range(2f, 5f));
      for (float t = 0; t < 0.06f; t += Time.deltaTime) { face.SetBlendShapeWeight(blink, 100f * t / 0.06f); yield return null; }
      face.SetBlendShapeWeight(blink, 100f); yield return new WaitForSeconds(0.04f);
      for (float t = 0; t < 0.1f; t += Time.deltaTime) { face.SetBlendShapeWeight(blink, 100f * (1 - t / 0.1f)); yield return null; }
      face.SetBlendShapeWeight(blink, 0f);
    }
  }
}
```

> **URP / Mobile trap:** Blend shape weights are 0-100 in Unity, not 0-1. If an Animator clip has any curve on that blend shape, it overwrites SetBlendShapeWeight every frame: write in LateUpdate or remove the curve. GetBlendShapeIndex returns -1 for a missing name (FBX exporters often prefix names).

### Three.js (r170+ / WebGL2)

**APIs:** `Mesh.morphTargetDictionary`, `Mesh.morphTargetInfluences`, `Object3D.lookAt`, `Quaternion.rotateTowards`

- Index shapes via morphTargetDictionary; drive influences 0-1.
- Spring-smooth a look target, compute the desired head quaternion, clamp to ±25° with rotateTowards from rest.
- Blink on a randomised timer with an asymmetric close/open curve.

```ts
const idx = face.morphTargetDictionary!['Blink'];
let nextBlink = 2 + Math.random() * 3, t = 0;
const rest = head.quaternion.clone(), want = new THREE.Quaternion(), m = new THREE.Matrix4();
const MAX = THREE.MathUtils.degToRad(25);
export function faceUpdate(dt: number, lookWorld: THREE.Vector3) {
  t += dt;
  const b = t - nextBlink;                                   // 0..0.2 s blink window
  face.morphTargetInfluences![idx] = b < 0 ? 0 : b < 0.06 ? b / 0.06 : b < 0.1 ? 1 : Math.max(0, 1 - (b - 0.1) / 0.1);
  if (b > 0.2) { t = 0; nextBlink = 2 + Math.random() * 3; }
  m.lookAt(lookWorld, head.getWorldPosition(new THREE.Vector3()), head.up);   // world-space aim
  want.setFromRotationMatrix(m).premultiply(head.parent!.getWorldQuaternion(new THREE.Quaternion()).invert());
  const clamped = rest.clone().rotateTowards(want, MAX);
  head.quaternion.slerp(clamped, 1 - Math.exp(-8 * dt));
}
```

> **WebGL / Mobile trap:** Object3D.lookAt points +Z for non-camera objects; most rigged heads face +Z in glTF but Mixamo/FBX heads often don't, so add a fixed offset quaternion. Morph targets on WebGL2 are packed into a data texture: > ~8 active influences per mesh costs vertex texture fetches on low-end Android.

### Agent Brief
> Add procedural face life: eye/head look-at to the nearest point of interest (spring-smoothed, eyes ±25°, head ±15°), blinks every 2–5 s (120 ms), expressions as blend shapes, not mesh swaps.

---

<a id="motion-matching-inertialization"></a>
## 09. Motion Matching & Inertialization

- **ID:** `motion-matching-inertialization` · **Aliases:** Pose database · zero-pop transitions
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=motion-matching-inertialization
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/motion-matching-inertialization.png`
- **Core idea:** Pick the next frame by searching a database for the pose and velocity closest to where you are and want to go; then hide the switch by decaying the old pose offset instead of crossfading.
- **Symptoms fixed:** `pop`, `snap`, `transition pop`, `floaty`, `mushy blend`, `unresponsive`, `sluggish`
- **Reads as:** Instant response with no visible pop or mushy blend
- **Fails as:** One-frame pops, or floaty slides from long crossfades
- **Verification check:** Joint position and velocity stay continuous across transitions (no single-frame jump > 2× a normal frame delta).
- **12-frame inspection cue:** Plot joint positions across a direction change, 12 frames: frames 1-4 (crossfade/hard switch) show a single-frame jump or foot slide; frames 5-12 show continuous curves with slopes matching before/after. Pass: no frame-to-frame joint delta > 2× the median delta of steady locomotion.

![Motion Matching & Inertialization — 12-frame before/after sheet](../assets/sheets/motion-matching-inertialization.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Search rate` | 8-12 Hz | Higher thrashes, lower lags input |
| `Inertialization half-life` | 0.08-0.2 s | Shorter pops, longer floats |
| `Switch hysteresis` | cost improves ≥ 10-20 % | Prevents rapid flip-flops |
| `Trajectory samples` | 3 (0.33/0.66/1.0 s) | Standard balance of responsiveness/stability |

### Unity (URP 6)

**Packages / APIs:** `Kinematica (deprecated) / custom`, `Unity.Mathematics`, `Unity.Burst + Unity.Collections (feature search)`

- Offline: build a feature database per frame (foot pos/vel in root space, hip vel, future trajectory at 0.33/0.66/1.0 s), normalised per feature.
- Runtime at 10 Hz: query = current pose features + desired trajectory; brute-force or KD-tree search; switch only if cost improves by a margin.
- On switch, inertialize: store per-bone offset x0 and velocity v0 and decay them to zero with a critically damped curve.

```csharp
using Unity.Mathematics;
public struct Inertializer {          // per bone, per channel (position shown)
  public float3 x0, v0; public float t, halfLife;
  public void Begin(float3 srcPos, float3 srcVel, float3 dstPos, float3 dstVel, float hl) {
    x0 = srcPos - dstPos; v0 = srcVel - dstVel; t = 0; halfLife = hl;
  }
  public float3 Offset(float dt) {                       // critically damped decay
    t += dt;
    float y = 0.69314718f / halfLife;                    // ln2 / half-life
    float e = math.exp(-y * t);
    return (x0 + (v0 + x0 * y) * t) * e;                 // add to the new clip's pose
  }
}
```

> **URP / Mobile trap:** Unity's Kinematica preview package was discontinued (not available in Unity 6): budget for a custom Burst implementation. Inertialize rotations in quaternion log-space (rotation vectors), not by lerping Euler angles, or long-way flips appear on 180° turns.

### Three.js (r170+ / WebGL2)

**APIs:** `AnimationClip / KeyframeTrack (sampling)`, `Float32Array feature DB`, `Web Worker`, `Quaternion`

- Bake per-frame features into a Float32Array in a build step; normalise by per-feature std-dev.
- Search every 0.1 s (brute force over ~10k frames is ~1 ms in a worker); hysteresis on cost.
- On switch, capture source pose offsets and decay them with the critically damped formula.

```ts
function search(db: Float32Array, dims: number, q: Float32Array, w: Float32Array) {
  let best = -1, bestCost = Infinity;
  for (let f = 0, o = 0; o < db.length; f++, o += dims) {
    let c = 0;
    for (let d = 0; d < dims && c < bestCost; d++) { const e = db[o + d] - q[d]; c += w[d] * e * e; }
    if (c < bestCost) { bestCost = c; best = f; }
  }
  return { best, bestCost };
}
function inertialOffset(x0: number, v0: number, halfLife: number, t: number) {
  const y = Math.LN2 / halfLife;
  return (x0 + (v0 + x0 * y) * t) * Math.exp(-y * t);
}
```

> **WebGL / Mobile trap:** Running the search on the main thread every frame stalls weak phones; run at 10 Hz in a Worker with a transferable/SharedArrayBuffer DB (SharedArrayBuffer needs COOP/COEP headers). Normalise features or trajectory terms dominate pose terms and the character slides.

### Agent Brief
> Replace crossfades with inertialization: at each transition store per-bone offset and velocity, decay with a critically damped spring (half-life ≈ 0.1 s); motion-matching search at 10 Hz on trajectory + foot features.

---

<a id="line-of-action"></a>
## 10. Line of Action & Contrapposto

- **ID:** `line-of-action` · **Aliases:** C / S curve · weight shift
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=line-of-action
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/line-of-action.png`
- **Core idea:** Pose the whole body along one clear curve, and tilt shoulders against hips with weight on one leg. The pose reads at a glance and the character looks alive even standing still.
- **Symptoms fixed:** `stiff`, `t-pose`, `symmetric`, `boring pose`, `wooden`, `lifeless`, `static idle`
- **Reads as:** One readable curve, opposed hips and shoulders, weight on one leg
- **Fails as:** Stiff verticals, symmetric limbs, weight dead centre
- **Verification check:** Draw the curve over a captured frame: one continuous arc through head, spine and weight leg.
- **12-frame inspection cue:** Overlay a spline through head, spine and weight foot on 12 idle frames: frames 1-4 show a straight vertical stack with level hips and shoulders; frames 5-12 show one continuous C/S arc with hips and shoulders tilted in opposite directions. Pass: one unbroken arc through head-spine-weight leg; pelvis and shoulder lines diverge by 10-24°.

![Line of Action & Contrapposto — 12-frame before/after sheet](../assets/sheets/line-of-action.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Spine curve total` | 10-25° | Readable gesture without a broken back |
| `Pelvis/chest counter-roll` | 5-12° | Classic contrapposto range |
| `Weight leg offset` | foot under neck ±3 cm | Balance reads believable |

### Unity (URP 6)

**Packages / APIs:** `com.unity.animation.rigging@1.3 (MultiRotationConstraint)`, `Animator`, `LateUpdate bone offsets`

- Expose one 'curve' float (-1..1) and distribute it across spine bones (sum of bends = curve angle).
- Counter-roll pelvis (+θ) and chest (−θ) by 5-12° for contrapposto; shift the hips over the weight leg.
- Apply additively in LateUpdate on top of the idle so animators can still author.

```csharp
using UnityEngine;
public class LineOfAction : MonoBehaviour {
  public Transform pelvis, chest; public Transform[] spine;       // root→top
  [Range(-1, 1)] public float curve = 0.4f; public float maxBend = 18f, contrapposto = 8f;
  void LateUpdate() {
    float per = curve * maxBend / spine.Length;
    foreach (var b in spine) b.localRotation *= Quaternion.AngleAxis(per, Vector3.forward);   // C-curve
    pelvis.localRotation *= Quaternion.AngleAxis( contrapposto, Vector3.forward);             // hip up on weight leg
    chest.localRotation  *= Quaternion.AngleAxis(-contrapposto, Vector3.forward);             // shoulders opposite
  }
}
```

> **URP / Mobile trap:** Bone local axes differ per rig (Mixamo spine bends around local X/Z depending on export). Find the bend axis from the bone's local frame once (e.g. via transform.InverseTransformDirection(character.forward)) instead of hard-coding Vector3.forward, or the curve twists sideways.

### Three.js (r170+ / WebGL2)

**APIs:** `Bone.rotateOnAxis`, `Quaternion.multiply`, `AnimationMixer.update (apply after)`

- After mixer.update, rotate each spine bone by curve/N around the character's side axis expressed in bone space.
- Pelvis roll +θ, chest roll −θ; plant the weight leg under the neck.
- Check by overlaying a curve through head-spine-weight foot in a capture.

```ts
const side = new THREE.Vector3(), q = new THREE.Quaternion(), inv = new THREE.Quaternion();
function bendAbout(bone: THREE.Bone, worldAxis: THREE.Vector3, rad: number) {
  bone.parent!.getWorldQuaternion(inv).invert();
  side.copy(worldAxis).applyQuaternion(inv).normalize();   // axis in parent space
  q.setFromAxisAngle(side, rad); bone.quaternion.premultiply(q);
}
export function applyLineOfAction(curve: number, theta = THREE.MathUtils.degToRad(8)) {
  const fwd = character.getWorldDirection(new THREE.Vector3());
  const per = curve * THREE.MathUtils.degToRad(18) / spine.length;
  for (const b of spine) { bendAbout(b, fwd, per); b.updateMatrixWorld(); }
  bendAbout(pelvis, fwd, theta); bendAbout(chest, fwd, -theta);
}
```

> **WebGL / Mobile trap:** Must run every frame after mixer.update, since the mixer rewrites bone quaternions; and updateMatrixWorld each spine bone before computing the next bone's parent-space axis or the bend accumulates the stale pose.

### Agent Brief
> Pose idles and key poses on one line of action (C or S), hips and shoulders tilted 6–12° opposite, weight leg under the neck plumb line; no symmetric T-poses in gameplay.
