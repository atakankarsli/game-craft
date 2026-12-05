---
name: game-craft
description: Diagnose, build, and polish games using 65 named craft techniques with 12-frame visual contact sheets, Unity URP and Three.js code recipes, and measurable checks. Use for sliding feet, robotic UI, weak hits, muddy shadows, flat silhouettes, strobing swings, camera jitter, shaders, VFX, lighting, or procedural worlds.
license: MIT
compatibility: Node.js 18+ for the optional lookup CLI. Image inspection of 12-frame sheets and engine execution use tools provided by the host agent.
metadata:
  author: atakankarsli
  version: "1.0.0"
---

# Game Craft

**Replace vague aesthetics ("juicy", "cinematic", "polished") with named studio techniques, 12-frame visual targets, concrete Unity URP / Three.js recipes, and measurable checks.**

Models default to linear tweens, grey ambient shadows, hard-locked cameras, unpooled particles, and floating feet. Every pass here starts from an observable symptom, opens the technique's 12-frame visual sheet so you *see* the target motion/look, builds with real engine code, and proves the result with a measurement.

## Step 0: Look up ONLY what you need (zero context bloat)

Never load all 65 techniques into context. Run the zero-dependency lookup CLI resolved relative to this `SKILL.md` directory:

```bash
node <skill-dir>/scripts/craft-lookup.mjs --symptom "floating"
node <skill-dir>/scripts/craft-lookup.mjs --id hitstop
node <skill-dir>/scripts/craft-lookup.mjs --cat vfx
node <skill-dir>/scripts/craft-lookup.mjs --brief hitstop,trauma-shake,magnet-loot
```

Or read **only** the matching reference file (relative to this `SKILL.md`):

| Job / Symptom | Read |
| --- | --- |
| Triage by symptom ("skating", "muddy", "whiff", "shimmer", "flat") | `references/triage.md` |
| Foot locking, smears, anticipation/overshoot, springs, squash, on-2s, look-at | `references/01-animation-rigging.md` |
| Hitstop, trauma shake, coyote/buffer, telegraphs, magnet loot, rolling counters | `references/02-game-feel-juice.md` |
| Chromatic shadows, Fresnel rim, aerial haze, wrapped lighting, god rays, AO | `references/03-lighting-atmosphere.md` |
| Triplanar, matcaps, radial foliage normals, Bayer dither, notan, filmic, SSS | `references/04-shaders-surfaces.md` |
| Dolly zoom, portrait FOV, deadzone/look-ahead, tilt-shift, parallax, occluder | `references/05-camera-staging.md` |
| Noise dissolve + ember, dual-phase flow maps, ribbons, soft particles, wind | `references/06-vfx-living-worlds.md` |
| Perlin/Simplex/Worley, domain warping, Poisson-disc, WFC, plane-cut SDF, boids | `references/07-procedural-craft.md` |
| Trim sheets, Hi-Z occlusion, MSDF text, mip/aniso, meshlets, spatial hash | `references/08-rendering-tricks.md` |
| Mobile GPU / draw-call / thermal companion checklist (26 checks) | `references/09-mobile-perf-companion.md` |

## Step 1: See the target (12-frame visual sheets)

Every one of the 65 techniques includes a bundled 12-frame labelled contact sheet at:

```text
<skill-dir>/assets/sheets/<id>.png
```

- **If your host supports image reading:** open ONLY the 1–4 selected `assets/sheets/<id>.png` files before writing code. Row 1 shows the broken baseline (`BEFORE` / `LOW`); Rows 2–3 show the target craft progression (`AFTER` / `TARGET`) with timestamps and pass criteria. Never open all 65 images at once.
- **If your host has no image reader:** follow the `Reads as`, `Fails as`, parameter table, and `Check` fields in the matching reference doc.
- Hosted interactive live demos for humans: `https://atakankarsli.github.io/game-craft/?term=<id>`.

## Step 2: Diagnose → Contract → Build → Verify

1. **Diagnose from the live game.** Inspect the running build, frame, or clip first. Name the observable symptom and map it to 1–4 techniques via `references/triage.md` or `craft-lookup.mjs`.
2. **Lock a checkable contract.** For each technique, record `Reads as`, `Fails as`, target parameters, and its numeric `Check`.
3. **Implement with banned defaults off.**
   - **No linear tweens or dead stops** on gameplay UI/props: use anticipation, fast commit, 5–10% overshoot, and 1–2 settles.
   - **No grey/black ambient shadows:** split warm key from cool/tinted fill so colour survives in shadow.
   - **Simulation never waits on juice:** hitstop, flashes, particles, and counters subscribe to authoritative gameplay events and never gate rules or outcomes.
   - **Pool transient VFX and audio voices:** warm pools on load; zero per-frame allocations inside active loops.
   - **Calibrate intensity to the audience:** for action/arcade games, hitstop (`40–70 ms`) and quadratic trauma shake land crits and bosses; for calmer, puzzle, or older-adult audiences, reserve shake and haptics strictly for crits, bosses, and win climaxes — ordinary hits get a flash and small punch only.
   - **"Faster" means overlapping beats**, never time-scaling animations into frantic sped-up noise.
   - **Protect mobile & portrait framing:** lock horizontal FOV when adapting 16:9 to 9:16; keep silhouette contrast `≥ 3:1` and MSDF text crisp at arm's length.
   - Recipes target **Unity (URP 6 / C# / HLSL / Animation Rigging / Cinemachine 3)** and **Three.js (r170+ / WebGL2 / GLSL)**; adapt the same math and invariants cleanly when working in Godot, Blender, or Rive.
4. **Prove every change before hand-in.** Run the companion **`game-craft-verify`** skill (or the workspace's own verification skill / `scripts/check.sh` if present) to capture before/after evidence, check every technique's numeric threshold, and test lifecycle stress cases.

## Output contract

Hand back:
- **Techniques applied:** IDs, sheet paths inspected, and modified files.
- **Evidence:** before/after capture or labelled frame strip + measured result for every `Check`.
- **Decisions & reversal:** parameter or look calls made and how to reverse them.
- **Unchecked:** hardware or human-feel items not yet tested on device.
