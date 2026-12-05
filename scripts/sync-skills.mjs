#!/usr/bin/env node
// Generates skills/game-craft/references/*.md and skills/game-craft/scripts/catalog.json
// directly from showcase/src/content/{categories,terms,perf}.ts (+ optional recipes.json)
// so the interactive showcase and agent skills never drift.
//
// Usage:
//   node scripts/sync-skills.mjs          # write generated files
//   node scripts/sync-skills.mjs --check  # fail if generated files are out of date

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, "..")
const checkMode = process.argv.includes("--check")

const { CATEGORIES } = await import(path.join(ROOT, "showcase/src/content/categories.ts"))
const { TERMS } = await import(path.join(ROOT, "showcase/src/content/terms.ts"))
const { PERF_GROUPS } = await import(path.join(ROOT, "showcase/src/content/perf.ts"))

const recipesPath = path.join(ROOT, "showcase/src/content/recipes.json")
const RECIPES = fs.existsSync(recipesPath) ? JSON.parse(fs.readFileSync(recipesPath, "utf8")) : {}

const CAT_FILE = {
  anim: "01-animation-rigging.md",
  feel: "02-game-feel-juice.md",
  light: "03-lighting-atmosphere.md",
  shader: "04-shaders-surfaces.md",
  camera: "05-camera-staging.md",
  vfx: "06-vfx-living-worlds.md",
  proc: "07-procedural-craft.md",
  render: "08-rendering-tricks.md",
}

const outputs = new Map()

// 1. Machine-readable catalog for craft-lookup.mjs
outputs.set(
  path.join(ROOT, "skills/game-craft/scripts/catalog.json"),
  JSON.stringify({ version: "1.0.0", categories: CATEGORIES, terms: TERMS, perfGroups: PERF_GROUPS, recipes: RECIPES }, null, 2) + "\n",
)

// 2. Per-category reference sheets (including 12-frame contact sheet preview + deep Unity URP & Three.js code!)
for (const cat of CATEGORIES) {
  const list = TERMS.filter((t) => t.cat === cat.id)
  const lines = [
    `# ${cat.name} (${list.length} Techniques)`,
    ``,
    `> ${cat.blurb}`,
    ``,
    `## Index`,
    ``,
    `| # | ID | Technique | 12-Frame Sheet | Reads as | Fails as |`,
    `| --- | --- | --- | --- | --- | --- |`,
    ...list.map(
      (t) =>
        `| ${String(t.n).padStart(2, "0")} | \`${t.id}\` | [${t.name}](#${t.id}) | [Sheet](../assets/sheets/${t.id}.png) | ${t.reads} | ${t.fails} |`,
    ),
    ``,
  ]
  for (const t of list) {
    const r = RECIPES[t.id]
    lines.push(`---`)
    lines.push(``)
    lines.push(`<a id="${t.id}"></a>`)
    lines.push(`## ${String(t.n).padStart(2, "0")}. ${t.name}`)
    lines.push(``)
    lines.push(`- **ID:** \`${t.id}\` · **Aliases:** ${t.alias}`)
    lines.push(`- **Live interactive demo:** https://atakankarsli.github.io/game-craft/?term=${t.id}`)
    lines.push(`- **12-frame visual sheet (for vision agents & humans):** \`assets/sheets/${t.id}.png\``)
    lines.push(`- **Core idea:** ${t.hook}`)
    lines.push(`- **Symptoms fixed:** ${t.symptoms.map((s) => `\`${s}\``).join(", ")}`)
    lines.push(`- **Reads as:** ${t.reads}`)
    lines.push(`- **Fails as:** ${t.fails}`)
    lines.push(`- **Verification check:** ${t.check}`)
    if (r?.visualCheck) lines.push(`- **12-frame inspection cue:** ${r.visualCheck}`)
    lines.push(``)
    lines.push(`![${t.name} — 12-frame before/after sheet](../assets/sheets/${t.id}.png)`)
    lines.push(``)

    if (r?.params?.length) {
      lines.push(`### Starter Parameters`)
      lines.push(``)
      lines.push(`| Parameter | Range | Why |`)
      lines.push(`| --- | --- | --- |`)
      for (const [k, v, why] of r.params) lines.push(`| \`${k}\` | ${v} | ${why} |`)
      lines.push(``)
    }

    lines.push(`### Unity (URP 6)`)
    lines.push(``)
    if (r?.unity) {
      if (r.unity.packages?.length) lines.push(`**Packages / APIs:** ${r.unity.packages.map((p) => `\`${p}\``).join(", ")}`)
      lines.push(``)
      for (const s of r.unity.steps || []) lines.push(`- ${s}`)
      if (r.unity.code) {
        lines.push(``)
        lines.push("```" + (r.unity.lang || "csharp"))
        lines.push(r.unity.code.trimEnd())
        lines.push("```")
      }
      if (r.unity.gotcha) lines.push(``, `> **URP / Mobile trap:** ${r.unity.gotcha}`)
    } else {
      lines.push(t.unity)
    }
    lines.push(``)

    lines.push(`### Three.js (r170+ / WebGL2)`)
    lines.push(``)
    if (r?.three) {
      if (r.three.apis?.length) lines.push(`**APIs:** ${r.three.apis.map((a) => `\`${a}\``).join(", ")}`)
      lines.push(``)
      for (const s of r.three.steps || []) lines.push(`- ${s}`)
      if (r.three.code) {
        lines.push(``)
        lines.push("```" + (r.three.lang || "ts"))
        lines.push(r.three.code.trimEnd())
        lines.push("```")
      }
      if (r.three.gotcha) lines.push(``, `> **WebGL / Mobile trap:** ${r.three.gotcha}`)
    } else {
      lines.push(t.three)
    }
    lines.push(``)

    lines.push(`### Agent Brief`)
    lines.push(`> ${t.prompt}`)
    lines.push(``)
  }
  outputs.set(path.join(ROOT, "skills/game-craft/references", CAT_FILE[cat.id]), lines.join("\n"))
}

// 3. Companion 26 mobile performance checks
{
  const lines = [
    `# Mobile Performance Companion Checklist (26 Checks)`,
    ``,
    `These 26 GPU, memory, draw-call, and thermal checks pair with the 65 craft techniques without overlap. Check them whenever a visual upgrade raises fill-rate, batch count, or mobile watts.`,
    ``,
  ]
  for (const g of PERF_GROUPS) {
    lines.push(`## ${g.name}`)
    lines.push(``)
    for (const [name, desc] of g.items) lines.push(`- **${name}:** ${desc}`)
    lines.push(``)
  }
  outputs.set(path.join(ROOT, "skills/game-craft/references/09-mobile-perf-companion.md"), lines.join("\n"))
}

// 4. Symptom → Technique Triage Matrix
{
  const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))
  const lines = [
    `# Symptom Triage Map`,
    ``,
    `Match what looks or feels wrong in the running game to the exact named technique(s), 12-frame visual sheet, and verification check. Or run:`,
    ``,
    "```bash",
    `node <skill-dir>/scripts/craft-lookup.mjs --symptom "<what looks wrong>"`,
    "```",
    ``,
    `| Symptom / Complaint | Technique(s) | Reference |`,
    `| --- | --- | --- |`,
  ]
  const bySymptom = new Map()
  for (const t of TERMS) {
    for (const s of t.symptoms) {
      const key = s.trim().toLowerCase()
      if (!bySymptom.has(key)) bySymptom.set(key, [])
      bySymptom.get(key).push(t)
    }
  }
  for (const [sym, list] of [...bySymptom.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const names = list.map((t) => `\`${t.id}\` (${t.name})`).join(", ")
    const refs = [...new Set(list.map((t) => `[${catById[t.cat].short}](${CAT_FILE[t.cat]})`))].join(", ")
    lines.push(`| ${sym} | ${names} | ${refs} |`)
  }
  lines.push(``)
  outputs.set(path.join(ROOT, "skills/game-craft/references/triage.md"), lines.join("\n"))
}

let dirty = 0
for (const [file, content] of outputs) {
  const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null
  if (checkMode) {
    if (existing !== content) {
      console.error(`OUT OF SYNC: ${path.relative(ROOT, file)}`)
      dirty++
    }
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, content)
    console.log(`SYNC  ${path.relative(ROOT, file)}`)
  }
}

if (checkMode) {
  if (dirty > 0) {
    console.error(`${dirty} file(s) out of sync. Run: node scripts/sync-skills.mjs`)
    process.exit(1)
  }
  console.log(`PASS  all ${outputs.size} skill reference files match source (${Object.keys(RECIPES).length}/65 deep recipes)`)
}
