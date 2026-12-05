# Game Craft

**65 visual game-polish techniques you can see, build, and verify — for humans and coding agents.**

[![License: MIT](https://img.shields.io/badge/License-MIT-f97316.svg)](LICENSE)
[![skills.sh](https://skills.sh/b/atakankarsli/game-craft)](https://skills.sh/atakankarsli/game-craft)
[![Techniques](https://img.shields.io/badge/Techniques-65%20live%20demos%20%2B%2065%20sheets-18181b.svg)](https://atakankarsli.github.io/game-craft/)

**[Explore the 65 Live Demos](https://atakankarsli.github.io/game-craft/)** · **[Install the Skill](#install)** · **[12-Frame Agent Sheets](#12-frame-agent-sheets)** · **[All 65 Techniques](#all-65-techniques)**

[![Game Craft interactive showcase](assets/hero-dark.png)](https://atakankarsli.github.io/game-craft/)

---

## Install

Install both skills (`game-craft` and `game-craft-verify`) in one line for Claude Code, Codex, Cursor, Windsurf, Antigravity, or OpenCode:

```bash
npx skills add atakankarsli/game-craft
```

Or add as a Claude Code plugin marketplace:

```text
/plugin marketplace add atakankarsli/game-craft
/plugin install game-craft@game-craft
```

Then ask your agent:

> *"My character's feet slide on stairs and sword swings feel floaty. Use Game Craft to inspect the matching 12-frame sheets, implement the Unity URP / Three.js fixes, and verify before/after with measurements."*

---

## Live Interactive Demos (Zero Dependencies)

Every technique ships with a hand-coded, interactive `<canvas>` study with live OFF/ON toggles, parameter sliders, symptom search (`⌘K`), and a pinboard brief builder. Click any demo below to open its interactive Lab directly:

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://atakankarsli.github.io/game-craft/?term=ik-foot-locking"><img src="assets/demos/ik-foot-locking.gif" alt="IK Foot Locking" /></a><br/>
      <strong><a href="https://atakankarsli.github.io/game-craft/?term=ik-foot-locking">01 · IK &amp; Foot Locking</a></strong>
    </td>
    <td align="center" width="33%">
      <a href="https://atakankarsli.github.io/game-craft/?term=smear-frames"><img src="assets/demos/smear-frames.gif" alt="Smear Frames & Motion Arcs" /></a><br/>
      <strong><a href="https://atakankarsli.github.io/game-craft/?term=smear-frames">02 · Smear Frames</a></strong>
    </td>
    <td align="center" width="33%">
      <a href="https://atakankarsli.github.io/game-craft/?term=rim-fresnel"><img src="assets/demos/rim-fresnel.gif" alt="Contre-Jour Rim Light & Fresnel" /></a><br/>
      <strong><a href="https://atakankarsli.github.io/game-craft/?term=rim-fresnel">21 · Rim Light &amp; Fresnel</a></strong>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://atakankarsli.github.io/game-craft/?term=matcap"><img src="assets/demos/matcap.gif" alt="Single-Sample Matcap Shading" /></a><br/>
      <strong><a href="https://atakankarsli.github.io/game-craft/?term=matcap">30 · Single-Sample Matcap</a></strong>
    </td>
    <td align="center" width="33%">
      <a href="https://atakankarsli.github.io/game-craft/?term=dissolve-ember"><img src="assets/demos/dissolve-ember.gif" alt="Noise Dissolve + HDR Ember Edge" /></a><br/>
      <strong><a href="https://atakankarsli.github.io/game-craft/?term=dissolve-ember">46 · Noise Dissolve + Ember</a></strong>
    </td>
    <td align="center" width="33%">
      <a href="https://atakankarsli.github.io/game-craft/?term=flow-map-foam"><img src="assets/demos/flow-map-foam.gif" alt="Dual-Phase Flow Maps & Shoreline Foam" /></a><br/>
      <strong><a href="https://atakankarsli.github.io/game-craft/?term=flow-map-foam">47 · Dual-Phase Flow Maps</a></strong>
    </td>
  </tr>
</table>

---

## Why Coding Agents Make Games Look AI-Generated (And How This Fixes It)

Asking an agent for *"juicy combat"* or *"better lighting"* almost always produces linear tweens, grey ambient shadows, hard-locked cameras, and floating feet. **Game Craft** replaces vague adjectives with a **See → Build → Prove** workflow:

| Vague prompt | What models default to | Named craft brief | Measurable verification check |
| --- | --- | --- | --- |
| *"make movement smooth"* | Linear tweens, sliding soles, frozen legs | `ik-foot-locking` + `root-motion-additive` + `anticipation-overshoot` | Foot drift `< 1 cm` during stance; `5–10%` overshoot, `≤ 2` settles |
| *"make hits feel punchy"* | Uniform screen shake + white flash | `hitstop` + `trauma-shake` + `telegraphing` + `daylight-impact-backdrop` | `40–70 ms` crit freeze; `trauma²` decay; `≥ 3:1` daylight contrast |
| *"upgrade the lighting"* | Soot-grey shadows, flat silhouettes | `chromatic-shadows` + `rim-fresnel` + `hemisphere-ao` | Warm key → cool shadow hue shift; rim separates silhouette `≥ 2.5:1` |
| *"fix mobile camera"* | Vertical FOV lock crops 2/3 of sides | `portrait-fov-trap` + `camera-deadzone-lookahead` + `occluder-cutout` | Identical horizontal play-width across `16:9` and `9:16` |

---

## 12-Frame Agent Sheets

Text alone cannot teach an AI agent what anticipation, curved smears, or an HDR ember edge actually look like. Every one of the 65 techniques bundles a **12-frame labelled contact sheet** right inside `skills/game-craft/assets/sheets/<id>.png`:

- **Row 1 (`F01–F04`):** Broken default (`BEFORE` / `LOW`) with exact failure callouts
- **Rows 2–3 (`F05–F12`):** Target craft motion & shader progression (`AFTER` / `TARGET`) with timestamps and pass check

Vision-capable agents open only the 1–4 sheets for the techniques they select (zero context bloat), so both humans and agents share the exact same visual target before writing code:

<table>
  <tr>
    <td width="50%">
      <a href="https://atakankarsli.github.io/game-craft/?term=ik-foot-locking"><img src="skills/game-craft/assets/sheets/ik-foot-locking.png" alt="IK Foot Locking 12-frame before/after sheet" /></a>
    </td>
    <td width="50%">
      <a href="https://atakankarsli.github.io/game-craft/?term=dissolve-ember"><img src="skills/game-craft/assets/sheets/dissolve-ember.png" alt="Noise Dissolve + HDR Ember 12-frame before/after sheet" /></a>
    </td>
  </tr>
</table>

---

## What's Inside the Skill Package

| Skill | Purpose | Key Files |
| --- | --- | --- |
| **`game-craft`** | Diagnose by symptom, open the 12-frame visual sheet, implement with Unity URP & Three.js code recipes and banned defaults off. | [`SKILL.md`](skills/game-craft/SKILL.md) · [`triage.md`](skills/game-craft/references/triage.md) · [`craft-lookup.mjs`](skills/game-craft/scripts/craft-lookup.mjs) · 65 sheets |
| **`game-craft-verify`** | Prove visual, motion, and game-feel changes with before/after captures, labelled frame strips, numeric thresholds, and lifecycle stress tests. | [`SKILL.md`](skills/game-craft-verify/SKILL.md) · [`measurements.md`](skills/game-craft-verify/references/measurements.md) · [`scorecard.md`](skills/game-craft-verify/references/scorecard.md) |

### Zero-Dependency Agent Lookup CLI

Agents never need to ingest all 65 techniques at once. The bundled CLI resolves symptoms, prints Unity URP & Three.js snippets, returns the exact 12-frame sheet path, and composes multi-technique briefs:

```bash
# Diagnose by observable symptom
node skills/game-craft/scripts/craft-lookup.mjs --symptom "floating"

# Inspect one technique (includes 12-frame sheet path, Unity URP + Three.js code, check)
node skills/game-craft/scripts/craft-lookup.mjs --id dissolve-ember

# Build a combined multi-technique brief
node skills/game-craft/scripts/craft-lookup.mjs --brief hitstop,trauma-shake,magnet-loot
```

[![Interactive Lab dialog showing Unity & Three.js recipes](assets/lab-dialog.png)](https://atakankarsli.github.io/game-craft/?term=blend-shapes-lookat)

---

## Agent Compatibility & Installation

```bash
# List included skills before installing
npx skills add atakankarsli/game-craft --list

# Install for a specific agent (add -g for global scope)
npx skills add atakankarsli/game-craft -a claude-code
npx skills add atakankarsli/game-craft -a codex
npx skills add atakankarsli/game-craft -a cursor
npx skills add atakankarsli/game-craft -a antigravity

# Update or remove
npx skills update
npx skills remove game-craft game-craft-verify
```

| Host / Agent | `npx skills` flag | Project path | Global path | Notes |
| --- | --- | --- | --- | --- |
| **Claude Code** | `-a claude-code` | `.claude/skills/` | `~/.claude/skills/` | Also supports `/plugin marketplace add atakankarsli/game-craft` |
| **Codex** | `-a codex` | `.agents/skills/` | `~/.agents/skills/` | Native discovery via `SKILL.md` |
| **Cursor** | `-a cursor` | `.agents/skills/` | `~/.cursor/skills/` | Native discovery via `SKILL.md` |
| **Windsurf** | `-a windsurf` | `.windsurf/skills/` | `~/.codeium/windsurf/skills/` | Native discovery via `SKILL.md` |
| **Antigravity / Gemini** | `-a antigravity` | `.agents/skills/` | `~/.gemini/config/skills/` | Symlink-compatible with `astack` |
| **OpenCode** | `-a opencode` | `.agents/skills/` | `~/.config/opencode/skills/` | Native discovery via `SKILL.md` |

> **Honest scope & verification:**
> - **Interactive demos (65/65):** hand-written illustrative `<canvas>` studies with zero external assets, verified across dark/light/mobile viewports with Playwright.
> - **Engine recipes (65/65):** verified against primary **Unity 6 (URP 17, Cinemachine 3.1.8, Animation Rigging 1.3, Shader Graph 17)** and **Three.js r187 (`three@0.187`, `postprocessing@6.39`, `meshoptimizer@1.3`, `troika@0.54`)** docs. All 63 TypeScript snippets type-checked against real library typings; 25 standalone C# snippets compiled against Unity 6000.5's C# compiler; the remaining 21 package-dependent C# snippets and 21 HLSL/GLSL shader snippets are doc-verified (compile inside your target project).
> - **Other engines:** math, 12-frame visual targets, and numeric checks adapt cleanly to Godot, Blender, or Rive. A companion 26-item mobile GPU/thermal checklist lives in [`09-mobile-perf-companion.md`](skills/game-craft/references/09-mobile-perf-companion.md).

---

## All 65 Techniques

Click any technique to launch its live interactive Lab, open its 12-frame agent sheet, or jump straight to its Unity URP & Three.js code recipes.

<details open>
<summary><strong>Animation & Rigging (10)</strong> — How bodies move, plant, overlap and hold poses.</summary>

| # | Technique (Live Demo) | Agent Sheet | Unity & Three.js | Reads as |
| --- | --- | --- | --- | --- |
| 01 | [**Inverse Kinematics & Foot Locking**](https://atakankarsli.github.io/game-craft/?term=ik-foot-locking) | [12-frame sheet](skills/game-craft/assets/sheets/ik-foot-locking.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#ik-foot-locking) | Feet plant on every step and stay pinned under weight |
| 02 | [**Smear Frames & Motion Arcs**](https://atakankarsli.github.io/game-craft/?term=smear-frames) | [12-frame sheet](skills/game-craft/assets/sheets/smear-frames.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#smear-frames) | One fast, directional stroke that follows a clean arc |
| 03 | [**Anticipation, Overshoot & Settle**](https://atakankarsli.github.io/game-craft/?term=anticipation-overshoot) | [12-frame sheet](skills/game-craft/assets/sheets/anticipation-overshoot.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#anticipation-overshoot) | Wind-up, fast commit, 5–10 % overshoot, one settle |
| 04 | [**Second-Order Springs & Follow-Through**](https://atakankarsli.github.io/game-craft/?term=spring-follow-through) | [12-frame sheet](skills/game-craft/assets/sheets/spring-follow-through.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#spring-follow-through) | Parts keep moving a beat after the body stops, then settle |
| 05 | [**Volume-Preserving Squash & Stretch**](https://atakankarsli.github.io/game-craft/?term=squash-stretch-volume) | [12-frame sheet](skills/game-craft/assets/sheets/squash-stretch-volume.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#squash-stretch-volume) | Rubbery stretch in flight, squash on contact, constant mass |
| 06 | [**Stepped Keys / Animating on 2s**](https://atakankarsli.github.io/game-craft/?term=stepped-on-twos) | [12-frame sheet](skills/game-craft/assets/sheets/stepped-on-twos.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#stepped-on-twos) | Crisp poses that snap, against a smooth camera |
| 07 | [**Root Motion & Additive Masked Layers**](https://atakankarsli.github.io/game-craft/?term=root-motion-additive) | [12-frame sheet](skills/game-craft/assets/sheets/root-motion-additive.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#root-motion-additive) | Legs keep their stride while the torso reacts on top |
| 08 | [**Blend Shapes & Procedural Look-At**](https://atakankarsli.github.io/game-craft/?term=blend-shapes-lookat) | [12-frame sheet](skills/game-craft/assets/sheets/blend-shapes-lookat.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#blend-shapes-lookat) | Eyes track, blink irregularly, expressions blend smoothly |
| 09 | [**Motion Matching & Inertialization**](https://atakankarsli.github.io/game-craft/?term=motion-matching-inertialization) | [12-frame sheet](skills/game-craft/assets/sheets/motion-matching-inertialization.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#motion-matching-inertialization) | Instant response with no visible pop or mushy blend |
| 10 | [**Line of Action & Contrapposto**](https://atakankarsli.github.io/game-craft/?term=line-of-action) | [12-frame sheet](skills/game-craft/assets/sheets/line-of-action.png) | [Recipes](skills/game-craft/references/01-animation-rigging.md#line-of-action) | One readable curve, opposed hips and shoulders, weight on one leg |

</details>

<details>
<summary><strong>Game Feel & Juice (9)</strong> — Timing tricks that make inputs, hits and rewards land.</summary>

| # | Technique (Live Demo) | Agent Sheet | Unity & Three.js | Reads as |
| --- | --- | --- | --- | --- |
| 11 | [**Hitstop / Freeze Frame**](https://atakankarsli.github.io/game-craft/?term=hitstop) | [12-frame sheet](skills/game-craft/assets/sheets/hitstop.png) | [Recipes](skills/game-craft/references/02-game-feel-juice.md#hitstop) | A crisp beat of contact, then knockback |
| 12 | [**Coyote Time & Jump Buffering**](https://atakankarsli.github.io/game-craft/?term=coyote-jump-buffer) | [12-frame sheet](skills/game-craft/assets/sheets/coyote-jump-buffer.png) | [Recipes](skills/game-craft/references/02-game-feel-juice.md#coyote-jump-buffer) | Late presses still jump; early presses fire on landing |
| 13 | [**Telegraphing: Windup → Active → Recovery**](https://atakankarsli.github.io/game-craft/?term=telegraphing) | [12-frame sheet](skills/game-craft/assets/sheets/telegraphing.png) | [Recipes](skills/game-craft/references/02-game-feel-juice.md#telegraphing) | Readable warning, fair hit window, clear punish moment |
| 14 | [**Trauma² Perlin Screen Shake**](https://atakankarsli.github.io/game-craft/?term=trauma-shake) | [12-frame sheet](skills/game-craft/assets/sheets/trauma-shake.png) | [Recipes](skills/game-craft/references/02-game-feel-juice.md#trauma-shake) | Heavy, smooth rumble that scales with the hit and fades |
| 15 | [**Choreographed Stagger & Pitch Ladder**](https://atakankarsli.github.io/game-craft/?term=stagger-pitch-ladder) | [12-frame sheet](skills/game-craft/assets/sheets/stagger-pitch-ladder.png) | [Recipes](skills/game-craft/references/02-game-feel-juice.md#stagger-pitch-ladder) | A rhythmic cascade with a rising musical build |
| 16 | [**Magnetized Loot: Pop · Hover · Zip · Punch**](https://atakankarsli.github.io/game-craft/?term=magnet-loot) | [12-frame sheet](skills/game-craft/assets/sheets/magnet-loot.png) | [Recipes](skills/game-craft/references/02-game-feel-juice.md#magnet-loot) | Burst, short hang, accelerating zip, a counter bump per coin |
| 17 | [**I-Frames & Soft Target Assist**](https://atakankarsli.github.io/game-craft/?term=iframes-target-assist) | [12-frame sheet](skills/game-craft/assets/sheets/iframes-target-assist.png) | [Recipes](skills/game-craft/references/02-game-feel-juice.md#iframes-target-assist) | Dodges that should work do; near-miss attacks land |
| 18 | [**Hitbox Forgiveness & Input Cancelling**](https://atakankarsli.github.io/game-craft/?term=hitbox-forgiveness) | [12-frame sheet](skills/game-craft/assets/sheets/hitbox-forgiveness.png) | [Recipes](skills/game-craft/references/02-game-feel-juice.md#hitbox-forgiveness) | Hits that look close land; grazes miss the player |
| 19 | [**Tactile State Feedback & Reduced Motion**](https://atakankarsli.github.io/game-craft/?term=tactile-state-feedback) | [12-frame sheet](skills/game-craft/assets/sheets/tactile-state-feedback.png) | [Recipes](skills/game-craft/references/02-game-feel-juice.md#tactile-state-feedback) | Instant press, hover lift, a clear reason when disabled |

</details>

<details>
<summary><strong>Lighting & Atmosphere (9)</strong> — Where light comes from, what colour it is, how air carries it.</summary>

| # | Technique (Live Demo) | Agent Sheet | Unity & Three.js | Reads as |
| --- | --- | --- | --- | --- |
| 20 | [**Chromatic Shadows: Warm Key, Cool Fill**](https://atakankarsli.github.io/game-craft/?term=chromatic-shadows) | [12-frame sheet](skills/game-craft/assets/sheets/chromatic-shadows.png) | [Recipes](skills/game-craft/references/03-lighting-atmosphere.md#chromatic-shadows) | Lit side warm, shadow side cool and still colourful |
| 21 | [**Contre-Jour Rim Light & Fresnel**](https://atakankarsli.github.io/game-craft/?term=rim-fresnel) | [12-frame sheet](skills/game-craft/assets/sheets/rim-fresnel.png) | [Recipes](skills/game-craft/references/03-lighting-atmosphere.md#rim-fresnel) | A thin bright contour on the side facing the backlight |
| 22 | [**Aerial Perspective & Height Fog**](https://atakankarsli.github.io/game-craft/?term=aerial-perspective) | [12-frame sheet](skills/game-craft/assets/sheets/aerial-perspective.png) | [Recipes](skills/game-craft/references/03-lighting-atmosphere.md#aerial-perspective) | Far planes lighter, cooler and softer; fog pooling low |
| 23 | [**Wrapped Lighting & Warm Terminator**](https://atakankarsli.github.io/game-craft/?term=wrapped-lighting) | [12-frame sheet](skills/game-craft/assets/sheets/wrapped-lighting.png) | [Recipes](skills/game-craft/references/03-lighting-atmosphere.md#wrapped-lighting) | A soft terminator with a warm, saturated band |
| 24 | [**Crepuscular God Rays & Dust Motes**](https://atakankarsli.github.io/game-craft/?term=god-rays) | [12-frame sheet](skills/game-craft/assets/sheets/god-rays.png) | [Recipes](skills/game-craft/references/03-lighting-atmosphere.md#god-rays) | Beams cut by branches, motes glinting inside them |
| 25 | [**Hemisphere Bounce & Warm-Tinted AO**](https://atakankarsli.github.io/game-craft/?term=hemisphere-ao) | [12-frame sheet](skills/game-craft/assets/sheets/hemisphere-ao.png) | [Recipes](skills/game-craft/references/03-lighting-atmosphere.md#hemisphere-ao) | Undersides take the ground colour; crevices are warm and soft |
| 26 | [**Contact Shadows & Altitude-Scaled Blobs**](https://atakankarsli.github.io/game-craft/?term=contact-shadows) | [12-frame sheet](skills/game-craft/assets/sheets/contact-shadows.png) | [Recipes](skills/game-craft/references/03-lighting-atmosphere.md#contact-shadows) | Objects sit on the ground; jump height reads from the shadow |
| 27 | [**Motivated Practicals & Inverse-Square Pools**](https://atakankarsli.github.io/game-craft/?term=practicals-inverse-square) | [12-frame sheet](skills/game-craft/assets/sheets/practicals-inverse-square.png) | [Recipes](skills/game-craft/references/03-lighting-atmosphere.md#practicals-inverse-square) | Bright pools under each lamp, fading into the dark |
| 28 | [**Key-to-Fill Lighting Ratio**](https://atakankarsli.github.io/game-craft/?term=key-fill-ratio) | [12-frame sheet](skills/game-craft/assets/sheets/key-fill-ratio.png) | [Recipes](skills/game-craft/references/03-lighting-atmosphere.md#key-fill-ratio) | A deliberate mood: soft and friendly, or carved and dramatic |

</details>

<details>
<summary><strong>Shaders & Surfaces (9)</strong> — Surface looks, colour discipline and stylised rendering.</summary>

| # | Technique (Live Demo) | Agent Sheet | Unity & Three.js | Reads as |
| --- | --- | --- | --- | --- |
| 29 | [**World-Space Triplanar Mapping**](https://atakankarsli.github.io/game-craft/?term=triplanar) | [12-frame sheet](skills/game-craft/assets/sheets/triplanar.png) | [Recipes](skills/game-craft/references/04-shaders-surfaces.md#triplanar) | Uniform texel density on every slope |
| 30 | [**Single-Sample Matcap Shading**](https://atakankarsli.github.io/game-craft/?term=matcap) | [12-frame sheet](skills/game-craft/assets/sheets/matcap.png) | [Recipes](skills/game-craft/references/04-shaders-surfaces.md#matcap) | A rich, art-directed material at almost zero cost |
| 31 | [**Radial / Transferred Foliage Normals**](https://atakankarsli.github.io/game-craft/?term=radial-foliage-normals) | [12-frame sheet](skills/game-craft/assets/sheets/radial-foliage-normals.png) | [Recipes](skills/game-craft/references/04-shaders-surfaces.md#radial-foliage-normals) | Canopies with big painterly light and shadow masses |
| 32 | [**Bayer Ordered Dithering**](https://atakankarsli.github.io/game-craft/?term=bayer-dither) | [12-frame sheet](skills/game-craft/assets/sheets/bayer-dither.png) | [Recipes](skills/game-craft/references/04-shaders-surfaces.md#bayer-dither) | A smooth fade with correct depth and no sorting pops |
| 33 | [**Notan 3-Value Grouping & Chroma Floor**](https://atakankarsli.github.io/game-craft/?term=notan-chroma-floor) | [12-frame sheet](skills/game-craft/assets/sheets/notan-chroma-floor.png) | [Recipes](skills/game-craft/references/04-shaders-surfaces.md#notan-chroma-floor) | Big light and dark shapes first, saturated colour inside them |
| 34 | [**Filmic Highlight Roll-Off & Split Toning**](https://atakankarsli.github.io/game-craft/?term=filmic-rolloff) | [12-frame sheet](skills/game-craft/assets/sheets/filmic-rolloff.png) | [Recipes](skills/game-craft/references/04-shaders-surfaces.md#filmic-rolloff) | Bright areas roll softly to white with colour intact |
| 35 | [**Inverted-Hull Ink & Painterly Dab Pass**](https://atakankarsli.github.io/game-craft/?term=inverted-hull-outline) | [12-frame sheet](skills/game-craft/assets/sheets/inverted-hull-outline.png) | [Recipes](skills/game-craft/references/04-shaders-surfaces.md#inverted-hull-outline) | Clean ink contours and inner lines, painterly fills |
| 36 | [**Subsurface Scattering (Backlit)**](https://atakankarsli.github.io/game-craft/?term=subsurface-scattering) | [12-frame sheet](skills/game-craft/assets/sheets/subsurface-scattering.png) | [Recipes](skills/game-craft/references/04-shaders-surfaces.md#subsurface-scattering) | A warm glow through thin, soft materials when backlit |
| 37 | [**Colour Script, Halation & Chromatic Offset**](https://atakankarsli.github.io/game-craft/?term=colour-script-halation) | [12-frame sheet](skills/game-craft/assets/sheets/colour-script-halation.png) | [Recipes](skills/game-craft/references/04-shaders-surfaces.md#colour-script-halation) | Each beat a distinct mood; lights glow like film |

</details>

<details>
<summary><strong>Camera & Staging (8)</strong> — Lenses, framing and keeping the hero readable.</summary>

| # | Technique (Live Demo) | Agent Sheet | Unity & Three.js | Reads as |
| --- | --- | --- | --- | --- |
| 38 | [**Focal Length Compression & Dolly Zoom**](https://atakankarsli.github.io/game-craft/?term=focal-dolly-zoom) | [12-frame sheet](skills/game-craft/assets/sheets/focal-dolly-zoom.png) | [Recipes](skills/game-craft/references/05-camera-staging.md#focal-dolly-zoom) | Deliberate depth: spacious wide, or compressed heroic tele |
| 39 | [**Portrait 9:16 FOV Trap**](https://atakankarsli.github.io/game-craft/?term=portrait-fov-trap) | [12-frame sheet](skills/game-craft/assets/sheets/portrait-fov-trap.png) | [Recipes](skills/game-craft/references/05-camera-staging.md#portrait-fov-trap) | The same width of world in portrait as in landscape |
| 40 | [**Camera Deadzone & Velocity Look-Ahead**](https://atakankarsli.github.io/game-craft/?term=camera-deadzone-lookahead) | [12-frame sheet](skills/game-craft/assets/sheets/camera-deadzone-lookahead.png) | [Recipes](skills/game-craft/references/05-camera-staging.md#camera-deadzone-lookahead) | A calm camera that moves with intent and shows the way |
| 41 | [**Tilt-Shift Miniature & DOF Band**](https://atakankarsli.github.io/game-craft/?term=tilt-shift-dof) | [12-frame sheet](skills/game-craft/assets/sheets/tilt-shift-dof.png) | [Recipes](skills/game-craft/references/05-camera-staging.md#tilt-shift-dof) | A cosy miniature with one sharp band of focus |
| 42 | [**Multi-Plane Depth & Parallax**](https://atakankarsli.github.io/game-craft/?term=multiplane-parallax) | [12-frame sheet](skills/game-craft/assets/sheets/multiplane-parallax.png) | [Recipes](skills/game-craft/references/05-camera-staging.md#multiplane-parallax) | A deep layered world, foreground framing the action |
| 43 | [**Camera Occluder Cutout**](https://atakankarsli.github.io/game-craft/?term=occluder-cutout) | [12-frame sheet](skills/game-craft/assets/sheets/occluder-cutout.png) | [Recipes](skills/game-craft/references/05-camera-staging.md#occluder-cutout) | The hero always visible; walls stay solid |
| 44 | [**150 px Silhouette Test & Figure-Ground**](https://atakankarsli.github.io/game-craft/?term=silhouette-test) | [12-frame sheet](skills/game-craft/assets/sheets/silhouette-test.png) | [Recipes](skills/game-craft/references/05-camera-staging.md#silhouette-test) | Every character recognisable by outline alone at gameplay scale |
| 45 | [**Thirds, Lead Room & Planimetric Symmetry**](https://atakankarsli.github.io/game-craft/?term=composition-thirds) | [12-frame sheet](skills/game-craft/assets/sheets/composition-thirds.png) | [Recipes](skills/game-craft/references/05-camera-staging.md#composition-thirds) | Deliberate framing: motion with room, or symmetry on purpose |

</details>

<details>
<summary><strong>VFX & Living Worlds (8)</strong> — Effects, water and the small life that sells a world.</summary>

| # | Technique (Live Demo) | Agent Sheet | Unity & Three.js | Reads as |
| --- | --- | --- | --- | --- |
| 46 | [**Noise Dissolve + HDR Ember Edge**](https://atakankarsli.github.io/game-craft/?term=dissolve-ember) | [12-frame sheet](skills/game-craft/assets/sheets/dissolve-ember.png) | [Recipes](skills/game-craft/references/06-vfx-living-worlds.md#dissolve-ember) | A glowing burning edge eating through the object |
| 47 | [**Dual-Phase Flow Maps & Shoreline Foam**](https://atakankarsli.github.io/game-craft/?term=flow-map-foam) | [12-frame sheet](skills/game-craft/assets/sheets/flow-map-foam.png) | [Recipes](skills/game-craft/references/06-vfx-living-worlds.md#flow-map-foam) | Water curling around obstacles with foam at the edges |
| 48 | [**Tapered Ribbon Trails & Velocity Sparks**](https://atakankarsli.github.io/game-craft/?term=ribbon-trails) | [12-frame sheet](skills/game-craft/assets/sheets/ribbon-trails.png) | [Recipes](skills/game-craft/references/06-vfx-living-worlds.md#ribbon-trails) | A continuous tapered streak with directional sparks |
| 49 | [**Depth-Faded Soft Particles**](https://atakankarsli.github.io/game-craft/?term=soft-particles) | [12-frame sheet](skills/game-craft/assets/sheets/soft-particles.png) | [Recipes](skills/game-craft/references/06-vfx-living-worlds.md#soft-particles) | Volumes that sit in the space and blend with surfaces |
| 50 | [**Global Wind Field & Gust Bands**](https://atakankarsli.github.io/game-craft/?term=wind-field) | [12-frame sheet](skills/game-craft/assets/sheets/wind-field.png) | [Recipes](skills/game-craft/references/06-vfx-living-worlds.md#wind-field) | Rolling gusts you can watch cross the field |
| 51 | [**Analytic SDF Shapes & Smooth-Min**](https://atakankarsli.github.io/game-craft/?term=sdf-smin) | [12-frame sheet](skills/game-craft/assets/sheets/sdf-smin.png) | [Recipes](skills/game-craft/references/06-vfx-living-worlds.md#sdf-smin) | Organic, liquid joins between shapes |
| 52 | [**Daylight Impact Backdrop**](https://atakankarsli.github.io/game-craft/?term=daylight-impact-backdrop) | [12-frame sheet](skills/game-craft/assets/sheets/daylight-impact-backdrop.png) | [Recipes](skills/game-craft/references/06-vfx-living-worlds.md#daylight-impact-backdrop) | Spells and hits that pop on bright daytime ground |
| 53 | [**Ambient Fauna & Responsive Detail**](https://atakankarsli.github.io/game-craft/?term=ambient-fauna) | [12-frame sheet](skills/game-craft/assets/sheets/ambient-fauna.png) | [Recipes](skills/game-craft/references/06-vfx-living-worlds.md#ambient-fauna) | The world reacts to the player and idles on its own |

</details>

<details>
<summary><strong>Procedural Craft (6)</strong> — Algorithms that grow terrain, scatter, layouts and crowds.</summary>

| # | Technique (Live Demo) | Agent Sheet | Unity & Three.js | Reads as |
| --- | --- | --- | --- | --- |
| 54 | [**Perlin, Simplex & Worley Noise**](https://atakankarsli.github.io/game-craft/?term=noise-fields) | [12-frame sheet](skills/game-craft/assets/sheets/noise-fields.png) | [Recipes](skills/game-craft/references/07-procedural-craft.md#noise-fields) | The right organic pattern for terrain, clouds, stone or water |
| 55 | [**Domain Warping f(p + f(p))**](https://atakankarsli.github.io/game-craft/?term=domain-warping) | [12-frame sheet](skills/game-craft/assets/sheets/domain-warping.png) | [Recipes](skills/game-craft/references/07-procedural-craft.md#domain-warping) | Swirling, flowing, painterly organic patterns |
| 56 | [**Poisson-Disc Sampling**](https://atakankarsli.github.io/game-craft/?term=poisson-disc) | [12-frame sheet](skills/game-craft/assets/sheets/poisson-disc.png) | [Recipes](skills/game-craft/references/07-procedural-craft.md#poisson-disc) | Natural forests and props, evenly spaced but organic |
| 57 | [**Wave Function Collapse**](https://atakankarsli.github.io/game-craft/?term=wfc) | [12-frame sheet](skills/game-craft/assets/sheets/wfc.png) | [Recipes](skills/game-craft/references/07-procedural-craft.md#wfc) | Coherent, hand-made-looking layouts that obey your rules |
| 58 | [**SDF Sculpting & Plane-Cut Rocks**](https://atakankarsli.github.io/game-craft/?term=sdf-plane-cut-rocks) | [12-frame sheet](skills/game-craft/assets/sheets/sdf-plane-cut-rocks.png) | [Recipes](skills/game-craft/references/07-procedural-craft.md#sdf-plane-cut-rocks) | Chiselled stone with crisp lit facets |
| 59 | [**Boids Flocking**](https://atakankarsli.github.io/game-craft/?term=boids) | [12-frame sheet](skills/game-craft/assets/sheets/boids.png) | [Recipes](skills/game-craft/references/07-procedural-craft.md#boids) | Fluid schools and flocks that react as one |

</details>

<details>
<summary><strong>Rendering Tricks (6)</strong> — Engine-level geometry, filtering, culling and fixed-step wins.</summary>

| # | Technique (Live Demo) | Agent Sheet | Unity & Three.js | Reads as |
| --- | --- | --- | --- | --- |
| 60 | [**Trim Sheets & Shared-Material Architecture**](https://atakankarsli.github.io/game-craft/?term=trim-sheets) | [12-frame sheet](skills/game-craft/assets/sheets/trim-sheets.png) | [Recipes](skills/game-craft/references/08-rendering-tricks.md#trim-sheets) | Rich, varied buildings from one texture and one material |
| 61 | [**Hi-Z Depth-Pyramid Occlusion Culling**](https://atakankarsli.github.io/game-craft/?term=hi-z-occlusion) | [12-frame sheet](skills/game-craft/assets/sheets/hi-z-occlusion.png) | [Recipes](skills/game-craft/references/08-rendering-tricks.md#hi-z-occlusion) | Dense cities that only pay for what you can see |
| 62 | [**MSDF / SDF Typography**](https://atakankarsli.github.io/game-craft/?term=msdf-typography) | [12-frame sheet](skills/game-craft/assets/sheets/msdf-typography.png) | [Recipes](skills/game-craft/references/08-rendering-tricks.md#msdf-typography) | Crisp text at every size, cheap outlines and glows |
| 63 | [**Mipmapping & Anisotropic Filtering**](https://atakankarsli.github.io/game-craft/?term=mip-aniso) | [12-frame sheet](skills/game-craft/assets/sheets/mip-aniso.png) | [Recipes](skills/game-craft/references/08-rendering-tricks.md#mip-aniso) | Stable, crisp ground textures all the way to the horizon |
| 64 | [**Meshlets & Cluster LOD**](https://atakankarsli.github.io/game-craft/?term=meshlets-cluster-lod) | [12-frame sheet](skills/game-craft/assets/sheets/meshlets-cluster-lod.png) | [Recipes](skills/game-craft/references/08-rendering-tricks.md#meshlets-cluster-lod) | Seamless detail that follows the camera |
| 65 | [**Spatial Hashing & Fixed-Timestep Interpolation**](https://atakankarsli.github.io/game-craft/?term=spatial-hash-fixed-timestep) | [12-frame sheet](skills/game-craft/assets/sheets/spatial-hash-fixed-timestep.png) | [Recipes](skills/game-craft/references/08-rendering-tricks.md#spatial-hash-fixed-timestep) | Many interacting objects; smooth motion at any display rate |

</details>

---

## Local Development & Clip Export

```bash
# Run the interactive showcase locally
cd showcase && npm install && npm run dev

# Sync single-source terms + Unity/Three.js recipes -> skill references
node scripts/sync-skills.mjs

# Regenerate 12-frame agent contact sheets (single term or all 65)
node scripts/generate-sheets.mjs --term dissolve-ember
node scripts/generate-sheets.mjs

# Export a crisp 960x600 MP4 / GIF / PNG clip for any technique
node scripts/capture-clip.mjs --term hitstop --mp4 --gif --png

# Run the complete offline validation + Playwright 65-demo test gate
bash scripts/check.sh
```

Built with React, TypeScript, Tailwind CSS, and `@ui-sdk/react`. Visual explainers that inspired the bar: *easings.net*, *Red Blob Games*, *Bartosz Ciechanowski*, *The Book of Shaders*, and *Inigo Quilez*.

## License

[MIT](LICENSE) © 2026 Atakan Karsli
