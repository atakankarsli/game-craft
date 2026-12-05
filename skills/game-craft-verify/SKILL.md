---
name: game-craft-verify
description: Test and prove game-dev craft changes on their real runtime with before/after captures, labelled 12-frame strips, numeric checks, and lifecycle stress tests. Use after implementing animation, game feel, lighting, shader, camera, VFX, procedural, or rendering changes — before calling any visual or feel fix done.
license: MIT
compatibility: Engine-agnostic verification workflow. Uses whatever test runner, capture CLI, or image reader the host workspace provides.
metadata:
  author: atakankarsli
  version: "1.0.0"
---

# Game Craft Verify

**Never report a visual, motion, or feel fix as done from code inspection alone. Prove it on the running game with numbers and captures you opened.**

If the project already defines a native capture or verification gate (such as `scripts/check.sh`, `unity-check`, or a studio `verify` skill), drive that tool directly rather than inventing a parallel harness.

## Verification loop

1. **Scope the proof to what changed.**
   - Logic / math (IK solver, spring stability, spatial hash, WFC, fixed timestep): automated unit/property tests across edge-case `dt` values (`1/120 s` and `1/20 s`).
   - Motion / feel (smears, anticipation, hitstop, trauma shake, coyote time, magnet loot): normal-speed capture **plus** a labelled frame strip across the critical 300–800 ms window (stamped with frame numbers or timestamps).
   - Look / lighting / shader / VFX (chromatic shadows, rim light, triplanar, matcap, dissolve, flow map, daylight backdrop): deterministic before/after pair from the exact same camera, seed, and lighting state.
2. **Measure the technique's concrete check.** Read `references/measurements.md` (relative to this `SKILL.md`) for exact numeric thresholds by category. Label automated vs manual checks honestly.
3. **Run the lifecycle stress matrix.** Every interactive or VFX feature must survive:
   - **Rapid spam** (5× in 0.5 s: no stacked runaway scale, audio clipping, or unpooled spikes)
   - **Miss / zero-hit path** (no phantom hitstop or camera kick on whiff)
   - **Pause & resume mid-effect** (scaled vs unscaled time chosen intentionally)
   - **Restart / scene reload mid-effect** (no leaked tweens, stuck `timeScale = 0`, or orphaned particles)
   - **Frame-rate extremes** (`dt = 1/120 s` and `dt = 1/20 s`: springs stay stable, fixed-step accumulator clamped)
4. **Open and inspect every capture.**
   - Visually inspect each saved image or frame strip before writing your hand-in.
   - Name every defect by **region or timestamp + measurement** (e.g., `"frame 4 at 180 ms: rear sole floats 14 px above step 2"`), never vague adjectives.
   - Fix the largest mismatch, re-capture, and never silently weaken a target threshold.

## Hard rules

- Never pass on `0` executed tests, `0` matched frames, stale artifacts, or unopened screenshots.
- Keep headless/batchmode audio muted during automated runs.
- Label illustrative canvas studies separately from real engine captures.
- Mark anything not run on target hardware (real phone GPU, thermals, touch feel) explicitly as `UNCHECKED`.

## Output contract

Use the pass/fail template in `references/scorecard.md`:
- **Checks run:** exact commands, pass/fail counts, and measured number per technique.
- **Evidence inspected:** before/after captures or labelled frame strips you opened.
- **Lifecycle stress:** pass/fail status for spam, miss, pause, restart, and `dt` extremes.
- **Unchecked:** explicit list of hardware or live-play items still awaiting human sign-off.
