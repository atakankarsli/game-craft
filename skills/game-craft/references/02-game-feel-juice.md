# Game Feel & Juice (9 Techniques)

> Timing tricks that make inputs, hits and rewards land.

## Index

| # | ID | Technique | 12-Frame Sheet | Reads as | Fails as |
| --- | --- | --- | --- | --- | --- |
| 11 | `hitstop` | [Hitstop / Freeze Frame](#hitstop) | [Sheet](../assets/sheets/hitstop.png) | A crisp beat of contact, then knockback | Hits pass through like a whiff; or long freezes that feel like lag |
| 12 | `coyote-jump-buffer` | [Coyote Time & Jump Buffering](#coyote-jump-buffer) | [Sheet](../assets/sheets/coyote-jump-buffer.png) | Late presses still jump; early presses fire on landing | 'I pressed it!' deaths and eaten inputs |
| 13 | `telegraphing` | [Telegraphing: Windup → Active → Recovery](#telegraphing) | [Sheet](../assets/sheets/telegraphing.png) | Readable warning, fair hit window, clear punish moment | Damage from nowhere; or tells so long they bore |
| 14 | `trauma-shake` | [Trauma² Perlin Screen Shake](#trauma-shake) | [Sheet](../assets/sheets/trauma-shake.png) | Heavy, smooth rumble that scales with the hit and fades | Buzzy white-noise jitter; constant shake that tires the eye |
| 15 | `stagger-pitch-ladder` | [Choreographed Stagger & Pitch Ladder](#stagger-pitch-ladder) | [Sheet](../assets/sheets/stagger-pitch-ladder.png) | A rhythmic cascade with a rising musical build | Everything at once; or a queue so slow it drags |
| 16 | `magnet-loot` | [Magnetized Loot: Pop · Hover · Zip · Punch](#magnet-loot) | [Sheet](../assets/sheets/magnet-loot.png) | Burst, short hang, accelerating zip, a counter bump per coin | Coins slide linearly, the number jumps once, no celebration |
| 17 | `iframes-target-assist` | [I-Frames & Soft Target Assist](#iframes-target-assist) | [Sheet](../assets/sheets/iframes-target-assist.png) | Dodges that should work do; near-miss attacks land | Hit during an obvious dodge; whiffing an enemy right there |
| 18 | `hitbox-forgiveness` | [Hitbox Forgiveness & Input Cancelling](#hitbox-forgiveness) | [Sheet](../assets/sheets/hitbox-forgiveness.png) | Hits that look close land; grazes miss the player | Pixel-exact whiffs and cheap shoulder hits |
| 19 | `tactile-state-feedback` | [Tactile State Feedback & Reduced Motion](#tactile-state-feedback) | [Sheet](../assets/sheets/tactile-state-feedback.png) | Instant press, hover lift, a clear reason when disabled | 'Did my tap count?' double taps; silent locked buttons |

---

<a id="hitstop"></a>
## 11. Hitstop / Freeze Frame

- **ID:** `hitstop` · **Aliases:** Hit pause · impact freeze
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=hitstop
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/hitstop.png`
- **Core idea:** Freeze attacker and target for 35–65 ms the moment a hit connects, with a tiny shake on the victim. The brain registers contact and the hit feels heavy.
- **Symptoms fixed:** `weightless`, `no impact`, `whiff`, `floaty combat`, `mushy hits`, `soft hits`
- **Reads as:** A crisp beat of contact, then knockback
- **Fails as:** Hits pass through like a whiff; or long freezes that feel like lag
- **Verification check:** Frozen frames per hit type at 60 fps: 2–3 light, 4 heavy, 5–6 crit.
- **12-frame inspection cue:** 12 frames around a heavy hit: frames 1-4 show the blade passing through with continuous motion (no contact read); frames 5-12 show 4 identical attacker poses at contact with the target jittering, then motion resuming. Pass: frozen frames per hit type at 60 fps = 2-3 light, 4 heavy, 5-6 crit; UI and camera keep updating during the freeze.

![Hitstop / Freeze Frame — 12-frame before/after sheet](../assets/sheets/hitstop.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Light hit` | 2-3 frames @60 (33-50 ms) | Felt but not sticky |
| `Heavy hit` | 4 frames (~67 ms) | Weight |
| `Crit/boss` | 5-6 frames (83-100 ms) + shake | Reserve big stop for rewards |
| `Target jitter` | ±1-3 px | Sells the impact during the freeze |

### Unity (URP 6)

**Packages / APIs:** `UnityEngine.Animator`, `Time.unscaledDeltaTime`, `Cinemachine 3 CinemachineImpulseSource (optional)`

- On hit, freeze only attacker and target (animator.speed = 0, rigidbody velocity stored and isKinematic) rather than Time.timeScale = 0 globally.
- Run the freeze timer on Time.unscaledDeltaTime; jitter the target's visual child ±2 px equivalent.
- Scale frames by hit class: light 2-3, heavy 4, crit 5-6 at 60 fps.

```csharp
using System.Collections;
using UnityEngine;
public class HitStop : MonoBehaviour {
  public static IEnumerator Freeze(Animator a, Animator b, Transform shakeVisual, float seconds) {
    float sa = a.speed, sb = b.speed; a.speed = b.speed = 0f;
    Vector3 home = shakeVisual.localPosition;
    for (float t = 0; t < seconds; t += Time.unscaledDeltaTime) {
      shakeVisual.localPosition = home + (Vector3)Random.insideUnitCircle * 0.02f;
      yield return null;
    }
    shakeVisual.localPosition = home; a.speed = sa; b.speed = sb;
  }
}
// StartCoroutine(HitStop.Freeze(attacker, target, target.transform.GetChild(0), dmg > 50 ? 0.083f : 0.05f));
```

> **URP / Mobile trap:** Time.timeScale = 0 also pauses DOTween UI tweens, Cinemachine damping and WaitForSeconds; global hitstop then freezes your damage numbers and camera shake. Use per-actor animator.speed, and WaitForSecondsRealtime / unscaled timers for anything that must run during the freeze.

### Three.js (r170+ / WebGL2)

**APIs:** `AnimationMixer.update`, `Timer`, `renderer.setAnimationLoop`

- Keep a freezeUntil timestamp per actor (or globally for simulation).
- While frozen, skip mixer/physics delta for those actors but keep rendering and keep UI/camera running.
- Jitter the target mesh's local offset during the freeze; restore after.

```ts
let freezeUntil = 0;
export function hit(damage: number) {
  const frames = damage > 80 ? 6 : damage > 40 ? 4 : 3;
  freezeUntil = performance.now() + frames * (1000 / 60);
}
renderer.setAnimationLoop((now) => {
  timer.update(now); const dt = timer.getDelta();
  const frozen = now < freezeUntil;
  if (!frozen) { mixer.update(dt); world.step(dt); }
  target.children[0].position.set(frozen ? (Math.random() - 0.5) * 0.04 : 0, 0, 0);
  shake.update(dt);                     // camera & UI keep animating
  renderer.render(scene, camera);
});
```

> **WebGL / Mobile trap:** Counting freeze by frames on a 120 Hz display halves the felt duration; convert to milliseconds at a 60 fps reference as above. Don't skip the dt but then add it later (accumulator catch-up) or the actors teleport when the freeze ends.

### Agent Brief
> Add hitstop on confirmed hits: 40 ms light, 65 ms heavy, 90 ms crit. Freeze attacker and target animation and physics, ±2 px target jitter, one-frame white flash; UI and audio keep running.

---

<a id="coyote-jump-buffer"></a>
## 12. Coyote Time & Jump Buffering

- **ID:** `coyote-jump-buffer` · **Aliases:** Grace window · input buffer
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=coyote-jump-buffer
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/coyote-jump-buffer.png`
- **Core idea:** Accept a jump for ~100 ms after walking off a ledge, and remember a jump pressed ~120 ms before landing. Players feel skilled instead of cheated by single frames.
- **Symptoms fixed:** `unfair`, `unresponsive`, `eaten input`, `missed jump`, `cheap death`, `input lag`
- **Reads as:** Late presses still jump; early presses fire on landing
- **Fails as:** 'I pressed it!' deaths and eaten inputs
- **Verification check:** Scripted test: a jump pressed 90 ms after leaving the ledge succeeds; 130 ms fails.
- **12-frame inspection cue:** Scripted ledge test, 12 frames: frames 1-4 (strict) show the character falling after a jump pressed 3 frames late; frames 5-12 show the jump firing from just past the ledge. Pass: automated test—jump pressed 90 ms after leaving ledge succeeds; 130 ms fails; buffered press 100 ms before landing jumps on the landing frame.

![Coyote Time & Jump Buffering — 12-frame before/after sheet](../assets/sheets/coyote-jump-buffer.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Coyote time` | 80-120 ms | Forgives late presses off ledges |
| `Jump buffer` | 100-150 ms | Forgives early presses before landing |
| `Variable jump cut` | velocity × 0.5 on release | Short hops without extra input |

### Unity (URP 6)

**Packages / APIs:** `UnityEngine.InputSystem (com.unity.inputsystem)`, `Rigidbody.linearVelocity`

- Record lastGroundedTime every FixedUpdate the ground check succeeds; record lastJumpPressedTime in the input callback.
- In FixedUpdate jump if both are within their windows (coyote 0.1 s, buffer 0.12 s), then consume both.
- Write a PlayMode test: press 90 ms after leaving ledge succeeds, 130 ms fails.

```csharp
using UnityEngine;
using UnityEngine.InputSystem;
public class JumpForgiveness : MonoBehaviour {
  public Rigidbody rb; public float coyote = 0.10f, buffer = 0.12f, jumpSpeed = 7f;
  public LayerMask ground; float lastGrounded = -1f, lastPressed = -1f;
  public void OnJump(InputAction.CallbackContext ctx) { if (ctx.performed) lastPressed = Time.time; }
  void FixedUpdate() {
    if (Physics.CheckSphere(transform.position + Vector3.down * 0.9f, 0.2f, ground)) lastGrounded = Time.time;
    if (Time.time - lastGrounded <= coyote && Time.time - lastPressed <= buffer) {
      var v = rb.linearVelocity; v.y = jumpSpeed; rb.linearVelocity = v;
      lastGrounded = lastPressed = -1f;                      // consume both
    }
  }
}
```

> **URP / Mobile trap:** Input read in FixedUpdate via wasPressedThisFrame misses presses between physics steps (the frame flag resets); timestamp in the callback/Update and compare in FixedUpdate. Time.time inside FixedUpdate returns fixed time, so both stamps share a clock; Time.realtimeSinceStartup would not.

### Three.js (r170+ / WebGL2)

**APIs:** `performance.now()`, `KeyboardEvent / PointerEvent`, `fixed-step accumulator`

- Timestamp jump presses in the event handler.
- In each fixed step, update lastGrounded from your ground check and test both windows.
- Consume both stamps on jump; unit-test with injected timestamps.

```ts
const COYOTE = 100, BUFFER = 120;   // ms
let lastGrounded = -Infinity, lastPressed = -Infinity;
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat) lastPressed = simTime; });
export function fixedStep(dtMs: number) {
  simTime += dtMs;
  if (player.onGround()) lastGrounded = simTime;
  if (simTime - lastGrounded <= COYOTE && simTime - lastPressed <= BUFFER) {
    player.vel.y = JUMP_SPEED;
    lastGrounded = lastPressed = -Infinity;
  }
  player.integrate(dtMs / 1000);
}
```

> **WebGL / Mobile trap:** Stamping with performance.now() but checking against an accumulated simTime mixes clocks; after a tab stall the buffer looks expired. Stamp with the simulation clock (as above) and ignore e.repeat so auto-repeat doesn't re-buffer a held key.

### Agent Brief
> Add 100 ms coyote time and a 120 ms jump buffer, consumed on jump; buffer attack and dodge inputs for 100 ms during recovery too.

---

<a id="telegraphing"></a>
## 13. Telegraphing: Windup → Active → Recovery

- **ID:** `telegraphing` · **Aliases:** Tells · punish window
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=telegraphing
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/telegraphing.png`
- **Core idea:** Give every enemy attack a readable windup (pose, glow, ground decal), a short active window, and a vulnerable recovery. Danger becomes a skill check instead of a surprise.
- **Symptoms fixed:** `unfair`, `cheap`, `surprise damage`, `unreadable`, `boring boss`, `no warning`
- **Reads as:** Readable warning, fair hit window, clear punish moment
- **Fails as:** Damage from nowhere; or tells so long they bore
- **Verification check:** Captured timings: windup ≥ 400 ms with the decal visible throughout; recovery ≥ 4× active.
- **12-frame inspection cue:** 12 frames of an enemy attack: frames 1-4 show the hit landing with no ground marker or pose change beforehand; frames 5-12 show a decal growing from 0 to full over the windup, a flash on active, and the enemy slumping in recovery. Pass: windup ≥ 400 ms with the decal visible throughout; recovery ≥ 4× active; hitbox only on in active frames.

![Telegraphing: Windup → Active → Recovery — 12-frame before/after sheet](../assets/sheets/telegraphing.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Windup` | 400-800 ms | Readable for 55+ players |
| `Active` | 60-150 ms | Short and decisive |
| `Recovery` | ≥ 4× active | Punish window |
| `Decal contrast` | ≥ 3:1 vs ground | Readable in daylight scenes |

### Unity (URP 6)

**Packages / APIs:** `URP Decal Projector (UnityEngine.Rendering.Universal.DecalProjector)`, `Animation Events`, `Animator`

- Add the Decal renderer feature to the URP renderer; place a DecalProjector under the enemy with a fill material.
- Animation Events: OnWindup(duration), OnActive(), OnRecovery() drive a phase enum.
- During windup lerp DecalProjector.size and a _Fill property 0→1; enable the hitbox only in Active; set vulnerable in Recovery.

```csharp
using UnityEngine;
using UnityEngine.Rendering.Universal;
public class Telegraph : MonoBehaviour {
  public DecalProjector decal; public Collider hitbox; public Vector3 fullSize = new(4, 4, 2);
  enum Phase { Idle, Windup, Active, Recovery } Phase phase; float t, windup;
  public bool Vulnerable => phase == Phase.Recovery;
  public void OnWindup(float seconds) { phase = Phase.Windup; t = 0; windup = seconds; decal.enabled = true; }  // Animation Event
  public void OnActive()   { phase = Phase.Active; hitbox.enabled = true; }
  public void OnRecovery() { phase = Phase.Recovery; hitbox.enabled = false; decal.enabled = false; }
  void Update() {
    if (phase != Phase.Windup) return;
    t += Time.deltaTime; float k = Mathf.Clamp01(t / windup);
    decal.size = new Vector3(fullSize.x * k, fullSize.y * k, fullSize.z);
    decal.fadeFactor = Mathf.Lerp(0.4f, 1f, k);
  }
}
```

> **URP / Mobile trap:** DecalProjector does nothing until the Decal Renderer Feature is added to the active URP renderer; on mobile pick the Screen Space technique (DBuffer needs the depth prepass and is expensive on tiled GPUs). Animation Events don't fire if the clip is skipped by a transition exit time—drive phase timing from normalized time as a fallback.

### Three.js (r170+ / WebGL2)

**APIs:** `Mesh + ShaderMaterial (ground decal)`, `Material.polygonOffset`, `uniforms`

- Timed state machine: windup → active → recovery with durations from data.
- Ground decal: a flat ring mesh slightly above the ground with polygonOffset; uFill uniform = windup progress.
- Hitbox only checked in active; vulnerability flag in recovery.

```ts
const decal = new THREE.Mesh(new THREE.CircleGeometry(2, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  uniforms: { uFill: { value: 0 }, uColor: { value: new THREE.Color('#ff5a3c') } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform float uFill; uniform vec3 uColor; varying vec2 vUv; void main(){ float r = length(vUv-.5)*2.; float ring = smoothstep(.92,.97,r)*(1.-smoothstep(.97,1.,r)); float fill = step(r, uFill)*.35; gl_FragColor = vec4(uColor, max(ring, fill)); }',
}));
const phases = [['windup', 0.6], ['active', 0.1], ['recovery', 0.5]] as const;
let i = 0, t = 0;
export function tick(dt: number) {
  t += dt; if (t >= phases[i][1]) { t = 0; i = (i + 1) % phases.length; }
  decal.visible = phases[i][0] === 'windup'; decal.material.uniforms.uFill.value = t / phases[0][1];
  enemy.hitboxOn = phases[i][0] === 'active'; enemy.vulnerable = phases[i][0] === 'recovery';
}
```

> **WebGL / Mobile trap:** A flat decal on uneven terrain z-fights or floats; polygonOffset only helps for coplanar surfaces. For slopes, project in the fragment shader from the depth texture or conform the decal mesh to the ground with a raycast grid. Also ShaderMaterial writes linear colour: add #include <colorspace_fragment> or use MeshBasicMaterial + onBeforeCompile.

### Agent Brief
> Structure every enemy attack as windup (400–800 ms, pose + red decal filling) → active (≤ 150 ms hitbox) → recovery (≥ 600 ms, vulnerable, highlighted); shorten windups only for late-game variants.

---

<a id="trauma-shake"></a>
## 14. Trauma² Perlin Screen Shake

- **ID:** `trauma-shake` · **Aliases:** Trauma system · directional kick
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=trauma-shake
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/trauma-shake.png`
- **Core idea:** Hits add 'trauma' that decays; shake is trauma squared, sampled from smooth noise, plus a quick kick away from the impact. Big hits rumble, small ones barely nudge.
- **Symptoms fixed:** `jittery`, `buzzy`, `nauseous`, `cheap shake`, `too much shake`, `motion sick`
- **Reads as:** Heavy, smooth rumble that scales with the hit and fades
- **Fails as:** Buzzy white-noise jitter; constant shake that tires the eye
- **Verification check:** Shake amplitude is smooth (no frame-to-frame sign flips) and returns to zero within 1.2 s.
- **12-frame inspection cue:** Plot camera offset across 12 frames after a crit: frames 1-4 (random shake) show offset sign flipping every frame and residual jitter; frames 5-12 show a smooth decaying wobble. Pass: no frame-to-frame sign flip on more than 30 % of frames, and amplitude returns to zero within 1.2 s.

![Trauma² Perlin Screen Shake — 12-frame before/after sheet](../assets/sheets/trauma-shake.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Max translation` | 0.1-0.3 m (or 1-3 % screen) | Visible but not nauseating |
| `Max roll` | 1-3° | Roll sells impact cheaply |
| `Noise frequency` | 12-25 Hz | Lower floats, higher buzzes |
| `Trauma decay` | 0.8-1.2 /s | Back to zero within ~1 s |

### Unity (URP 6)

**Packages / APIs:** `com.unity.cinemachine@3.1 (CinemachineImpulseSource, CinemachineImpulseListener, CinemachineBasicMultiChannelPerlin)`

- Option A (Cinemachine 3): CinemachineImpulseListener on the CinemachineCamera, CinemachineImpulseSource on the hit source; call GenerateImpulseWithForce(force).
- Option B (trauma²): keep trauma 0-1, add on hits, decay linearly; offset = max · trauma² · (PerlinNoise − 0.5) per axis with different seeds.
- Apply option B through CinemachineBasicMultiChannelPerlin.AmplitudeGain so it composes with the camera's own noise.

```csharp
using Unity.Cinemachine;
using UnityEngine;
public class TraumaShake : MonoBehaviour {
  public CinemachineBasicMultiChannelPerlin noise;      // on the CinemachineCamera (Noise stage)
  public CinemachineImpulseSource impulse;              // crits / bosses only
  public float maxAmplitude = 2.5f, decayPerSec = 0.9f;
  float trauma;
  public void AddTrauma(float amount, bool crit) {
    trauma = Mathf.Clamp01(trauma + amount);
    if (crit) impulse.GenerateImpulseWithForce(amount * 2f);   // directional kick
  }
  void Update() {
    trauma = Mathf.Max(0f, trauma - decayPerSec * Time.deltaTime);
    noise.AmplitudeGain = maxAmplitude * trauma * trauma;      // trauma² keeps small hits subtle
  }
}
```

> **URP / Mobile trap:** Cinemachine 3 renamed fields to PascalCase (m_AmplitudeGain → AmplitudeGain) and moved to namespace Unity.Cinemachine; CM2 tutorials won't compile. Impulse needs a CinemachineImpulseListener extension on the camera or nothing happens. Offer a reduced-motion toggle: older players get motion sick from shake.

### Three.js (r170+ / WebGL2)

**APIs:** `simplex-noise (createNoise2D) or custom Perlin`, `PerspectiveCamera`, `Object3D (shake rig parent)`

- Parent the camera under a shake rig so gameplay camera logic stays clean.
- trauma += hit, decays 0.8-1/s; offset/rotation = max · trauma² · noise(t·freq, seed) per axis.
- Directional kick: add an impulse into a spring on the rig position.

```ts
import { createNoise2D } from 'simplex-noise';
const nx = createNoise2D(), ny = createNoise2D(), nr = createNoise2D();
let trauma = 0, t = 0;
export const addTrauma = (a: number) => { trauma = Math.min(1, trauma + a); };
export function shakeUpdate(dt: number, reducedMotion: boolean) {
  t += dt; trauma = Math.max(0, trauma - 0.9 * dt);
  const s = (reducedMotion ? 0.3 : 1) * trauma * trauma, f = 18;
  shakeRig.position.set(nx(t * f, 0) * 0.25 * s, ny(t * f, 7) * 0.25 * s, 0);
  shakeRig.rotation.z = nr(t * f, 13) * THREE.MathUtils.degToRad(3) * s;
}
```

> **WebGL / Mobile trap:** Using Math.random() per frame instead of coherent noise produces sign flips every frame (strobing), which reads as a glitch and fails the smoothness check. Shake the camera rig, not the scene, or shadow-map texel snapping makes shadows swim.

### Agent Brief
> Trauma-based screen shake: hits add 0.2–0.6 trauma; shake = trauma² × max (6 px, 2°) from Perlin at ~20 Hz; decay 0.8/s; plus a one-frame directional kick. Reduced motion halves distance and drops rotation.

---

<a id="stagger-pitch-ladder"></a>
## 15. Choreographed Stagger & Pitch Ladder

- **ID:** `stagger-pitch-ladder` · **Aliases:** Cascade · rising notes
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=stagger-pitch-ladder
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/stagger-pitch-ladder.png`
- **Core idea:** Bring rewards in one by one, 45–70 ms apart, each with a slightly higher note. Seven stars become a little melody that builds instead of one muddy blast.
- **Symptoms fixed:** `all at once`, `flat reward`, `boring reward`, `muddy`, `cluttered`, `drags`, `no build`
- **Reads as:** A rhythmic cascade with a rising musical build
- **Fails as:** Everything at once; or a queue so slow it drags
- **Verification check:** First-frame stagger between items 40–80 ms; whole cascade ≤ 700 ms.
- **12-frame inspection cue:** 12 frames of a 3-star result: frames 1-4 show all stars appearing together on one frame; frames 5-12 show stars entering one after another with overshoot, each with an audio onset (waveform marker). Pass: first-frame offset between consecutive items 40-80 ms; whole cascade ≤ 700 ms; audio onsets rise in pitch by ~2 semitones each.

![Choreographed Stagger & Pitch Ladder — 12-frame before/after sheet](../assets/sheets/stagger-pitch-ladder.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Stagger` | 40-80 ms | Reads as a cascade, not a block |
| `Total cascade` | ≤ 700 ms | Reward lands before attention drifts |
| `Pitch step` | +2 semitones (whole tone) | Rising, musical, not chromatic |
| `Item pop` | 200-300 ms, back.out 1.6-2 | Punchy per item |

### Unity (URP 6)

**Packages / APIs:** `DOTween (Sequence.Insert)`, `UnityEngine.AudioSource`

- Build one Sequence; Insert(i * 0.055f, item.DOScale(1, 0.25f).From(0).SetEase(Ease.OutBack)) per item.
- Play a pooled AudioSource per item with pitch = 2^(i·2/12) (a whole-tone ladder), via InsertCallback.
- Cap the cascade at ≤ 700 ms: shrink the stagger for long lists.

```csharp
using DG.Tweening;
using UnityEngine;
public class StarCascade : MonoBehaviour {
  public Transform[] items; public AudioSource[] voices; public AudioClip ding;
  public void Play() {
    float step = Mathf.Min(0.055f, 0.45f / Mathf.Max(1, items.Length - 1));   // whole cascade ≤ ~700 ms
    var seq = DOTween.Sequence().SetUpdate(true);
    for (int i = 0; i < items.Length; i++) {
      int k = i;
      items[k].localScale = Vector3.zero;
      seq.Insert(k * step, items[k].DOScale(1f, 0.25f).SetEase(Ease.OutBack, 2f));
      seq.InsertCallback(k * step, () => {
        var v = voices[k % voices.Length]; v.pitch = Mathf.Pow(2f, k * 2f / 12f); v.PlayOneShot(ding);
      });
    }
  } }
```

> **URP / Mobile trap:** AudioSource.pitch also changes duration and is shared by every PlayOneShot on that source; reusing one source for the ladder bends earlier tails. Use a small pool of sources. Pitching past ~+12 semitones makes small clips chirpy: wrap the ladder or use a pre-pitched set on mobile (resampling is CPU-bound).

### Three.js (r170+ / WebGL2)

**APIs:** `gsap.from with stagger`, `Web Audio AudioBufferSourceNode.playbackRate`, `THREE.AudioListener / Audio (optional)`

- gsap.from(items scale) with stagger 0.055 and back.out(2).
- Per item, start an AudioBufferSourceNode at ctx.currentTime + i·stagger with playbackRate 2^(i·2/12).
- Schedule audio on the AudioContext clock, not setTimeout, so sound locks to the animation.

```ts
import gsap from 'gsap';
const ctx = new AudioContext();
export function cascade(meshes: THREE.Object3D[], ding: AudioBuffer) {
  const step = Math.min(0.055, 0.45 / Math.max(1, meshes.length - 1));
  gsap.from(meshes.map((m) => m.scale), { x: 0, y: 0, z: 0, duration: 0.25, ease: 'back.out(2)', stagger: step });
  const t0 = ctx.currentTime + 0.02;
  meshes.forEach((_, i) => {
    const src = ctx.createBufferSource(); src.buffer = ding;
    src.playbackRate.value = Math.pow(2, (i * 2) / 12);
    src.connect(ctx.destination); src.start(t0 + i * step);
  });
}
```

> **WebGL / Mobile trap:** iOS Safari keeps the AudioContext suspended until a user gesture: call ctx.resume() inside the first tap handler or the whole ladder is silent. Scheduling on setTimeout drifts 10-40 ms on throttled mobile tabs.

### Agent Brief
> Stagger reward elements 55 ms apart with back-out pops; each sound +2 semitones; cap the cascade at 600 ms with a bigger final note.

---

<a id="magnet-loot"></a>
## 16. Magnetized Loot: Pop · Hover · Zip · Punch

- **ID:** `magnet-loot` · **Aliases:** Fly-to-counter collect
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=magnet-loot
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/magnet-loot.png`
- **Core idea:** Loot bursts out, hangs for a beat, then accelerates into the counter, which punches up on every arrival. Collecting money becomes the best moment of the loop.
- **Symptoms fixed:** `boring collect`, `flat reward`, `linear`, `no juice`, `unsatisfying`, `coins`
- **Reads as:** Burst, short hang, accelerating zip, a counter bump per coin
- **Fails as:** Coins slide linearly, the number jumps once, no celebration
- **Verification check:** Counter increments on each coin arrival, not once; a punch is visible on each.
- **12-frame inspection cue:** 12 frames of a 10-coin reward: frames 1-4 show coins fading out on the spot and the counter jumping once; frames 5-12 show a spray, a short hover, coins streaming into the counter, and the counter incrementing with a visible punch on each arrival. Pass: counter increments 10 times for 10 coins (once per arrival), a ≥ 20 % scale punch on each, 0 coins vanish mid-flight.

![Magnetized Loot: Pop · Hover · Zip · Punch — 12-frame before/after sheet](../assets/sheets/magnet-loot.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Pop duration` | 0.3-0.5 s | Shows the spray |
| `Hover` | 0.1-0.2 s | Lets the eye register count |
| `Zip` | 0.3-0.45 s ease in-back | Accelerates into the counter |
| `Stagger` | 20-40 ms | A stream, not a blob |
| `Counter punch` | +20-30 % scale, 0.2 s | One punch per arrival |

### Unity (URP 6)

**Packages / APIs:** `DOTween`, `UnityEngine.Pool.ObjectPool<T>`, `uGUI RectTransform`

- Pool UI coin images with ObjectPool<RectTransform>.
- Per coin: ballistic pop (random arc, 0.4 s), hover 0.15 s, then DOMove to the HUD counter with Ease.InBack; 30 ms stagger between coins.
- On each arrival increment the counter text and DOPunchScale(0.25, 0.2) the icon.

```csharp
using DG.Tweening; using UnityEngine;
using UnityEngine.Pool;
public class CoinBurst : MonoBehaviour {
  public RectTransform prefab, counterIcon; public TMPro.TMP_Text counterText; int shown;
  ObjectPool<RectTransform> pool;
  void Awake() => pool = new ObjectPool<RectTransform>(() => Instantiate(prefab, transform), c => c.gameObject.SetActive(true), c => c.gameObject.SetActive(false));
  public void Burst(Vector3 from, int count) {
    for (int i = 0; i < count; i++) {
      var c = pool.Get(); c.position = from; c.localScale = Vector3.one;
      Vector3 pop = from + (Vector3)(Random.insideUnitCircle * 140f) + Vector3.up * 80f;
      DOTween.Sequence().SetDelay(i * 0.03f)
        .Append(c.DOJump(pop, 60f, 1, 0.4f).SetEase(Ease.OutQuad))
        .AppendInterval(0.15f)
        .Append(c.DOMove(counterIcon.position, 0.35f).SetEase(Ease.InBack))
        .OnComplete(() => { pool.Release(c); counterText.text = (++shown).ToString(); counterIcon.DOPunchScale(Vector3.one * 0.25f, 0.2f, 8, 0.6f); });
    } } }
```

> **URP / Mobile trap:** Stacking DOPunchScale calls on the same icon each arrival accumulates scale drift when a new punch starts mid-punch; call counterIcon.DOComplete() (or DOKill + reset scale) first. Screen-space Overlay vs Camera canvases need different from-positions: convert world drops with RectTransformUtility.WorldToScreenPoint.

### Three.js (r170+ / WebGL2)

**APIs:** `InstancedMesh.setMatrixAt`, `instanceMatrix.needsUpdate`, `Vector3.project (world→NDC)`, `spring for counter`

- Coins as one InstancedMesh; state per coin: pop (ballistic), hover, zip (ease in-back to the HUD point unprojected to world).
- On each zip completion, increment a counter and kick a spring on the HUD icon.
- Reuse instance slots; set scale 0 for inactive ones.

```ts
type Coin = { p: THREE.Vector3; v: THREE.Vector3; t: number; from?: THREE.Vector3 };
const inBack = (x: number, s = 1.7) => x * x * ((s + 1) * x - s);
const m = new THREE.Matrix4(), hud = new THREE.Vector3();
export function lootUpdate(coins: Coin[], dt: number) {
  hud.set(0.8, 0.9, 0.5).unproject(camera);                  // HUD corner in world space
  coins.forEach((c, i) => {
    c.t += dt;
    if (c.t < 0.4) { c.v.y -= 18 * dt; c.p.addScaledVector(c.v, dt); }      // pop
    else if (c.t < 0.55) { c.from = c.p.clone(); }                          // hover
    else { const k = Math.min(1, (c.t - 0.55) / 0.35); c.p.lerpVectors(c.from!, hud, inBack(k));
           if (k === 1 && c.t < 9) { c.t = 9; onCoinArrive(); } }
    coinMesh.setMatrixAt(i, m.makeTranslation(c.p.x, c.p.y, c.p.z).scale(new THREE.Vector3().setScalar(c.t >= 9 ? 0 : 1)));
  });
  coinMesh.instanceMatrix.needsUpdate = true;
}
```

> **WebGL / Mobile trap:** InstancedMesh frustum culling uses a bounding sphere computed once; coins flying to the HUD leave it and the whole batch vanishes. Set coinMesh.frustumCulled = false (or call computeBoundingSphere each frame). Ease in-back undershoots: clamp to avoid coins dipping behind the camera's near plane.

### Agent Brief
> Make loot collection pop–hover–zip: ballistic burst with one bounce (400 ms), 150 ms hover bob, accelerating zip (easeInBack, 350 ms, 30 ms stagger) into the HUD counter, which punches 1.25× and ticks +1 per coin.

---

<a id="iframes-target-assist"></a>
## 17. I-Frames & Soft Target Assist

- **ID:** `iframes-target-assist` · **Aliases:** Dodge invulnerability · lunge cone
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=iframes-target-assist
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/iframes-target-assist.png`
- **Core idea:** Make the player untouchable for a few frames mid-dodge, and gently steer attacks toward the nearest enemy inside a cone. Players feel more skilled than their thumbs are.
- **Symptoms fixed:** `unfair`, `whiff`, `miss`, `clunky combat`, `hit during dodge`, `aim assist`
- **Reads as:** Dodges that should work do; near-miss attacks land
- **Fails as:** Hit during an obvious dodge; whiffing an enemy right there
- **Verification check:** Scripted near-miss: a projectile overlapping during i-frames deals 0 damage.
- **12-frame inspection cue:** 12 frames of a roll through a projectile then an attack: frames 1-4 show damage numbers during the roll and the swing whiffing beside an enemy at 30°; frames 5-12 show no damage while overlapping during the i-frame window and the character turning smoothly to connect. Pass: scripted near-miss inside i-frames deals 0 damage; assisted swing hits a target at ≤ 35° offset.

![I-Frames & Soft Target Assist — 12-frame before/after sheet](../assets/sheets/iframes-target-assist.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `i-frame window` | 120-300 ms of the roll | Skill-forgiving without immortality |
| `Assist cone` | 25-40° | Helps without stealing control |
| `Assist range` | 2-4 m (melee) | Only nearby targets |
| `Turn rate` | k = 8-14 (exp smoothing) | Smooth, never a snap |

### Unity (URP 6)

**Packages / APIs:** `Physics.OverlapSphereNonAlloc`, `Collider.enabled / layer switch`, `Animation Events`

- Roll animation events toggle invulnerability (switch the hurtbox to an 'Invulnerable' layer) for 0.12-0.3 s.
- On attack start: OverlapSphereNonAlloc for enemies within 3 m, pick the smallest angle within 35°.
- Rotate toward it and lerp the root a short distance over the windup (magnetism), never snapping.

```csharp
using UnityEngine;
public class SoftLock : MonoBehaviour {
  public LayerMask enemies; public float range = 3f, cone = 35f;
  readonly Collider[] hits = new Collider[16];
  public Transform Pick() {
    int n = Physics.OverlapSphereNonAlloc(transform.position, range, hits, enemies);
    Transform best = null; float bestAngle = cone;
    for (int i = 0; i < n; i++) {
      Vector3 to = hits[i].transform.position - transform.position; to.y = 0;
      float a = Vector3.Angle(transform.forward, to);
      if (a < bestAngle) { bestAngle = a; best = hits[i].transform; }
    } return best; }
  public void AssistTowards(Transform t, float k) {           // call during windup, k ≈ 10
    Vector3 to = t.position - transform.position; to.y = 0;
    transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(to), 1 - Mathf.Exp(-k * Time.deltaTime));
  } }
```

> **URP / Mobile trap:** Disabling the hurtbox collider fires OnTriggerExit/Enter again on re-enable, re-applying damage from lingering hazards; switch layers via a collision matrix or keep a bool flag checked in the damage handler. Moving a Rigidbody via transform.rotation fights interpolation—use rb.MoveRotation.

### Three.js (r170+ / WebGL2)

**APIs:** `Vector3.dot / angleTo`, `spatial hash query`, `Quaternion.slerp`

- i-frames: a timestamp window during the roll in which damage calls are ignored.
- Target pick: candidates within range from the spatial hash; dot(forward, toEnemy) > cos(35°), min angle wins.
- Slerp facing toward the pick during windup.

```ts
const COS = Math.cos(THREE.MathUtils.degToRad(35)), fwd = new THREE.Vector3(), to = new THREE.Vector3();
let invulnUntil = 0;
export const startRoll = (now: number) => { invulnUntil = now + 220; };
export const takeDamage = (now: number, dmg: number) => { if (now < invulnUntil) return 0; player.hp -= dmg; return dmg; };
export function pickTarget(range = 3) {
  player.getWorldDirection(fwd).setY(0).normalize();
  let best: THREE.Object3D | null = null, bestDot = COS;
  for (const e of grid.query(player.position, range)) {
    to.subVectors(e.position, player.position).setY(0);
    const d = to.lengthSq() > 1e-6 ? fwd.dot(to.normalize()) : -1;
    if (d > bestDot) { bestDot = d; best = e; }
  }
  return best;
}
```

> **WebGL / Mobile trap:** Object3D.getWorldDirection returns +Z for meshes but −Z for cameras; mixing a camera-relative forward with model forward flips the cone. Normalise after zeroing Y or slopes shrink the effective cone.

### Agent Brief
> Give dodge 0.25 s of i-frames (ghost flicker), and melee a 35° / 3 m soft target assist that rotates the attack and lunges up to 1.5 m toward the best target; never through walls.

---

<a id="hitbox-forgiveness"></a>
## 18. Hitbox Forgiveness & Input Cancelling

- **ID:** `hitbox-forgiveness` · **Aliases:** Generous hitboxes · tight hurtboxes
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=hitbox-forgiveness
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/hitbox-forgiveness.png`
- **Core idea:** Let the player's attacks reach a little further than the art and their hurtbox be a little smaller than the body, and let dodge cancel attack recovery. Near-misses go the player's way.
- **Symptoms fixed:** `whiff`, `cheap hit`, `unfair`, `hitbox`, `clunky`, `unresponsive`, `hurtbox`
- **Reads as:** Hits that look close land; grazes miss the player
- **Fails as:** Pixel-exact whiffs and cheap shoulder hits
- **Verification check:** Debug-draw boxes in a capture; measured ratios match the data.
- **12-frame inspection cue:** Debug-draw boxes over 12 frames of a swing: frames 1-4 show the attack box equal to the mesh and a hit missing by a few pixels; frames 5-12 show the larger attack box registering the graze and the dodge input cancelling recovery. Pass: measured box ratios in the capture match data (±5 %); cancel accepted only inside the window.

![Hitbox Forgiveness & Input Cancelling — 12-frame before/after sheet](../assets/sheets/hitbox-forgiveness.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Player attack box` | 120-135 % of blade | Hits feel fair |
| `Player hurtbox` | 65-75 % of body | Near misses feel lucky |
| `Enemy attack box` | 90-100 % of visual | Enemies must not cheat |
| `Cancel window` | last 30-50 % of recovery | Responsive without animation spam |

### Unity (URP 6)

**Packages / APIs:** `BoxCollider/CapsuleCollider (trigger)`, `Physics.OverlapBoxNonAlloc`, `Animation Events`, `Gizmos`

- Keep hit/hurt shapes as data (ScriptableObject) separate from the mesh: attack box 120-135 % of the blade, player hurtbox ~70 % of the body.
- Query the attack box only on active frames with OverlapBoxNonAlloc.
- Animation Event opens a cancel window in recovery; buffered dodge/jump inputs inside it interrupt the attack.

```csharp
using UnityEngine;
[CreateAssetMenu] public class HitData : ScriptableObject { public Vector3 center, halfExtents; public float scale = 1.25f; }
public class AttackHitbox : MonoBehaviour {
  public HitData data; public LayerMask hurt; public bool active, cancelOpen;
  readonly Collider[] buf = new Collider[8];
  void FixedUpdate() {
    if (!active) return;
    int n = Physics.OverlapBoxNonAlloc(transform.TransformPoint(data.center), data.halfExtents * data.scale, buf, transform.rotation, hurt);
    for (int i = 0; i < n; i++) buf[i].GetComponentInParent<IDamageable>()?.Hit(this);
  }
  public void OpenCancel() => cancelOpen = true;               // Animation Event in recovery
  void OnDrawGizmos() { if (!data) return; Gizmos.matrix = transform.localToWorldMatrix; Gizmos.DrawWireCube(data.center, data.halfExtents * 2f * data.scale); }
}
public interface IDamageable { void Hit(AttackHitbox src); }
```

> **URP / Mobile trap:** OverlapBox in FixedUpdate at 50 Hz can skip a fast swing that crosses the target between steps; sweep (BoxCast from last to current pose) on active frames. Dedupe hits per swing (HashSet of victims) or multi-collider enemies take damage per collider.

### Three.js (r170+ / WebGL2)

**APIs:** `Box3 / OBB (three/addons/math/OBB.js)`, `Box3Helper (debug)`, `state machine flags`

- Define hit/hurt boxes in data, independent of mesh bounds; scale attack boxes up, hurtboxes down.
- On active frames transform the OBB with the weapon's matrixWorld and test against enemy hurt OBBs.
- Cancel window flags in recovery accept buffered dodge/jump.

```ts
import { OBB } from 'three/addons/math/OBB.js';
const atk = new OBB(new THREE.Vector3(0, 0, 0.6), new THREE.Vector3(0.15, 0.1, 0.6).multiplyScalar(1.25));
const hurt = new OBB(new THREE.Vector3(0, 0.9, 0), new THREE.Vector3(0.25, 0.9, 0.25).multiplyScalar(0.7));
const a = new OBB(), h = new OBB(), victims = new Set<object>();
export function activeFrame(weapon: THREE.Object3D, enemies: THREE.Object3D[]) {
  a.copy(atk).applyMatrix4(weapon.matrixWorld);
  for (const e of enemies) {
    if (victims.has(e)) continue;
    h.copy(hurt).applyMatrix4(e.matrixWorld);
    if (a.intersectsOBB(h)) { victims.add(e); dealDamage(e); }
  }
}
export const swingStart = () => victims.clear();
```

> **WebGL / Mobile trap:** OBB.applyMatrix4 bakes scale into halfSize; a scaled character root inflates every box silently, so ratios drift from data. Keep gameplay roots unscaled or divide out the scale. Debug with Box3Helper only in dev builds (it allocates lines per frame if recreated).

### Agent Brief
> Decouple collision from art: player hitboxes 125 % of the weapon, player hurtbox 70 % of the body, enemy hurtboxes 100 %; dodge cancels attack recovery after the active frames.

---

<a id="tactile-state-feedback"></a>
## 19. Tactile State Feedback & Reduced Motion

- **ID:** `tactile-state-feedback` · **Aliases:** Press · hover · disabled < 100 ms
- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=tactile-state-feedback
- **12-frame visual sheet (for vision agents & humans):** `assets/sheets/tactile-state-feedback.png`
- **Core idea:** Every press shows a visible response within 100 ms: sink, darken, shadow shrink, settle. Locked buttons say why. Reduced motion keeps the beats at half the distance.
- **Symptoms fixed:** `unresponsive`, `laggy button`, `double tap`, `no feedback`, `confusing`, `accessibility`
- **Reads as:** Instant press, hover lift, a clear reason when disabled
- **Fails as:** 'Did my tap count?' double taps; silent locked buttons
- **Verification check:** At 60 fps, the first visual change lands ≤ 2 frames after touch.
- **12-frame inspection cue:** High-speed capture of a tap, 12 frames: frames 1-4 show the button unchanged for 4-6 frames after the finger lands (tween delay); frames 5-12 show the press on the touch frame and a quick spring back; disabled taps show a toast. Pass: first visual change ≤ 2 frames after touch at 60 fps; disabled taps always produce a reason.

![Tactile State Feedback & Reduced Motion — 12-frame before/after sheet](../assets/sheets/tactile-state-feedback.png)

### Starter Parameters

| Parameter | Range | Why |
| --- | --- | --- |
| `Press scale` | 0.92-0.96 | Visible at arm's length |
| `Response latency` | ≤ 2 frames | Feels physical |
| `Spring back` | k 300-500, d 24-32 | Snappy, minimal wobble |
| `Reduced motion` | ≤ 50 % distance, no shake | Accessibility |

### Unity (URP 6)

**Packages / APIs:** `UnityEngine.EventSystems (IPointerDownHandler/IPointerUpHandler)`, `AccessibilitySettings or own reduced-motion flag`

- Implement IPointerDownHandler: scale to 0.94 in the same frame (no tween in), spring back on up.
- Disabled buttons still receive taps: show a toast with the reason instead of doing nothing.
- Respect a reduced-motion setting: halve distances, remove shake.

```csharp
using UnityEngine;
using UnityEngine.EventSystems;
public class TactileButton : MonoBehaviour, IPointerDownHandler, IPointerUpHandler {
  public bool interactable = true; public string disabledReason = "Need 3 more stars";
  public static bool ReducedMotion;
  float target = 1f, scale = 1f, vel;
  public void OnPointerDown(PointerEventData e) {
    if (!interactable) { Toast.Show(disabledReason); return; }
    scale = target = ReducedMotion ? 0.97f : 0.94f;            // same-frame response
    transform.localScale = Vector3.one * scale; }
  public void OnPointerUp(PointerEventData e) => target = 1f;
  void Update() {                                               // critically-ish damped spring back
    float k = 400f, d = 28f;
    vel += (k * (target - scale) - d * vel) * Time.unscaledDeltaTime;
    scale += vel * Time.unscaledDeltaTime; transform.localScale = Vector3.one * scale;
  } }
```

> **URP / Mobile trap:** uGUI Button's built-in Color Tint has a 0.1 s fade by default and Animation transitions add an Animator per button (costly in long lists); set Transition to None and drive feedback yourself. Use unscaledDeltaTime so menus still respond while the game is paused (timeScale 0).

### Three.js (r170+ / WebGL2)

**APIs:** `Raycaster (3D buttons)`, `pointerdown events`, `matchMedia('(prefers-reduced-motion: reduce)')`

- On pointerdown raycast to the 3D button and scale it immediately (no transition).
- Spring back on pointerup in the render loop.
- Read prefers-reduced-motion and scale effects down.

```ts
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let pressed: THREE.Object3D | null = null, vel = 0;
renderer.domElement.addEventListener('pointerdown', (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(buttons, false)[0]; if (!hit) return;
  if (hit.object.userData.disabled) return toast(hit.object.userData.reason);
  pressed = hit.object; pressed.scale.setScalar(reduced ? 0.97 : 0.94);   // this frame
});
addEventListener('pointerup', () => { pressed = null; });
export function buttonsUpdate(dt: number) {
  for (const b of buttons) { if (b === pressed) continue; vel += (400 * (1 - b.scale.x) - 28 * vel) * dt; b.scale.setScalar(b.scale.x + vel * dt); }
}
```

> **WebGL / Mobile trap:** Without CSS touch-action: none on the canvas, mobile browsers wait for gesture disambiguation and pointerdown arrives late or is cancelled by scroll; also add -webkit-tap-highlight-color: transparent. One shared vel variable for many buttons cross-couples them: store per-button velocity in userData.

### Agent Brief
> All tappable elements: pressed state in the same frame (scale 0.94, −2 px, darker, shadow shrink), hover lift on pointer devices, a disabled tap explains why, spring release; reduced motion halves distance and removes shake.
