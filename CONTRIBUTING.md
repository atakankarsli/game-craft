# Contributing to Game Craft

We welcome new studio craft techniques, engine recipes (Unity URP, Three.js / WebGL / TSL, Godot 4, Blender, Rive), and sharper live canvas demos.

## Single Source of Truth

All 65 techniques live in `showcase/src/content/terms.ts` (plus deep engine recipes in `showcase/src/content/recipes.json`) and their live canvas demos live in `showcase/src/demos/`.

The agent skill references (`skills/game-craft/references/*.md`), lookup CLI catalog (`skills/game-craft/scripts/catalog.json`), 12-frame agent contact sheets (`skills/game-craft/assets/sheets/*.png`), and single-file static showcase (`docs/index.html`) are all generated cleanly from that single source.

## Adding or Improving a Technique

1. **Add or update the technique** in `showcase/src/content/terms.ts` (and deep code recipes in `showcase/src/content/recipes.json`):
   - Give it concrete **Symptoms**, **Reads as**, **Fails as**, **Unity URP**, **Three.js**, and a **numeric Verification Check** (no subjective fluff).
2. **Build or upgrade its live canvas demo** in `showcase/src/demos/<category>.ts`:
   - Zero external image/video dependencies.
   - Include an OFF vs ON `SegmentedControl` or meaningful parameter slider so the contrast is unmistakable.
3. **Regenerate skills, sheets, and showcase:**
   ```bash
   node scripts/sync-skills.mjs
   bash scripts/check.sh --fast
   node scripts/generate-sheets.mjs --term <your-term-id>
   ```
4. **Run the full verification gate before opening a PR:**
   ```bash
   bash scripts/check.sh
   ```
   All 40 Playwright assertions (65/65 rich & animating canvases, deep-links, zero console errors, zero external requests) and all skill frontmatter/sync checks must pass.
