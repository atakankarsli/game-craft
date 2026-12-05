#!/usr/bin/env node
// Captures crisp looping GIFs, MP4s, and PNG posters directly from any of the 65 live canvas demos.
// Usage:
//   node scripts/capture-clip.mjs --term dissolve-ember --out ./clips --gif --mp4 --png
//   node scripts/capture-clip.mjs --readme   # refreshes README assets (hero screenshots + 6 demo GIFs)

import { execFileSync } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { createRequire } from "node:module"

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, "..")
const require = createRequire(path.join(ROOT, "showcase/package.json"))
const { chromium } = require("playwright-core")

const HTML = path.join(ROOT, "docs/index.html")
const args = process.argv.slice(2)
const flagVal = (name) => {
  const i = args.indexOf(name)
  return i >= 0 && i + 1 < args.length ? args[i + 1] : null
}

const isReadme = args.includes("--readme")
const termArg = flagVal("--term")
const outDir = path.resolve(flagVal("--out") || (isReadme ? path.join(ROOT, "assets") : path.join(ROOT, "clips")))
const wantGif = isReadme || args.includes("--gif") || (!args.includes("--mp4") && !args.includes("--png"))
const wantMp4 = args.includes("--mp4")
const wantPng = args.includes("--png")
const fps = Number(flagVal("--fps") || 18)
const seconds = Number(flagVal("--seconds") || 2.8)

if (!isReadme && !termArg) {
  console.log(`Usage:
  node scripts/capture-clip.mjs --term <id> [--out dir] [--gif] [--mp4] [--png] [--fps 18] [--seconds 2.8]
  node scripts/capture-clip.mjs --readme`)
  process.exit(0)
}

if (!fs.existsSync(HTML)) {
  console.error(`Missing built showcase at ${HTML}. Run: bash scripts/check.sh`)
  process.exit(1)
}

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

async function captureCanvasClip(termId, targetDir, { gif, mp4, png, clipFps, clipSec, widthPx = 480 }) {
  fs.mkdirSync(targetDir, { recursive: true })
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `gc-${termId}-`))
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark", deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  await page.goto(`http://127.0.0.1:${PORT}/?term=${encodeURIComponent(termId)}`, { waitUntil: "load" })
  await page.waitForSelector(`[data-slot="dialog-content"].lab canvas[data-demo="${termId}"]`, { timeout: 10000 })
  await page.waitForTimeout(450)

  const totalFrames = Math.max(12, Math.round(clipFps * clipSec))
  const intervalMs = Math.max(16, Math.round(1000 / clipFps))

  for (let i = 0; i < totalFrames; i++) {
    const dataUrl = await page.evaluate((id) => {
      const c = document.querySelector(`[data-slot="dialog-content"].lab canvas[data-demo="${id}"]`)
      return c ? c.toDataURL("image/png") : null
    }, termId)
    if (!dataUrl) throw new Error(`Canvas not found for ${termId}`)
    const buf = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64")
    fs.writeFileSync(path.join(tmp, `f_${String(i).padStart(4, "0")}.png`), buf)
    if (i < totalFrames - 1) await page.waitForTimeout(intervalMs)
  }

  if (png) {
    const mid = Math.floor(totalFrames * 0.45)
    fs.copyFileSync(path.join(tmp, `f_${String(mid).padStart(4, "0")}.png`), path.join(targetDir, `${termId}.png`))
    console.log(`PNG   ${path.join(targetDir, `${termId}.png`)}`)
  }

  if (gif) {
    const palette = path.join(tmp, "palette.png")
    const outGif = path.join(targetDir, `${termId}.gif`)
    execFileSync("ffmpeg", [
      "-y", "-framerate", String(clipFps), "-i", path.join(tmp, "f_%04d.png"),
      "-vf", `scale=${widthPx}:-1:flags=lanczos,palettegen=max_colors=128:stats_mode=diff`,
      palette,
    ], { stdio: "ignore" })
    execFileSync("ffmpeg", [
      "-y", "-framerate", String(clipFps), "-i", path.join(tmp, "f_%04d.png"), "-i", palette,
      "-lavfi", `scale=${widthPx}:-1:flags=lanczos [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=3`,
      "-loop", "0", outGif,
    ], { stdio: "ignore" })
    const kb = Math.round(fs.statSync(outGif).size / 1024)
    console.log(`GIF   ${outGif} (${kb} KB)`)
  }

  if (mp4) {
    const outMp4 = path.join(targetDir, `${termId}.mp4`)
    execFileSync("ffmpeg", [
      "-y", "-framerate", String(clipFps), "-i", path.join(tmp, "f_%04d.png"),
      "-vf", "scale=960:600:flags=lanczos",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart",
      outMp4,
    ], { stdio: "ignore" })
    const kb = Math.round(fs.statSync(outMp4).size / 1024)
    console.log(`MP4   ${outMp4} (${kb} KB)`)
  }

  await ctx.close()
  fs.rmSync(tmp, { recursive: true, force: true })
}

if (isReadme) {
  fs.mkdirSync(path.join(outDir, "demos"), { recursive: true })
  // 1. Dark hero screenshot
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 820 }, colorScheme: "dark", deviceScaleFactor: 2 })
    const page = await ctx.newPage()
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load" })
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(outDir, "hero-dark.png") })
    console.log(`HERO  ${path.join(outDir, "hero-dark.png")}`)
    await ctx.close()
  }
  // 2. Light mode Lighting section screenshot
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 780 }, colorScheme: "light", deviceScaleFactor: 2 })
    const page = await ctx.newPage()
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "load" })
    await page.waitForTimeout(600)
    await page.locator('[data-slot="tabs-tab"]', { hasText: "Lighting" }).click()
    await page.waitForTimeout(700)
    await page.evaluate(() => {
      const el = document.querySelector("#sec-light")
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 68, behavior: "instant" })
    })
    await page.waitForTimeout(700)
    await page.screenshot({ path: path.join(outDir, "hero-light.png") })
    console.log(`LIGHT ${path.join(outDir, "hero-light.png")}`)
    await ctx.close()
  }
  // 3. Interactive Lab dialog screenshot (Blend Shapes)
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 820 }, colorScheme: "dark", deviceScaleFactor: 2 })
    const page = await ctx.newPage()
    await page.goto(`http://127.0.0.1:${PORT}/?term=blend-shapes-lookat`, { waitUntil: "load" })
    await page.waitForTimeout(900)
    await page.locator('[data-slot="dialog-content"].lab [data-slot="accordion-trigger"]', { hasText: "Three.js recipe" }).click()
    await page.waitForTimeout(450)
    await page.screenshot({ path: path.join(outDir, "lab-dialog.png") })
    console.log(`LAB   ${path.join(outDir, "lab-dialog.png")}`)
    await ctx.close()
  }
  // 4. 6 signature animated GIFs for README gallery
  const featured = [
    ["ik-foot-locking", 16, 2.4, 420],
    ["smear-frames", 18, 2.2, 420],
    ["rim-fresnel", 15, 2.6, 420],
    ["matcap", 15, 2.8, 420],
    ["dissolve-ember", 16, 2.6, 420],
    ["flow-map-foam", 15, 2.4, 420],
  ]
  for (const [id, f, s, w] of featured) {
    await captureCanvasClip(id, path.join(outDir, "demos"), { gif: true, mp4: false, png: false, clipFps: f, clipSec: s, widthPx: w })
  }
} else {
  await captureCanvasClip(termArg, outDir, { gif: wantGif, mp4: wantMp4, png: wantPng, clipFps: fps, clipSec: seconds, widthPx: 480 })
}

await browser.close()
server.close()
