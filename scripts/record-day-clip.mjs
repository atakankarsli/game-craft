#!/usr/bin/env node
// Records a crisp 1080x864 (5:4) 9-second BEFORE -> AFTER daily explainer MP4 for any Game Craft term.
// Designed to be instantly legible muted on X / mobile feeds:
//   - Top bar: DAY XX / 60 pill + Term Name + dynamic BEFORE / AFTER state badge
//   - Center stage: live interactive canvas rendered edge-to-edge at 1080x674 (native 1.6:1, Retina 2x)
//   - Bottom bar: Problem (BEFORE) -> Fix (AFTER) + "Ask your agent" cue + progress bar
//
// Usage:
//   node scripts/record-day-clip.mjs --day 1 --term ik-foot-locking --out ../Logs/agent/game-craft-campaign/day-01/day-01-ik-foot-locking.mp4

import { spawn } from "node:child_process"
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
const CATALOG_PATH = path.join(ROOT, "skills/game-craft/scripts/catalog.json")

const args = process.argv.slice(2)
const flagVal = (name, fallback = null) => {
  const i = args.indexOf(name)
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback
}

const dayNum = Number(flagVal("--day", "1"))
const totalDays = Number(flagVal("--days", "60"))
const termId = flagVal("--term", "ik-foot-locking")
const outPath = path.resolve(flagVal("--out", path.join(ROOT, `day-${String(dayNum).padStart(2, "0")}-${termId}.mp4`)))
const fps = Number(flagVal("--fps", "24"))
const beforeSec = Number(flagVal("--before", "3.5"))
const afterSec = Number(flagVal("--after", "5.5"))

if (!fs.existsSync(HTML) || !fs.existsSync(CATALOG_PATH)) {
  console.error("Missing docs/index.html or catalog.json. Run: bash scripts/check.sh --fast")
  process.exit(1)
}

const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"))
const term = catalog.terms.find((t) => t.id === termId)
if (!term) {
  console.error(`Unknown term id: ${termId}`)
  process.exit(1)
}
const cat = catalog.categories.find((c) => c.id === term.cat)

fs.mkdirSync(path.dirname(outPath), { recursive: true })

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

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 })
  await page.goto(`http://127.0.0.1:${PORT}/?term=${encodeURIComponent(term.id)}`, { waitUntil: "load" })
  const labSel = `[data-slot="dialog-content"].lab`
  const canvasSel = `${labSel} canvas[data-demo="${term.id}"]`
  await page.waitForSelector(canvasSel, { timeout: 10000 })
  await page.waitForTimeout(300)

  // Inspect controls so we know whether this term flips via SegmentedControl or Slider
  const meta = await page.evaluate((labSel) => {
    const lab = document.querySelector(labSel)
    const segs = [...lab.querySelectorAll('[data-slot="segmented-control-item"]')].map((el, i) => ({
      i,
      label: el.textContent?.trim() || "",
      checked: el.hasAttribute("data-checked"),
    }))
    const sliders = lab.querySelectorAll('[data-slot="slider-track"]').length
    return { segs, sliders }
  }, labSel)

  const checkedSeg = meta.segs.find((s) => s.checked)
  const hasBeforeSeg = meta.segs.length >= 2 && checkedSeg && checkedSeg.i > 0
  const beforeLabel = hasBeforeSeg ? meta.segs[0].label : "Without technique"
  const afterLabel = hasBeforeSeg ? checkedSeg.label : "Target technique"

  const triggerAction = async () => {
    const btn = page.locator(`${labSel} .controls button.btn`).first()
    if (await btn.count()) await btn.click().catch(() => {})
  }

  // Put demo into BEFORE state first
  if (hasBeforeSeg) {
    await page.locator(`${labSel} [data-slot="segmented-control-item"]`).nth(meta.segs[0].i).click()
    await page.waitForTimeout(220)
    await triggerAction()
  } else if (meta.sliders > 0) {
    const track = page.locator(`${labSel} [data-slot="slider-track"]`).first()
    const box = await track.boundingBox()
    if (box) await page.mouse.click(box.x + 2, box.y + box.height / 2)
    await page.waitForTimeout(220)
    await triggerAction()
  }

  // Create compositor canvas inside page (1080x864 = 5:4 mobile-friendly frame matching native 1.6:1 stage with zero pillarbox)
  await page.evaluate(() => {
    const comp = document.createElement("canvas")
    comp.id = "__day_clip_comp"
    comp.width = 1080
    comp.height = 864
    comp.style.cssText = "position:fixed;left:-9999px;top:0;"
    document.body.appendChild(comp)
  })

  const totalFrames = Math.round((beforeSec + afterSec) * fps)
  const switchFrame = Math.round(beforeSec * fps)
  const frameIntervalMs = Math.round(1000 / fps)

  // Spawn ffmpeg receiving raw PNG frames over stdin -> crisp H.264 yuv420p MP4
  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-f", "image2pipe",
      "-vcodec", "png",
      "-r", String(fps),
      "-i", "-",
      "-c:v", "libx264",
      "-preset", "slow",
      "-crf", "17",
      "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      outPath,
    ],
    { stdio: ["pipe", "ignore", "pipe"] }
  )
  let ffErr = ""
  ff.stderr.on("data", (d) => { ffErr += d.toString() })

  const dayBadgeText = `DAY ${String(dayNum).padStart(2, "0")} / ${totalDays}`
  const failsText = term.fails.replace(/\.$/, "")
  const readsText = term.reads.replace(/\.$/, "")

  for (let f = 0; f < totalFrames; f++) {
    if (f === switchFrame) {
      // Flip live demo to AFTER state
      if (hasBeforeSeg) {
        await page.locator(`${labSel} [data-slot="segmented-control-item"]`).nth(checkedSeg.i).click()
      } else if (meta.sliders > 0) {
        const track = page.locator(`${labSel} [data-slot="slider-track"]`).first()
        const box = await track.boundingBox()
        if (box) await page.mouse.click(box.x + box.width * 0.78, box.y + box.height / 2)
      }
      await triggerAction()
    } else if ((f === switchFrame + Math.round(fps * 2.5)) && !hasBeforeSeg) {
      await triggerAction()
    }

    const isAfter = f >= switchFrame
    const sinceSwitch = isAfter ? (f - switchFrame) / fps : -1
    const progress = (f + 1) / totalFrames
    const splitFrac = switchFrame / totalFrames

    const pngB64 = await page.evaluate(
      ({ canvasSel, dayBadgeText, termName, catName, isAfter, beforeLabel, afterLabel, failsText, readsText, sinceSwitch, progress, splitFrac }) => {
        const src = document.querySelector(canvasSel)
        const comp = document.getElementById("__day_clip_comp")
        const ctx = comp.getContext("2d")
        const W = 1080, H = 864
        const TOP_H = 84
        const STAGE_Y = TOP_H
        const STAGE_H = 674
        const BOT_Y = STAGE_Y + STAGE_H
        const BOT_H = H - BOT_Y // 106

        const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", system-ui, sans-serif'
        const MONO = '"SF Mono", ui-monospace, Menlo, Consolas, monospace'

        const roundRect = (x, y, w, h, r) => {
          ctx.beginPath()
          ctx.roundRect(x, y, w, h, r)
        }

        // Background
        ctx.fillStyle = "#0b0f17"
        ctx.fillRect(0, 0, W, H)

        // --- STAGE: draw live canvas cleanly centered / filled ---
        ctx.fillStyle = "#080b12"
        ctx.fillRect(0, STAGE_Y, W, STAGE_H)
        if (src && src.width > 0 && src.height > 0) {
          const srcAspect = src.width / src.height
          const dstAspect = W / STAGE_H
          let dw = W, dh = STAGE_H, dx = 0, dy = STAGE_Y
          if (srcAspect > dstAspect) {
            dh = W / srcAspect
            dy = STAGE_Y + (STAGE_H - dh) / 2
          } else {
            dw = STAGE_H * srcAspect
            dx = (W - dw) / 2
          }
          ctx.drawImage(src, dx, dy, dw, dh)
        }

        // Subtle switch flash pulse for 0.25s right when technique flips ON
        if (sinceSwitch >= 0 && sinceSwitch < 0.28) {
          const alpha = (1 - sinceSwitch / 0.28) * 0.22
          ctx.fillStyle = `rgba(16, 185, 129, ${alpha.toFixed(3)})`
          ctx.fillRect(0, STAGE_Y, W, STAGE_H)
        }

        // --- TOP HEADER BAR ---
        ctx.fillStyle = "#0d121c"
        ctx.fillRect(0, 0, W, TOP_H)
        ctx.fillStyle = "#1e2636"
        ctx.fillRect(0, TOP_H - 1, W, 1)

        // Day pill (warm amber)
        ctx.font = `700 14px ${MONO}`
        const dayW = ctx.measureText(dayBadgeText).width + 26
        roundRect(28, 25, dayW, 34, 17)
        ctx.fillStyle = "rgba(245, 158, 11, 0.16)"
        ctx.fill()
        ctx.strokeStyle = "rgba(245, 158, 11, 0.55)"
        ctx.lineWidth = 1.25
        ctx.stroke()
        ctx.fillStyle = "#fbbf24"
        ctx.textBaseline = "middle"
        ctx.fillText(dayBadgeText, 28 + 13, 42.5)

        // Term title
        const titleX = 28 + dayW + 18
        ctx.font = `700 25px ${SANS}`
        ctx.fillStyle = "#f8fafc"
        ctx.fillText(termName, titleX, 42.5)

        // Right state pill (BEFORE coral -> AFTER emerald)
        const stateText = isAfter ? `AFTER  ·  ${afterLabel}` : `BEFORE  ·  ${beforeLabel}`
        ctx.font = `600 14.5px ${SANS}`
        const stW = ctx.measureText(stateText).width + 42
        const stX = W - 28 - stW
        roundRect(stX, 24, stW, 36, 18)
        ctx.fillStyle = isAfter ? "rgba(16, 185, 129, 0.16)" : "rgba(244, 63, 94, 0.16)"
        ctx.fill()
        ctx.strokeStyle = isAfter ? "rgba(16, 185, 129, 0.65)" : "rgba(244, 63, 94, 0.65)"
        ctx.lineWidth = 1.5
        ctx.stroke()

        // Status dot
        ctx.beginPath()
        ctx.arc(stX + 18, 42, 4.5, 0, Math.PI * 2)
        ctx.fillStyle = isAfter ? "#34d399" : "#fb7185"
        ctx.fill()

        ctx.fillStyle = isAfter ? "#d1fae5" : "#ffe4e6"
        ctx.fillText(stateText, stX + 30, 42.5)

        // --- BOTTOM EXPLAINER BAR ---
        ctx.fillStyle = "#0d121c"
        ctx.fillRect(0, BOT_Y, W, BOT_H)
        ctx.fillStyle = "#1e2636"
        ctx.fillRect(0, BOT_Y, W, 1)

        // Left glowing accent stripe
        ctx.fillStyle = isAfter ? "#10b981" : "#f43f5e"
        roundRect(28, BOT_Y + 20, 4.5, 66, 2.5)
        ctx.fill()

        // Main explanatory line (Problem vs Fix)
        const label = isAfter ? "WITH IT" : "WITHOUT IT"
        const body = isAfter ? readsText : failsText
        ctx.font = `700 13px ${MONO}`
        const lblW = ctx.measureText(label).width + 18
        roundRect(46, BOT_Y + 20, lblW, 24, 6)
        ctx.fillStyle = isAfter ? "rgba(16, 185, 129, 0.18)" : "rgba(244, 63, 94, 0.18)"
        ctx.fill()
        ctx.fillStyle = isAfter ? "#34d399" : "#fb7185"
        ctx.fillText(label, 46 + 9, BOT_Y + 32.5)

        ctx.font = `600 21px ${SANS}`
        ctx.fillStyle = "#f8fafc"
        ctx.fillText(body, 46 + lblW + 14, BOT_Y + 32.5)

        // Second line: exact vocabulary / prompt hint + live URL
        ctx.font = `500 14.5px ${MONO}`
        ctx.fillStyle = "#94a3b8"
        const promptHint = `Ask your agent for "${termName}"  ·  ${catName}`
        ctx.fillText(promptHint, 46, BOT_Y + 72)

        const urlText = "game-craft-lab.vercel.app"
        ctx.font = `600 14.5px ${MONO}`
        const urlW = ctx.measureText(urlText).width
        ctx.fillStyle = "#fbbf24"
        ctx.fillText(urlText, W - 28 - urlW, BOT_Y + 72)

        // Bottom 5px progress bar (coral segment -> emerald segment)
        const barY = H - 5
        ctx.fillStyle = "#1a2232"
        ctx.fillRect(0, barY, W, 5)
        const splitX = Math.round(W * splitFrac)
        const progX = Math.round(W * progress)
        const beforeFill = Math.min(progX, splitX)
        ctx.fillStyle = "#f43f5e"
        ctx.fillRect(0, barY, beforeFill, 5)
        if (progX > splitX) {
          ctx.fillStyle = "#10b981"
          ctx.fillRect(splitX, barY, progX - splitX, 5)
        }
        // Switch tick
        ctx.fillStyle = "#f8fafc"
        ctx.fillRect(splitX - 1, barY - 2, 2, 7)

        return comp.toDataURL("image/png").slice("data:image/png;base64,".length)
      },
      {
        canvasSel,
        dayBadgeText,
        termName: term.name,
        catName: cat?.name || term.cat,
        isAfter,
        beforeLabel,
        afterLabel,
        failsText,
        readsText,
        sinceSwitch,
        progress,
        splitFrac,
      }
    )

    const buf = Buffer.from(pngB64, "base64")
    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once("drain", r))
    }
    await page.waitForTimeout(frameIntervalMs)
  }

  ff.stdin.end()
  const code = await new Promise((r) => ff.once("close", r))
  if (code !== 0) {
    console.error("ffmpeg failed:", ffErr)
    process.exit(1)
  }

  const stat = fs.statSync(outPath)
  console.log(`SAVED  ${outPath} (${(stat.size / 1024).toFixed(0)} KB · ${totalFrames} frames @ ${fps}fps · ${(beforeSec + afterSec).toFixed(1)}s)`)
} finally {
  await browser.close()
  server.close()
}
