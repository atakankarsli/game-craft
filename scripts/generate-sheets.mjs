#!/usr/bin/env node
// Generates 12-frame labelled contact/sprite sheets (4x3 grid) for every technique in docs/index.html
// so BOTH humans and vision-capable AI agents can inspect before/after & motion arcs in one read_file call.
//
// Usage:
//   node scripts/generate-sheets.mjs                   # generate all 65 sheets in parallel
//   node scripts/generate-sheets.mjs --term hitstop    # generate one sheet
//   node scripts/generate-sheets.mjs --cat anim        # generate one category
//   node scripts/generate-sheets.mjs --concurrency 4   # tune worker count (default 4)

import { execFileSync } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { createRequire } from "node:module"

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, "..")
const require = createRequire(path.join(ROOT, "showcase/package.json"))
const { chromium } = require("playwright-core")

const HTML = path.join(ROOT, "docs/index.html")
const OUT_DIR = path.join(ROOT, "skills/game-craft/assets/sheets")
const CATALOG_PATH = path.join(ROOT, "skills/game-craft/scripts/catalog.json")

const args = process.argv.slice(2)
const flagVal = (name) => {
  const i = args.indexOf(name)
  return i >= 0 && i + 1 < args.length ? args[i + 1] : null
}
const onlyTerm = flagVal("--term")
const onlyCat = flagVal("--cat")
const concurrency = Math.max(1, Math.min(8, Number(flagVal("--concurrency") || 4)))
const skipCompress = args.includes("--raw")

if (!fs.existsSync(HTML)) {
  console.error(`Missing ${HTML}. Run: bash scripts/check.sh --fast`)
  process.exit(1)
}
if (!fs.existsSync(CATALOG_PATH)) {
  console.error(`Missing ${CATALOG_PATH}. Run: node scripts/sync-skills.mjs`)
  process.exit(1)
}

const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"))
const catById = Object.fromEntries(catalog.categories.map((c) => [c.id, c]))
let targets = catalog.terms
if (onlyTerm) targets = targets.filter((t) => t.id === onlyTerm)
if (onlyCat) targets = targets.filter((t) => t.cat === onlyCat)
if (!targets.length) {
  console.error("No matching techniques found.")
  process.exit(1)
}

fs.mkdirSync(OUT_DIR, { recursive: true })

const server = http
  .createServer((req, res) => {
    fs.readFile(HTML, (e, d) => {
      if (e) { res.writeHead(500); res.end(String(e)); return }
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
      res.end(d)
    })
  })
  .listen(0, "127.0.0.1")
await new Promise((r) => server.once("listening", r))
const PORT = server.address().port
const browser = await chromium.launch({ channel: "chrome", headless: true })

async function captureSheet(page, term) {
  const cat = catById[term.cat]
  await page.goto(`http://127.0.0.1:${PORT}/?term=${encodeURIComponent(term.id)}`, { waitUntil: "load" })
  const labSel = `[data-slot="dialog-content"].lab`
  const canvasSel = `${labSel} canvas[data-demo="${term.id}"]`
  await page.waitForSelector(canvasSel, { timeout: 10000 })
  await page.waitForTimeout(320)

  // Inspect controls inside the Lab dialog
  const meta = await page.evaluate((labSel) => {
    const lab = document.querySelector(labSel)
    const segs = [...lab.querySelectorAll('[data-slot="segmented-control-item"]')].map((el, i) => ({
      i,
      label: el.textContent?.trim() || "",
      checked: el.hasAttribute("data-checked"),
    }))
    const sliders = [...lab.querySelectorAll('[data-slot="slider-thumb"]')].length
    const actionBtns = [...lab.querySelectorAll('.controls button.btn')].map((b) => b.textContent?.trim() || "")
    return { segs, sliders, actionBtns }
  }, labSel)

  const frames = [] // { dataUrl, badge, tone, ts }
  const snap = async (badge, tone, ts) => {
    const dataUrl = await page.evaluate((sel) => {
      const c = document.querySelector(sel)
      return c ? c.toDataURL("image/png") : null
    }, canvasSel)
    frames.push({ dataUrl, badge, tone, ts })
  }

  const triggerAction = async () => {
    const btn = page.locator(`${labSel} .controls button.btn`).first()
    if (await btn.count()) {
      await btn.click().catch(() => {})
    }
  }

  // Decide capture strategy:
  // A) Comparison SegmentedControl (default is NOT index 0 -> Row 1 = BEFORE mode[0], Rows 2-3 = AFTER default mode)
  const checkedSeg = meta.segs.find((s) => s.checked)
  const hasBeforeSeg = meta.segs.length >= 2 && checkedSeg && checkedSeg.i > 0

  if (hasBeforeSeg) {
    const beforeSeg = meta.segs[0]
    const afterSeg = checkedSeg
    // Switch to BEFORE mode (Row 1: 4 frames)
    await page.locator(`${labSel} [data-slot="segmented-control-item"]`).nth(beforeSeg.i).click()
    await page.waitForTimeout(260)
    await triggerAction()
    for (let i = 0; i < 4; i++) {
      if (i === 2) await triggerAction()
      await snap(`BEFORE · ${beforeSeg.label}`, "bad", `F${String(i + 1).padStart(2, "0")} · ${(i * 0.28).toFixed(2)}s`)
      if (i < 3) await page.waitForTimeout(280)
    }
    // Switch back to AFTER craft mode (Rows 2-3: 8 frames)
    await page.locator(`${labSel} [data-slot="segmented-control-item"]`).nth(afterSeg.i).click()
    await page.waitForTimeout(260)
    await triggerAction()
    for (let i = 0; i < 8; i++) {
      if (i === 4) await triggerAction()
      await snap(`AFTER · ${afterSeg.label}`, "good", `F${String(i + 5).padStart(2, "0")} · ${(i * 0.24).toFixed(2)}s`)
      if (i < 7) await page.waitForTimeout(240)
    }
  } else if (meta.sliders > 0 && meta.segs.length === 0) {
    // Slider-only demo: Row 1 at low/min baseline (click left edge of slider track), Rows 2-3 at default target
    const track = page.locator(`${labSel} [data-slot="slider-track"]`).first()
    const box = await track.boundingBox()
    if (box) {
      await page.mouse.click(box.x + 2, box.y + box.height / 2)
    }
    await page.waitForTimeout(300)
    await triggerAction()
    const lowVal = await page.locator(`${labSel} .slider-row .val`).first().textContent().catch(() => "low")
    for (let i = 0; i < 4; i++) {
      if (i === 2) await triggerAction()
      await snap(`LOW · ${lowVal?.trim() || "min"}`, "warn", `F${String(i + 1).padStart(2, "0")} · ${(i * 0.28).toFixed(2)}s`)
      if (i < 3) await page.waitForTimeout(280)
    }
    // Reload clean default for Rows 2-3
    await page.goto(`http://127.0.0.1:${PORT}/?term=${encodeURIComponent(term.id)}`, { waitUntil: "load" })
    await page.waitForSelector(canvasSel, { timeout: 10000 })
    await page.waitForTimeout(320)
    await triggerAction()
    const defVal = await page.locator(`${labSel} .slider-row .val`).first().textContent().catch(() => "target")
    for (let i = 0; i < 8; i++) {
      if (i === 4) await triggerAction()
      await snap(`TARGET · ${defVal?.trim() || "on"}`, "good", `F${String(i + 5).padStart(2, "0")} · ${(i * 0.24).toFixed(2)}s`)
      if (i < 7) await page.waitForTimeout(240)
    }
  } else {
    // Pure motion / multi-beat 12-frame sequence
    await triggerAction()
    for (let i = 0; i < 12; i++) {
      if (i === 6) await triggerAction()
      await snap(`MOTION · ${cat.short}`, "good", `F${String(i + 1).padStart(2, "0")} · ${(i * 0.20).toFixed(2)}s`)
      if (i < 11) await page.waitForTimeout(200)
    }
  }

  // Composite the 4x3 labelled contact sheet in-browser with crisp Geist/system typography
  const sheetUrl = await page.evaluate(async ({ term, cat, frames }) => {
    const COLS = 4, ROWS = 3
    const TW = 320, TH = 200, GAP = 12, PAD = 18, HEAD = 74, FOOT = 30
    const W = PAD * 2 + COLS * TW + (COLS - 1) * GAP
    const H = HEAD + ROWS * TH + (ROWS - 1) * GAP + FOOT + PAD

    const c = document.createElement("canvas")
    c.width = W; c.height = H
    const ctx = c.getContext("2d")

    // Obsidian shadcn poster background + subtle grid
    ctx.fillStyle = "#09090b"
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = "rgba(255,255,255,0.03)"
    for (let y = 12; y < H; y += 24) for (let x = 12; x < W; x += 24) ctx.fillRect(x, y, 1, 1)

    // Header
    ctx.fillStyle = "#0e1015"
    ctx.fillRect(0, 0, W, HEAD)
    ctx.strokeStyle = "rgba(255,255,255,0.10)"
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(0, HEAD - 0.5); ctx.lineTo(W, HEAD - 0.5); ctx.stroke()

    // Number + Category pill
    ctx.font = '700 12px "Geist Mono Variable", ui-monospace, monospace'
    ctx.fillStyle = "#a1a1aa"
    ctx.fillText(`#${String(term.n).padStart(2, "0")} / 65`, PAD, 26)

    // Category dot + label
    ctx.fillStyle = cat.color
    ctx.beginPath(); ctx.arc(PAD + 76, 22, 4.5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = "#e4e4e7"
    ctx.font = '600 12px "Geist Variable", system-ui, sans-serif'
    ctx.fillText(cat.name.toUpperCase(), PAD + 88, 26)

    // Title
    ctx.fillStyle = "#fafafa"
    ctx.font = '700 22px "Geist Variable", system-ui, sans-serif'
    ctx.fillText(term.name, PAD, 55)

    // Right-aligned Reads As / Fails As chips
    const rx = W - PAD
    ctx.textAlign = "right"
    ctx.font = '600 11.5px "Geist Variable", system-ui, sans-serif'
    ctx.fillStyle = "#34d399"
    ctx.fillText(`READS AS: ${term.reads.slice(0, 68)}`, rx, 28)
    ctx.fillStyle = "#f87171"
    ctx.fillText(`FAILS AS: ${term.fails.slice(0, 68)}`, rx, 51)
    ctx.textAlign = "left"

    // Load & draw all 12 frames
    const imgs = await Promise.all(frames.map((f) => new Promise((res) => {
      const im = new Image()
      im.onload = () => res(im)
      im.src = f.dataUrl
    })))

    for (let idx = 0; idx < 12; idx++) {
      const col = idx % COLS
      const row = Math.floor(idx / COLS)
      const x = PAD + col * (TW + GAP)
      const y = HEAD + 12 + row * (TH + GAP)
      const f = frames[idx]

      // Rounded clip card
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x, y, TW, TH, 8)
      ctx.clip()
      ctx.drawImage(imgs[idx], x, y, TW, TH)

      // Bottom-left timestamp + top-right mode badge
      const toneCol = f.tone === "bad" ? "#f87171" : f.tone === "warn" ? "#fbbf24" : "#34d399"

      // Frame stamp pill (bottom-right so it stays clear of canvas top-left state pills)
      ctx.font = '600 10px "Geist Mono Variable", ui-monospace, monospace'
      const label = `${f.ts} · ${f.badge}`
      const tw = Math.min(TW - 12, ctx.measureText(label).width + 18)
      const bx = x + TW - tw - 6, by = y + TH - 22
      ctx.fillStyle = "rgba(9, 11, 16, 0.88)"
      ctx.beginPath(); ctx.roundRect(bx, by, tw, 17, 4); ctx.fill()
      ctx.strokeStyle = toneCol + "66"
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.fillStyle = toneCol
      ctx.beginPath(); ctx.arc(bx + 7, by + 8.5, 2.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = "#f4f4f5"
      ctx.fillText(label, bx + 13, by + 11.5, tw - 17)
      ctx.restore()

      // Card border
      ctx.strokeStyle = f.tone === "bad" ? "rgba(248,113,113,0.34)" : f.tone === "warn" ? "rgba(251,191,36,0.32)" : "rgba(255,255,255,0.12)"
      ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.roundRect(x, y, TW, TH, 8); ctx.stroke()
    }

    // Footer bar
    ctx.font = '500 10.5px "Geist Mono Variable", ui-monospace, monospace'
    ctx.fillStyle = "#71717a"
    ctx.fillText(`CHECK: ${term.check.slice(0, 108)}`, PAD, H - 11)
    ctx.textAlign = "right"
    ctx.fillStyle = "#a1a1aa"
    ctx.fillText(`game-craft · 12-frame sheet · ?term=${term.id}`, W - PAD, H - 11)

    return c.toDataURL("image/png")
  }, { term, cat, frames })

  const outPath = path.join(OUT_DIR, `${term.id}.png`)
  const rawBuf = Buffer.from(sheetUrl.slice(sheetUrl.indexOf(",") + 1), "base64")
  if (!skipCompress) {
    // Use ffmpeg 256-color optimal PNG palette to keep sheets ultra-crisp & ~120-220 KB for fast git clones
    const tmpRaw = outPath + ".raw.png"
    const tmpPal = outPath + ".pal.png"
    fs.writeFileSync(tmpRaw, rawBuf)
    try {
      execFileSync("ffmpeg", ["-y", "-i", tmpRaw, "-vf", "palettegen=max_colors=256:stats_mode=single", tmpPal], { stdio: "ignore" })
      execFileSync("ffmpeg", ["-y", "-i", tmpRaw, "-i", tmpPal, "-lavfi", "paletteuse=dither=sierra2_4a", "-compression_level", "9", outPath], { stdio: "ignore" })
    } catch {
      fs.writeFileSync(outPath, rawBuf)
    } finally {
      fs.rmSync(tmpRaw, { force: true })
      fs.rmSync(tmpPal, { force: true })
    }
  } else {
    fs.writeFileSync(outPath, rawBuf)
  }
  const kb = Math.round(fs.statSync(outPath).size / 1024)
  console.log(`SHEET [${String(term.n).padStart(2, "0")}/65] ${term.id}.png (${kb} KB)`)
}

// Worker pool
let cursor = 0
const workers = Array.from({ length: Math.min(concurrency, targets.length) }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark", deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  while (cursor < targets.length) {
    const idx = cursor++
    await captureSheet(page, targets[idx])
  }
  await ctx.close()
})

await Promise.all(workers)
await browser.close()
server.close()
console.log(`\nDONE  Generated ${targets.length} 12-frame contact sheet(s) in ${OUT_DIR}`)
