# Verification Scorecard & Lifecycle Matrix

Use this compact template in your final hand-in for any `game-craft` change.

## 1. Scorecard

```markdown
### Craft Verification
- **Techniques:** <comma-separated IDs>
- **Runtime & build:** <engine / browser / resolution / build command>
- **Checks:**
  - `<technique-id>`: PASS | FAIL — <measured value vs threshold>
- **Evidence inspected:**
  - `<path/to/before-after.png>` — <what the pixels confirm>
  - `<path/to/frame-strip.png>` — <timestamps checked>
- **Lifecycle stress:**
  - Rapid spam (5× / 0.5 s): PASS | FAIL | N/A
  - Miss / no-hit path: PASS | FAIL | N/A
  - Pause / resume mid-effect: PASS | FAIL | N/A
  - Scene restart mid-effect: PASS | FAIL | N/A
  - Low/high dt (`1/20 s` & `1/120 s`): PASS | FAIL | N/A
- **Unchecked:** <real phone GPU/thermal, live audio loudness, human playtest feel>
```

## 2. What counts as a real defect (no vague vibes)

- **Valid defect:** `"At t = 0.24 s (frame 6), character's rear boot floats 11 px above step 3 while contact curve is active."`
- **Invalid defect:** `"Animation looks slightly off."`
- **Valid defect:** `"Spell burst on daylight grass measures 1.4:1 contrast; fails ≥ 3:1 readability floor."`
- **Invalid defect:** `"Particles could pop more."`
