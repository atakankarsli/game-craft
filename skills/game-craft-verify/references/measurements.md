# Craft Verification Measurements

Concrete instruments and pass/fail thresholds to pair with `game-craft` implementations. Measure what you changed; never substitute subjective adjectives for numbers.

## 1. Animation & Rigging

| Technique | Instrument | Pass threshold |
| --- | --- | --- |
| IK Foot Locking | World-space foot position delta during stance frames | `< 1 cm` drift; sole-to-step gap `< 2 cm` on stairs/slopes |
| Smear Frames | Frame-stepped swing contact sheet | No consecutive weapon gap `> 1×` weapon width without a curved smear wedge |
| Anticipation & Overshoot | Velocity curve sampled from frame positions | Negative counter-move dip (`≤ 7%` distance), `5–10%` overshoot peak, settle in `≤ 2` swings |
| Second-Order Springs | Position trace after root stops | Tips trail `150–400 ms`, overshoot `< 30%`, bone segment length constant (`± 0.5%`) |
| Squash & Stretch | `scaleX * scaleY` (2D) or `scaleX * scaleY * scaleZ` (3D) | `1.00 ± 0.02` every frame; stretch `≤ 1.35`, landing squash `≥ 0.60` for 1–2 frames |
| Stepped on 2s | Frame-step character pose vs camera/VFX delta | Character pose updates every 2nd frame; camera and particles move every frame |
| Root Motion + Additive Mask | Foot contact position during upper-body recoil | `< 1 cm` skate during locomotion + simultaneous upper-body trigger |
| Blend Shapes & Look-At | Eye/head angle telemetry & blink interval log | Eyes clamped `± 25°`, head `± 15°`, irregular blinks every `2–5 s` (`100–140 ms` duration) |

## 2. Game Feel & Juice

| Technique | Instrument | Pass threshold |
| --- | --- | --- |
| Hitstop | Unscaled-time delta during hit freeze | `40–70 ms` on heavy/crit hits (`0 ms` on light hits for calm audiences); `timeScale` guaranteed `1.0` after |
| Trauma Shake | Peak translation/rotation vs `trauma²` | `trauma` clamped `[0, 1]`, decays to `0` cleanly, zero linear drift or stuck offset |
| Coyote Time & Jump Buffer | Automated input harness late/early by `100 ms` | Late ledge jumps (`≤ 100 ms`) and early landings (`≤ 120 ms`) succeed `100%` of trials |
| Telegraphing | Frame sheet from wind-up start to active hitbox | Distinct wind-up pose + readable cue `≥ 250 ms` before active damage frame |
| Magnet Loot & Rolling Counter | State check on reward grant vs animation end | Authoritative inventory updates immediately; rolling HUD reaches exact value within `0.8 s` |

## 3. Lighting & Shaders

| Technique | Instrument | Pass threshold |
| --- | --- | --- |
| Chromatic Shadows | Sampled RGB/hue on lit ground vs cast shadow | Shadow shifts cooler/hue-offset from warm key; saturation does not collapse to neutral grey |
| Rim Light / Fresnel | Luminance sample along backlit silhouette vs dusk bg | Rim band separates silhouette by `≥ 2.5:1` contrast without blowing out interior |
| Triplanar Mapping | Texel aspect ratio on horizontal vs vertical cliff face | Aspect ratio within `1.0 ± 0.15` on `90°` slopes |
| Notan & Chroma Floor | 3-value threshold preview + OKLCH chroma check | Foreground reads in 3 grouped values at `30×19` squint resolution; accents above `0.08` chroma |
| Filmic Roll-Off | Channel clip check on `> 2.0 EV` emissive/sun | Smooth desaturation toward white; zero neon-yellow/cyan channel clipping |

## 4. Camera, VFX, Procedural & Rendering

| Technique | Instrument | Pass threshold |
| --- | --- | --- |
| Portrait FOV Lock | Horizontal world coverage in `16:9` vs `9:16` | Identical horizontal play-width (`± 2%`) across portrait and landscape |
| Deadzone + Look-Ahead | Camera-X vs Player-X trace during micro-jitter | Zero camera movement while player stays inside deadzone; smooth lead-room flip on turn |
| Daylight Impact Backdrop | Peak spell luminance vs ground luminance | Contrast ratio `≥ 3.0:1` on bright daylight grass/sand |
| Noise Dissolve + Ember | Frame strip at thresholds `0.2, 0.5, 0.8` | Bright bloom-triggering rim along cut contour; zero sudden pop-out |
| Poisson-Disc Scatter | Minimum pairwise distance across `N` points | `minDist ≥ r` for `100%` of pairs; no grid periodicity |
| Fixed Timestep + Interpolation | Motion smoothness at `12 Hz` physics / `60 Hz` render | Zero frame jitter on interpolated transform; accumulator clamped against spiral-of-death |
| Spatial Hash | Pairwise check count vs brute-force `N(N-1)/2` | `> 80%` reduction at `N ≥ 100` with identical collision results |
