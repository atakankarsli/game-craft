// Headless verification of the single-file showcase.
// Usage: node scripts/verify.mjs [path/to/index.html] [captures dir]
import { chromium } from "playwright-core"
import fs from "node:fs"
import http from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"

const here = path.dirname(fileURLToPath(import.meta.url))
const HTML = path.resolve(process.argv[2] || path.join(here, "../../docs/index.html"))
const OUT = path.resolve(process.argv[3] || "/tmp/game-craft-verify")
fs.mkdirSync(OUT, { recursive: true })

const results = { html: HTML, startedAt: new Date().toISOString(), checks: [], demos: [], consoleErrors: [], externalRequests: [] }
const check = (name, ok, detail = "") => {
  results.checks.push({ name, ok: !!ok, detail })
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`)
}
const CATS = ["anim", "feel", "light", "shader", "camera", "vfx", "proc", "render"]
const CAT_N = { anim: 10, feel: 9, light: 9, shader: 9, camera: 8, vfx: 8, proc: 6, render: 6 }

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

async function open(url, { width, height, scheme = "dark", dsf = 1, label }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: dsf })
  const page = await ctx.newPage()
  page.on("console", (m) => { if (m.type() === "error") results.consoleErrors.push(`[${label}] ${m.text()}`) })
  page.on("pageerror", (e) => results.consoleErrors.push(`[${label}] pageerror: ${e.message}`))
  page.on("request", (r) => {
    const u = r.url()
    if (!u.startsWith("file:") && !u.startsWith("data:") && !u.startsWith("blob:") && !u.startsWith(`http://127.0.0.1:${PORT}`)) results.externalRequests.push(u)
  })
  await page.goto(url, { waitUntil: "load" })
  await page.waitForTimeout(700)
  return { ctx, page }
}

const sampleCanvas = (page, id, root = "") =>
  page.evaluate(([id, root]) => {
    const c = document.querySelector(`${root} canvas[data-demo="${id}"]`)
    if (!c || c.width < 4) return null
    const g = c.getContext("2d")
    const { width: w, height: h } = c
    const d = g.getImageData(0, 0, w, h).data
    const GX = 40, GY = 25
    const lum = []
    const cols = new Set()
    for (let j = 0; j < GY; j++)
      for (let i = 0; i < GX; i++) {
        const x = Math.floor(((i + 0.5) / GX) * w), y = Math.floor(((j + 0.5) / GY) * h)
        const o = (y * w + x) * 4
        lum.push(0.2126 * d[o] + 0.7152 * d[o + 1] + 0.0722 * d[o + 2])
        cols.add(((d[o] >> 4) << 8) | ((d[o + 1] >> 4) << 4) | (d[o + 2] >> 4))
      }
    const mean = lum.reduce((a, b) => a + b, 0) / lum.length
    const std = Math.sqrt(lum.reduce((a, b) => a + (b - mean) ** 2, 0) / lum.length)
    return { lum, std, colors: cols.size, frames: Number(c.dataset.frames || 0), w, h }
  }, [id, root])

const tab = (page, cat) => page.locator('[data-slot="tabs-tab"]').nth(cat === "all" ? 0 : CATS.indexOf(cat) + 1)
async function scrollToSection(page, sel, offset = 64) {
  await page.evaluate(([sel, offset]) => {
    const el = document.querySelector(sel)
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: "instant" })
  }, [sel, offset])
}

// =================================================================== 1. file:// desktop, dark
{
  const { ctx, page } = await open(`file://${HTML}`, { width: 1280, height: 900, scheme: "dark", label: "file-desktop-dark" })
  const layoutCss = await page.evaluate(() => {
    const h = getComputedStyle(document.documentElement), b = getComputedStyle(document.body)
    return { htmlOverflow: h.overflowY, bodyOverflow: b.overflowY, htmlH: h.height, bodyH: b.height, vh: innerHeight, sh: document.documentElement.scrollHeight }
  })
  check("html/body scroll freely (no 100vh + overflow:hidden)", layoutCss.htmlOverflow !== "hidden" && layoutCss.bodyOverflow !== "hidden" && layoutCss.sh > layoutCss.vh, JSON.stringify(layoutCss))
  const stats = await page.$eval('[data-name="stats"]', (e) => e.textContent)
  check("header stats show 65 techniques · 8 categories · 65 demos", /65techniques/.test(stats) && /8categories/.test(stats) && /65live demos/.test(stats), stats)
  await page.screenshot({ path: path.join(OUT, "00-desktop-dark-hero.png") })

  // ---- sweep all 8 category tabs, sample every canvas twice
  for (const cat of CATS) {
    await tab(page, cat).click()
    await page.waitForTimeout(350)
    const ids = await page.$$eval('[data-slot="tabs-panel"][data-selected] canvas[data-demo]', (cs) => cs.map((c) => c.dataset.demo))
    check(`tab ${cat}: ${CAT_N[cat]} live cards`, ids.length === CAT_N[cat], `${ids.length} canvases`)
    for (const id of ids) {
      await page.locator(`canvas[data-demo="${id}"]`).scrollIntoViewIfNeeded()
      await page.waitForTimeout(260)
      const a = await sampleCanvas(page, id)
      await page.waitForTimeout(420)
      const b = await sampleCanvas(page, id)
      await page.waitForTimeout(420)
      const c = await sampleCanvas(page, id)
      let delta = 0
      if (a && b && c) {
        for (let i = 0; i < a.lum.length; i++) delta += Math.max(Math.abs(a.lum[i] - b.lum[i]), Math.abs(b.lum[i] - c.lum[i]), Math.abs(a.lum[i] - c.lum[i]))
        delta /= a.lum.length
      }
      const rich = !!a && a.std > 8 && a.colors >= 12
      const moving = !!a && !!c && c.frames > a.frames && delta > 0.05
      results.demos.push({ cat, id, std: a ? +a.std.toFixed(1) : 0, colors: a ? a.colors : 0, delta: +delta.toFixed(2), framesA: a?.frames, framesC: c?.frames, canvas: a ? `${a.w}x${a.h}` : "none", rich, moving })
    }
    if (cat === "anim") {
      await scrollToSection(page, "#sec-anim", 70)
      await page.waitForTimeout(900)
      await page.screenshot({ path: path.join(OUT, "01-desktop-dark-anim.png") })
    }
    if (cat === "shader") {
      await scrollToSection(page, "#sec-shader", 70)
      await page.waitForTimeout(1100)
      await page.screenshot({ path: path.join(OUT, "03-desktop-shaders.png") })
    }
    if (cat === "vfx") {
      await scrollToSection(page, "#sec-vfx", 70)
      await page.waitForTimeout(1100)
      await page.screenshot({ path: path.join(OUT, "04-desktop-vfx.png") })
    }
    if (cat === "proc") {
      await scrollToSection(page, "#sec-proc", 70)
      await page.waitForTimeout(1100)
      await page.screenshot({ path: path.join(OUT, "04b-desktop-procedural.png") })
    }
  }
  const richN = results.demos.filter((d) => d.rich).length
  const moveN = results.demos.filter((d) => d.moving).length
  check("65/65 demos render rich non-blank pixels", richN === 65 && results.demos.length === 65, `${richN}/${results.demos.length}`)
  check("65/65 demos animate (frame counter + pixel delta)", moveN === 65, `${moveN}/${results.demos.length}` + (moveN < 65 ? " still: " + results.demos.filter((d) => !d.moving).map((d) => d.id).join(",") : ""))

  // ---- keyboard roving focus on Tabs
  await tab(page, "anim").click()
  await page.waitForTimeout(250)
  await tab(page, "anim").focus()
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(250)
  const selAfter = await page.$eval('[data-slot="tabs-tab"][data-selected]', (e) => e.textContent)
  check("Tabs: ArrowRight moves selection (roving focus)", /Game Feel/.test(selAfter), selAfter)
  await tab(page, "anim").click()
  await page.waitForTimeout(300)

  // ---- Slider drag
  const card = page.locator("#term-ik-foot-locking")
  await card.scrollIntoViewIfNeeded()
  const valBefore = await card.locator(".slider-row .val").first().textContent()
  const thumb = card.locator('[data-slot="slider-thumb"]').first()
  const tb = await thumb.boundingBox()
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2)
  await page.mouse.down()
  await page.mouse.move(tb.x + tb.width / 2 - 120, tb.y + tb.height / 2, { steps: 8 })
  await page.mouse.up()
  await page.waitForTimeout(150)
  const valAfter = await card.locator(".slider-row .val").first().textContent()
  check("Slider: dragging the thumb changes the value", valBefore !== valAfter, `${valBefore} → ${valAfter}`)

  // ---- SegmentedControl OFF/ON
  const before = await sampleCanvas(page, "ik-foot-locking")
  await card.locator('[data-slot="segmented-control-item"]', { hasText: "Canned FK" }).click()
  await page.waitForTimeout(350)
  const checked = await card.locator('[data-slot="segmented-control-item"][data-checked]').textContent()
  const after = await sampleCanvas(page, "ik-foot-locking")
  check("SegmentedControl: OFF/ON switch updates state", /Canned FK/.test(checked), checked)
  check("SegmentedControl: demo re-renders in the new mode", !!before && !!after && after.frames > before.frames)
  await card.locator('[data-slot="segmented-control-item"]', { hasText: "IK + foot lock" }).click()

  // ---- Action button
  await page.locator("#term-root-motion-additive").scrollIntoViewIfNeeded()
  await page.locator("#term-root-motion-additive button", { hasText: "Trigger Recoil" }).click()
  check("Button: Trigger Recoil runs without error", true)

  // ---- ⌘K command palette, symptom search
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.keyboard.press("Meta+k")
  await page.waitForTimeout(400)
  const palOpen = await page.locator('[data-slot="dialog-content"].palette').isVisible()
  check("⌘K opens the command palette (Dialog + Command)", palOpen)
  await page.keyboard.type("floating", { delay: 25 })
  await page.waitForTimeout(350)
  const items = await page.$$eval('[data-slot="command-item"]:not([hidden])', (els) => els.filter((e) => e.offsetParent !== null).map((e) => e.textContent))
  check("Command: 'floating' finds terms by symptom", items.some((t) => /Inverse Kinematics/.test(t)), `${items.length} hits: ${items.slice(0, 3).map((s) => s.slice(0, 40)).join(" | ")}`)
  check("Command: symptom badge shows 'fixes “floating”'", items.some((t) => /fixes “floating”/.test(t)))
  await page.screenshot({ path: path.join(OUT, "05-desktop-command-palette.png") })
  await page.keyboard.press("Enter")
  await page.waitForTimeout(900)
  const inView = await page.evaluate(() => {
    const r = document.getElementById("term-ik-foot-locking").getBoundingClientRect()
    return r.top < innerHeight && r.bottom > 0
  })
  check("Command: Enter jumps to the matching card", inView)

  // ---- Expanded lab dialog
  await page.locator("#term-blend-shapes-lookat").scrollIntoViewIfNeeded()
  await page.locator("#term-blend-shapes-lookat").getByText("Expand lab").click()
  await page.waitForTimeout(1100)
  const labTitle = await page.locator('[data-slot="dialog-content"].lab [data-slot="dialog-title"]').textContent()
  const labCanvas = await sampleCanvas(page, "blend-shapes-lookat", '[data-slot="dialog-content"].lab')
  check("Lab dialog opens with its own live canvas", /Blend Shapes/.test(labTitle) && !!labCanvas && labCanvas.std > 8, `${labTitle} · ${labCanvas?.w}x${labCanvas?.h}`)
  await page.locator('[data-slot="dialog-content"].lab [data-slot="accordion-trigger"]', { hasText: "Three.js recipe" }).click()
  await page.waitForTimeout(350)
  const accOpen = await page.locator('[data-slot="dialog-content"].lab [data-slot="accordion-item"][data-open]', { hasText: "Three.js recipe" }).count()
  check("Accordion: Three.js recipe expands", accOpen === 1)
  await page.screenshot({ path: path.join(OUT, "05b-desktop-lab-dialog.png") })
  await page.locator('[data-slot="dialog-content"].lab button', { hasText: "Copy prompt" }).click()
  await page.waitForTimeout(500)
  const toastTxt = await page.locator('[data-slot="toast"]').first().textContent().catch(() => "")
  check("Toast: Copy prompt confirms", /copied/i.test(toastTxt), toastTxt)
  await page.keyboard.press("Escape")
  await page.waitForTimeout(500)
  check("Lab dialog closes with Escape", (await page.locator('[data-slot="dialog-content"].lab').count()) === 0)

  // ---- Pin two terms & build a brief
  await page.locator("#term-ik-foot-locking .pin").click()
  await page.locator("#term-spring-follow-through").scrollIntoViewIfNeeded()
  await page.locator("#term-spring-follow-through .pin").click()
  await page.waitForTimeout(200)
  const pressed = await page.$$eval(".term-card .pin[aria-pressed='true']", (e) => e.length)
  check("Toggle: 2 terms pinned (aria-pressed)", pressed === 2, `${pressed}`)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.locator(".brief-btn").click()
  await page.waitForTimeout(600)
  const brief = await page.locator('[data-name="brief-text"]').textContent()
  check("Brief builder combines both pinned terms", /Inverse Kinematics/.test(brief) && /Second-Order Springs/.test(brief) && /Check:/.test(brief), `${brief.length} chars`)
  await page.locator('[data-slot="dialog-content"].sheet button', { hasText: "Copy brief" }).click()
  await page.waitForTimeout(600)
  const toast2 = await page.locator('[data-slot="toast"]').first().textContent().catch(() => "")
  check("Toast: Copy brief confirms", /Brief copied/i.test(toast2), toast2)
  await page.screenshot({ path: path.join(OUT, "08-desktop-brief-builder.png") })
  await page.keyboard.press("Escape")
  await page.waitForTimeout(400)

  // ---- Built-with popover & Perf index
  await page.locator(".stack-chip").first().click()
  await page.waitForTimeout(350)
  const prims = await page.locator('[data-slot="popover-content"] li').count()
  check("Popover: UI SDK inspector lists the primitives", prims >= 12, `${prims} primitives`)
  await page.screenshot({ path: path.join(OUT, "10-desktop-ui-sdk-popover.png") })
  await page.keyboard.press("Escape")
  await page.waitForTimeout(300)
  await page.locator(".perf-btn").first().click()
  await page.waitForTimeout(400)
  const perfTitle = await page.locator('[data-slot="dialog-content"].narrow [data-slot="dialog-title"]').textContent()
  const perfGroups = await page.locator('[data-slot="dialog-content"].narrow [data-slot="accordion-item"]').count()
  check("Perf Guide index: 26 techniques in 5 groups", /26/.test(perfTitle) && perfGroups === 5, `${perfTitle} · ${perfGroups} groups`)
  await page.keyboard.press("Escape")
  await page.waitForTimeout(300)

  // ---- Cheat sheet view
  await page.locator('[data-slot="toggle"][aria-label="Cheat sheet"]').click()
  await tab(page, "all").click()
  await page.waitForTimeout(500)
  const rows = await page.locator(".sheet-row").count()
  check("Cheat sheet (All 65) lists every term", rows === 65, `${rows} rows`)
  await scrollToSection(page, '[data-slot="tabs-panel"][data-selected]', 64)
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(OUT, "06-desktop-cheatsheet.png") })
  await page.locator(".sheet-row", { hasText: "Hitstop" }).click()
  await page.waitForTimeout(800)
  const rowLab = await page.locator('[data-slot="dialog-content"].lab [data-slot="dialog-title"]').textContent()
  check("Cheat sheet row opens its lab", /Hitstop/.test(rowLab), rowLab)
  await page.keyboard.press("Escape")
  await page.waitForTimeout(400)
  await page.locator('[data-slot="toggle"][aria-label="Interactive cards"]').click()

  // ---- Light theme, Lighting tab
  await page.locator('[data-slot="toggle"][aria-label="Light theme"]').click()
  await tab(page, "light").click()
  await page.waitForTimeout(400)
  const isDark = await page.evaluate(() => document.documentElement.classList.contains("dark"))
  check("ToggleGroup: Light theme applied", !isDark)
  await scrollToSection(page, "#sec-light", 70)
  await page.waitForTimeout(1200)
  await page.screenshot({ path: path.join(OUT, "02-desktop-light-lighting.png") })
  const sw = await page.evaluate(() => document.documentElement.scrollWidth)
  check("1280px: no horizontal overflow", sw <= 1280, `scrollWidth ${sw}`)
  await page.locator('[data-slot="toggle"][aria-label="Dark theme"]').click()
  await ctx.close()
}

// =================================================================== 2. HTTP desktop + deep-link
{
  const { ctx, page } = await open(`http://127.0.0.1:${PORT}/?term=dissolve-ember`, { width: 1280, height: 900, scheme: "dark", label: "http-deeplink" })
  await page.waitForTimeout(700)
  const dlTitle = await page.locator('[data-slot="dialog-content"].lab [data-slot="dialog-title"]').textContent().catch(() => "")
  const dlCanvas = await sampleCanvas(page, "dissolve-ember", '[data-slot="dialog-content"].lab')
  check("Deep-link ?term=dissolve-ember opens its live Lab directly", /Noise Dissolve/.test(dlTitle) && !!dlCanvas && dlCanvas.std > 8, `${dlTitle} · std ${dlCanvas?.std.toFixed(1)}`)
  await page.keyboard.press("Escape")
  await page.waitForTimeout(300)
  await tab(page, "camera").click()
  await page.waitForTimeout(400)
  const id = await page.$eval('[data-slot="tabs-panel"][data-selected] canvas[data-demo]', (c) => c.dataset.demo)
  await page.locator(`canvas[data-demo="${id}"]`).scrollIntoViewIfNeeded()
  await page.waitForTimeout(700)
  const s = await sampleCanvas(page, id)
  check("Served over HTTP: demos render", !!s && s.std > 8, `${id} std ${s?.std.toFixed(1)}`)
  await ctx.close()
}

// =================================================================== 3. 728px (T3 inline) and 390px mobile
for (const [w, h, name] of [[728, 1000, "09-t3-728.png"], [390, 844, "07-mobile-390.png"]]) {
  const { ctx, page } = await open(`file://${HTML}`, { width: w, height: h, scheme: "dark", dsf: 2, label: `file-${w}` })
  await tab(page, "anim").click()
  await page.waitForTimeout(300)
  const over = await page.evaluate((w) => {
    const sw = document.documentElement.scrollWidth
    const wide = [...document.querySelectorAll("body *")].filter((e) => {
      const r = e.getBoundingClientRect()
      if (r.width === 0) return false
      // ignore content inside horizontally scrolling containers (the tab strip)
      let p = e.parentElement
      while (p) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return false; p = p.parentElement }
      return r.right > w + 0.5
    }).map((e) => (e.className && e.className.baseVal === undefined ? e.className : e.tagName)).slice(0, 5)
    return { sw, wide }
  }, w)
  check(`${w}px: no horizontal overflow`, over.sw <= w && over.wide.length === 0, `scrollWidth ${over.sw}${over.wide.length ? " offenders: " + over.wide.join(", ") : ""}`)
  await scrollToSection(page, "#sec-anim", 64)
  await page.waitForTimeout(1100)
  await page.screenshot({ path: path.join(OUT, name) })
  if (w === 390) {
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(OUT, "07b-mobile-390-hero.png") })
    await page.locator(".search-btn").click()
    await page.waitForTimeout(400)
    await page.keyboard.type("shimmer", { delay: 20 })
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(OUT, "07c-mobile-390-palette.png") })
    await page.keyboard.press("Escape")
  }
  await ctx.close()
}

await browser.close()
server.close()

check("0 console errors and 0 page errors (all runs)", results.consoleErrors.length === 0, results.consoleErrors.slice(0, 5).join(" | "))
check("0 external network requests (self-contained)", results.externalRequests.length === 0, results.externalRequests.slice(0, 3).join(" | "))
results.finishedAt = new Date().toISOString()
results.passed = results.checks.filter((c) => c.ok).length
results.failed = results.checks.filter((c) => !c.ok).length
fs.writeFileSync(path.join(OUT, "verify-results.json"), JSON.stringify(results, null, 2))
console.log(`\n${results.passed} passed, ${results.failed} failed · demos rich ${results.demos.filter((d) => d.rich).length}/65 · moving ${results.demos.filter((d) => d.moving).length}/65`)
process.exit(results.failed ? 1 : 0)
