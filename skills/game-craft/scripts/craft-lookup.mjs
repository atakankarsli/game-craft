#!/usr/bin/env node
// Zero-dependency lookup CLI for the game-craft agent skill.
// Resolve and run from ANY project directory:
//   node <skill-dir>/scripts/craft-lookup.mjs --list
//   node <skill-dir>/scripts/craft-lookup.mjs --cat anim
//   node <skill-dir>/scripts/craft-lookup.mjs --symptom "floating"
//   node <skill-dir>/scripts/craft-lookup.mjs --id hitstop
//   node <skill-dir>/scripts/craft-lookup.mjs --brief hitstop,trauma-shake,magnet-loot
//   Add --json to any command for machine-readable output (includes sheet path, recipes, demo URL).

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const skillRoot = path.resolve(here, "..")
const catalog = JSON.parse(fs.readFileSync(path.join(here, "catalog.json"), "utf8"))
const { categories, terms, perfGroups, recipes = {} } = catalog
const catById = Object.fromEntries(categories.map((c) => [c.id, c]))
const termById = Object.fromEntries(terms.map((t) => [t.id, t]))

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

function enrich(t) {
  const relSheet = `assets/sheets/${t.id}.png`
  const absSheet = path.join(skillRoot, relSheet)
  return {
    ...t,
    categoryName: catById[t.cat].name,
    demo: `https://atakankarsli.github.io/game-craft/?term=${t.id}`,
    reference: `references/${CAT_FILE[t.cat]}#${t.id}`,
    sheet: relSheet,
    sheetPath: absSheet,
    sheetExists: fs.existsSync(absSheet),
    recipe: recipes[t.id] || null,
  }
}

const args = process.argv.slice(2)
const asJson = args.includes("--json")
const flagVal = (name) => {
  const i = args.indexOf(name)
  return i >= 0 && i + 1 < args.length ? args[i + 1] : null
}

function usage() {
  console.log(`game-craft lookup CLI (${terms.length} techniques · ${categories.length} categories · ${perfGroups.reduce((a, g) => a + g.items.length, 0)} mobile perf checks)

Usage:
  node craft-lookup.mjs --list
  node craft-lookup.mjs --cat <${categories.map((c) => c.id).join("|")}>
  node craft-lookup.mjs --symptom "<query>"
  node craft-lookup.mjs --id <term-id>
  node craft-lookup.mjs --brief <id1,id2,...>
  node craft-lookup.mjs --perf
  (append --json for machine-readable output)`)
}

function formatTerm(raw) {
  const t = enrich(raw)
  const lines = [
    `# ${String(t.n).padStart(2, "0")}. ${t.name} [${t.id}]`,
    `Category: ${t.categoryName} | Aliases: ${t.alias}`,
    `Visual 12-frame sheet (open with image reader): ${t.sheetPath}${t.sheetExists ? "" : " (not generated yet)"}`,
    `Interactive demo: ${t.demo}`,
    `Reference: ${path.join(skillRoot, "references", CAT_FILE[t.cat])}#${t.id}`,
    ``,
    `${t.hook}`,
    ``,
    `- Reads as: ${t.reads}`,
    `- Fails as: ${t.fails}`,
    `- Symptoms fixed: ${t.symptoms.join(", ")}`,
    `- Check: ${t.check}`,
  ]
  if (t.recipe) {
    const r = t.recipe
    if (r.visualCheck) lines.push(`- 12-frame visual check: ${r.visualCheck}`)
    if (r.params?.length) {
      lines.push(``, `## Starter Parameters`)
      for (const [k, v, why] of r.params) lines.push(`- ${k}: ${v} — ${why}`)
    }
    if (r.unity) {
      lines.push(``, `## Unity URP (${(r.unity.packages || []).join(", ") || "URP"})`)
      for (const s of r.unity.steps || []) lines.push(`- ${s}`)
      if (r.unity.code) lines.push("```" + (r.unity.lang || "csharp"), r.unity.code, "```")
      if (r.unity.gotcha) lines.push(`Gotcha: ${r.unity.gotcha}`)
    }
    if (r.three) {
      lines.push(``, `## Three.js (${(r.three.apis || []).join(", ") || "WebGL2"})`)
      for (const s of r.three.steps || []) lines.push(`- ${s}`)
      if (r.three.code) lines.push("```" + (r.three.lang || "ts"), r.three.code, "```")
      if (r.three.gotcha) lines.push(`Gotcha: ${r.three.gotcha}`)
    }
  } else {
    lines.push(`- Unity URP: ${t.unity}`)
    lines.push(`- Three.js: ${t.three}`)
  }
  lines.push(``, `Agent prompt:`, `${t.prompt}`)
  return lines.join("\n")
}

if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
  usage()
  process.exit(0)
}

if (args.includes("--list")) {
  if (asJson) {
    console.log(JSON.stringify(terms.map((t) => {
      const e = enrich(t)
      return { n: e.n, id: e.id, cat: e.cat, name: e.name, sheet: e.sheet, demo: e.demo, hasDeepRecipe: !!e.recipe }
    }), null, 2))
  } else {
    for (const c of categories) {
      const list = terms.filter((t) => t.cat === c.id)
      console.log(`\n## ${c.name} (${c.id}, ${list.length})`)
      for (const t of list) console.log(`  ${String(t.n).padStart(2, "0")}  ${t.id.padEnd(28)} ${t.name}`)
    }
  }
  process.exit(0)
}

if (args.includes("--perf")) {
  if (asJson) console.log(JSON.stringify(perfGroups, null, 2))
  else {
    for (const g of perfGroups) {
      console.log(`\n## ${g.name}`)
      for (const [name, desc] of g.items) console.log(`- ${name}: ${desc}`)
    }
  }
  process.exit(0)
}

const catId = flagVal("--cat")
if (catId) {
  if (!catById[catId]) {
    console.error(`Unknown category "${catId}". Valid: ${categories.map((c) => c.id).join(", ")}`)
    process.exit(1)
  }
  const list = terms.filter((t) => t.cat === catId).map(enrich)
  if (asJson) console.log(JSON.stringify(list, null, 2))
  else {
    console.log(`# ${catById[catId].name} (${list.length} techniques)\n${catById[catId].blurb}\n`)
    for (const t of list) {
      console.log(`- ${String(t.n).padStart(2, "0")} [${t.id}] ${t.name} — ${t.reads}`)
      console.log(`  Sheet: ${t.sheetPath} | Check: ${t.check}`)
    }
  }
  process.exit(0)
}

const id = flagVal("--id")
if (id) {
  const t = termById[id]
  if (!t) {
    console.error(`Unknown technique id "${id}". Run --list to see all ${terms.length} ids.`)
    process.exit(1)
  }
  console.log(asJson ? JSON.stringify(enrich(t), null, 2) : formatTerm(t))
  process.exit(0)
}

const symptom = flagVal("--symptom")
if (symptom) {
  const q = symptom.trim().toLowerCase()
  const tokens = q.split(/\s+/).filter(Boolean)
  const scored = terms
    .map((t) => {
      const hay = [t.id, t.name, t.alias, t.hook, t.reads, t.fails, ...t.symptoms].join(" ").toLowerCase()
      let score = 0
      for (const s of t.symptoms) {
        if (s.toLowerCase() === q) score += 10
        else if (s.toLowerCase().includes(q)) score += 6
      }
      if (t.name.toLowerCase().includes(q)) score += 5
      for (const tok of tokens) if (hay.includes(tok)) score += 2
      return { t: enrich(t), score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)

  if (asJson) console.log(JSON.stringify(scored.map((x) => x.t), null, 2))
  else if (scored.length === 0) {
    console.log(`No techniques matched "${symptom}". Try terms like "floating", "muddy", "strobing", "whiff", "shimmer", "robotic".`)
  } else {
    console.log(`Matches for "${symptom}" (${scored.length}):\n`)
    for (const { t } of scored) {
      console.log(`- ${String(t.n).padStart(2, "0")} [${t.id}] ${t.name} (${catById[t.cat].short})`)
      console.log(`  Sheet: ${t.sheetPath}`)
      console.log(`  Fixes: ${t.symptoms.slice(0, 5).join(", ")}`)
      console.log(`  Reads as: ${t.reads}`)
      console.log(`  Check: ${t.check}`)
    }
  }
  process.exit(0)
}

const briefArg = flagVal("--brief")
if (briefArg) {
  const ids = briefArg.split(",").map((s) => s.trim()).filter(Boolean)
  const missing = ids.filter((x) => !termById[x])
  if (missing.length) {
    console.error(`Unknown technique id(s): ${missing.join(", ")}`)
    process.exit(1)
  }
  const picked = ids.map((x) => enrich(termById[x]))
  if (asJson) {
    console.log(JSON.stringify(picked, null, 2))
    process.exit(0)
  }
  const lines = [
    `# Craft Brief (${picked.length} technique${picked.length > 1 ? "s" : ""})`,
    ``,
    `Open each listed 12-frame sheet with your image reader before implementing. Prove each technique with its numeric check and a before/after capture or frame strip.`,
    ``,
  ]
  picked.forEach((t, i) => {
    lines.push(`${i + 1}. **${t.name}** (\`${t.id}\` · ${t.categoryName})`)
    lines.push(`   - 12-frame sheet: ${t.sheetPath}`)
    lines.push(`   - Do: ${t.prompt}`)
    lines.push(`   - Reads as: ${t.reads}`)
    lines.push(`   - Never: ${t.fails}`)
    lines.push(`   - Unity URP: ${t.unity}`)
    lines.push(`   - Three.js: ${t.three}`)
    lines.push(`   - Check: ${t.check}`)
    lines.push(``)
  })
  lines.push(`Hand-in: before/after capture or labelled frame strip, measured result for every check above, lifecycle stress notes, and anything unchecked.`)
  console.log(lines.join("\n"))
  process.exit(0)
}

usage()
process.exit(1)
