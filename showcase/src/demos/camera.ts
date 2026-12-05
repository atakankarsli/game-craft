import {
  C, H, W, TAU, Spring, alpha, arrow, blob, caption, clamp, cloud, daySky, disc, glow, grassField, graphFrame, ground, hash2, hero,
  layer, leafTree, lerp, line, mixHex, mono, noise1, pill, pine, ridge, ridgeY, rr, stage, state, hyp, type DemoSpec,
} from "./kit"

const seg = (key: string, label: string, opts: [string, string][], def: string) => ({
  kind: "segment" as const, key, label, options: opts.map(([value, l]) => ({ value, label: l })), default: def,
})
const sl = (key: string, label: string, min: number, max: number, step: number, def: number, unit = "") => ({
  kind: "slider" as const, key, label, min, max, step, default: def, unit,
})
type Ctx = CanvasRenderingContext2D
const poly = (c: Ctx, pts: number[], col: string | CanvasGradient) => {
  c.fillStyle = col
  c.beginPath()
  for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[i], pts[i + 1])
  c.closePath(); c.fill()
}
const vgrad = (c: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}

// ------------------------------------------------------------------ 38 focal length & dolly zoom
const dolly: DemoSpec = {
  id: "focal-dolly-zoom",
  controls: [seg("mode", "Camera", [["manual", "Manual"], ["auto", "Dolly zoom"]], "auto"), sl("f", "Focal length", 18, 100, 1, 35, " mm")],
  create() {
    const pillars = Array.from({ length: 14 }, (_, i) => ({ x: (i % 7 - 3) * 2.6 + (hash2(i, 1) - 0.5), z: 14 + Math.floor(i / 7) * 10 + hash2(i, 2) * 3, h: 3 + hash2(i, 3) * 2 }))
    return {
      frame({ ctx, t, p }) {
        const f = p.mode === "auto" ? lerp(18, 100, 0.5 - 0.5 * Math.cos(t * 0.7)) : (p.f as number)
        const hfov = 2 * Math.atan(18 / f)
        const subjD = 7.5 * (f / 35)
        const k = (W / 2) / Math.tan(hfov / 2)
        const horizonY = 168
        const camH = 1.4
        const proj = (x: number, y: number, z: number): [number, number] => [W / 2 + (x / z) * k, horizonY - ((y - camH) / z) * k]
        // dusk sky with a low sun behind the colonnade
        ctx.fillStyle = vgrad(ctx, 0, horizonY, "#141b3a", "#4a3f6e", "#e58a66", "#ffd49a")
        ctx.fillRect(0, 0, W, horizonY + 1)
        const sg = ctx.createRadialGradient(W / 2 + 60, horizonY - 6, 2, W / 2 + 60, horizonY - 6, 120)
        sg.addColorStop(0, "rgba(255,246,214,1)"); sg.addColorStop(0.1, "rgba(255,222,160,0.9)"); sg.addColorStop(1, "rgba(255,170,110,0)")
        ctx.fillStyle = sg
        ctx.fillRect(0, 0, W, horizonY + 1)
        // mountains at infinity: two ranges
        for (const [seed, hgt, col] of [[2, 0.24, "#3a3560"], [7, 0.14, "#272746"]] as const) {
          ctx.fillStyle = col
          ctx.beginPath(); ctx.moveTo(0, horizonY)
          for (let a = -1; a <= 1.001; a += 0.02) {
            const ang = a * (hfov / 2)
            const x = W / 2 + Math.tan(ang) * k
            ctx.lineTo(x, horizonY - (noise1(ang * 3 + seed, seed) * 0.5 + 0.6 + noise1(ang * 13, seed + 3) * 0.12) * hgt * k * 0.4)
          }
          ctx.lineTo(W, horizonY); ctx.closePath(); ctx.fill()
        }
        // flagstone plain
        ctx.fillStyle = vgrad(ctx, horizonY, H, "#6a4f5e", "#2a2740", "#151726")
        ctx.fillRect(0, horizonY, W, H - horizonY)
        for (let z = 2; z < 60; z += 3) {
          const [, y] = proj(0, 0, z + subjD - 2)
          line(ctx, 0, y, W, y, alpha(C.cream, 0.07), 1)
        }
        for (let gx = -30; gx <= 30; gx += 3) {
          const [x0, y0] = proj(gx, 0, 3), [x1, y1] = proj(gx, 0, 90)
          line(ctx, x0, y0, x1, y1, alpha(C.cream, 0.045), 1)
        }
        // stone columns, far to near: lit flank, shaded flank, capital, long dusk shadow
        pillars.slice().sort((a, b) => b.z - a.z).forEach((pl) => {
          const z = pl.z + subjD
          const [x0, yb] = proj(pl.x - 0.38, 0, z)
          const [x1, yt] = proj(pl.x + 0.38, pl.h, z)
          const w = x1 - x0, hgt = yb - yt
          const fog = clamp((z - 8) / 60)
          const lit = mixHex("#f2b684", "#8f7f98", fog), mid = mixHex("#b9764f", "#6d6482", fog), dark = mixHex("#5a3a3c", "#56506e", fog)
          poly(ctx, [x0, yb, x1, yb, x1 - w * 2.6, yb + hgt * 0.22, x0 - w * 2.6, yb + hgt * 0.22], `rgba(8,8,20,${0.34 * (1 - fog)})`)
          const g = ctx.createLinearGradient(x0, 0, x1, 0)
          g.addColorStop(0, dark); g.addColorStop(0.42, mid); g.addColorStop(0.62, lit); g.addColorStop(1, mixHex(lit, "#fff3d6", 0.35))
          ctx.fillStyle = g
          ctx.fillRect(x0, yt, w, hgt)
          ctx.fillStyle = mid
          ctx.fillRect(x0 - w * 0.16, yt - hgt * 0.035, w * 1.32, hgt * 0.05)
          ctx.fillRect(x0 - w * 0.16, yb - hgt * 0.04, w * 1.32, hgt * 0.04)
          ctx.fillStyle = alpha("#fff3d6", 0.5 * (1 - fog))
          ctx.fillRect(x0 - w * 0.16, yt - hgt * 0.035, w * 1.32, Math.max(1, hgt * 0.008))
        })
        // subject: constant screen size
        const [sx, sy] = proj(0, 0, subjD)
        const s = (1.8 / subjD) * k / 64
        hero(ctx, sx, sy, s)
        // minimap
        graphFrame(ctx, 352, 14, 116, 100, "top view")
        const mx = 410, my = 104, ms = 2.1
        ctx.fillStyle = alpha(C.gold, 0.18)
        ctx.beginPath(); ctx.moveTo(mx, my)
        ctx.lineTo(mx - Math.tan(hfov / 2) * 80, my - 80); ctx.lineTo(mx + Math.tan(hfov / 2) * 80, my - 80); ctx.fill()
        ctx.save()
        ctx.beginPath(); ctx.rect(353, 33, 114, 80); ctx.clip()
        pillars.forEach((pl) => disc(ctx, mx + pl.x * ms, my - (pl.z + subjD) * ms * 0.6, 1.7, "#f2b684"))
        disc(ctx, mx, my - subjD * ms * 0.6, 3.5, C.coral)
        ctx.restore()
        disc(ctx, mx, my, 3, C.cream)
        pill(ctx, `${f.toFixed(0)} mm · ${f < 28 ? "wide: background far & small" : f > 70 ? "telephoto: background stacked close" : "normal"}`, 12, 268, "plain", "left", 10.5)
        pill(ctx, "hero stays the same size", 12, 12, "warm")
      },
    }
  },
}

// ------------------------------------------------------------------ 39 portrait FOV trap
/** Sunlit castle keep, gatehouse and two flagged towers. Units are metres scaled by s; origin at gate threshold. */
function castle(c: Ctx, cx: number, gy: number, s: number, t: number) {
  const lit = "#f1e2c6", shade = "#cbb592", dark = "#9c8767", roof = "#d6492f", roofD = "#a3301f"
  const R = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(cx + x * s, gy - (y + h) * s, w * s, h * s) }
  const merlons = (x0: number, x1: number, y: number, col: string) => {
    const n = Math.max(2, Math.round((x1 - x0) / 0.34))
    const w = (x1 - x0) / (n * 2 - 1)
    for (let i = 0; i < n; i++) R(x0 + i * 2 * w, y, w, 0.16, col)
  }
  const cone = (x: number, y: number, w: number, h: number) => {
    poly(c, [cx + (x - w / 2) * s, gy - y * s, cx + x * s, gy - (y + h) * s, cx + (x + w / 2) * s, gy - y * s], roof)
    poly(c, [cx + x * s, gy - (y + h) * s, cx + (x + w / 2) * s, gy - y * s, cx + (x + 0.06) * s, gy - y * s], roofD)
    const fx = cx + x * s, fy = gy - (y + h) * s
    c.strokeStyle = "#5b4636"; c.lineWidth = Math.max(0.8, 0.035 * s)
    c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 0.5 * s); c.stroke()
    const wv = Math.sin(t * 4 + x * 3) * 0.05 * s
    poly(c, [fx, fy - 0.5 * s, fx + 0.42 * s, fy - 0.4 * s + wv, fx, fy - 0.26 * s], C.gold)
  }
  // keep
  R(-0.62, 0, 1.24, 3.5, lit); R(0.2, 0, 0.42, 3.5, shade)
  merlons(-0.7, 0.7, 3.5, lit)
  cone(0, 3.66, 1.5, 0.95)
  for (const wy of [2.2, 2.9]) { R(-0.09, wy, 0.18, 0.36, "#4a3b52") }
  // curtain wall
  R(-2.3, 0, 4.6, 1.55, lit); R(-2.3, 0, 4.6, 0.3, shade)
  merlons(-2.3, 2.3, 1.55, lit)
  c.strokeStyle = "rgba(120,96,70,0.28)"; c.lineWidth = Math.max(0.5, 0.012 * s)
  c.beginPath()
  for (let row = 0; row < 4; row++) {
    const y = gy - (0.35 + row * 0.3) * s
    c.moveTo(cx - 2.3 * s, y); c.lineTo(cx + 2.3 * s, y)
  }
  c.stroke()
  // round towers
  for (const tx of [-2.05, 2.05]) {
    R(tx - 0.46, 0, 0.92, 2.7, lit); R(tx + 0.14, 0, 0.32, 2.7, shade)
    merlons(tx - 0.54, tx + 0.54, 2.7, lit)
    cone(tx, 2.86, 1.2, 0.85)
    R(tx - 0.07, 1.7, 0.14, 0.34, "#4a3b52")
  }
  // gatehouse
  R(-0.78, 0, 1.56, 2.1, lit); R(0.34, 0, 0.44, 2.1, shade)
  merlons(-0.84, 0.84, 2.1, lit)
  c.fillStyle = "#3b2a2f"
  c.beginPath()
  c.moveTo(cx - 0.42 * s, gy); c.lineTo(cx - 0.42 * s, gy - 0.9 * s)
  c.arc(cx, gy - 0.9 * s, 0.42 * s, Math.PI, 0)
  c.lineTo(cx + 0.42 * s, gy); c.closePath(); c.fill()
  c.strokeStyle = dark; c.lineWidth = Math.max(0.8, 0.05 * s); c.stroke()
  c.strokeStyle = "rgba(20,12,14,0.7)"; c.lineWidth = Math.max(0.5, 0.02 * s)
  c.beginPath()
  for (let i = -2; i <= 2; i++) { c.moveTo(cx + i * 0.14 * s, gy); c.lineTo(cx + i * 0.14 * s, gy - 1.2 * s) }
  c.stroke()
  // heraldic banner over the gate
  poly(c, [cx - 0.2 * s, gy - 1.95 * s, cx + 0.2 * s, gy - 1.95 * s, cx + 0.2 * s, gy - 1.5 * s, cx, gy - 1.38 * s, cx - 0.2 * s, gy - 1.5 * s], C.coral)
  disc(c, cx, gy - 1.7 * s, 0.07 * s, C.gold)
}
const portrait: DemoSpec = {
  id: "portrait-fov-trap",
  controls: [seg("mode", "FOV lock", [["vert", "Vertical (default)"], ["horiz", "Horizontal"]], "horiz")],
  create() {
    return {
      frame({ ctx, t, p }) {
        stage(ctx)
        const horiz = p.mode === "horiz"
        // scene drawn with a given horizontal coverage into a frame
        const drawScene = (c: Ctx, fx: number, fy: number, fw: number, fh: number, cover: number, rad: number) => {
          c.save()
          rr(c, fx, fy, fw, fh, rad); c.clip()
          // map world x in [-cover/2, cover/2] to frame width; vertical uses same scale
          const s = fw / cover
          const cx = fx + fw / 2, gy = fy + fh * 0.62
          c.fillStyle = vgrad(c, fy, gy, "#3f8fe6", "#8cc4f3", "#fde6bd")
          c.fillRect(fx, fy, fw, fh)
          const sun = c.createRadialGradient(cx - 2.6 * s, gy - 4.6 * s, 0, cx - 2.6 * s, gy - 4.6 * s, 3.2 * s)
          sun.addColorStop(0, "rgba(255,252,230,1)"); sun.addColorStop(0.12, "rgba(255,244,200,0.8)"); sun.addColorStop(1, "rgba(255,236,180,0)")
          c.fillStyle = sun; c.fillRect(fx, fy, fw, fh)
          for (let k = 0; k < 4; k++) {
            const span = fw + 6 * s
            const cxk = fx - 3 * s + ((t * 0.3 * s + k * span * 0.27) % span), cyk = gy - (3.4 + k * 1.15) * s
            cloud(c, cxk, cyk, 0.034 * s * (1 + (k % 2) * 0.4), "#fffaf0", 0.92, "rgba(150,170,215,0.5)")
          }
          // far range + near hills
          c.fillStyle = "#9db6dc"
          c.beginPath(); c.moveTo(fx, gy)
          for (let x = -cover / 2 - 0.2; x <= cover / 2 + 0.3; x += 0.25) c.lineTo(cx + x * s, gy - (0.9 + noise1(x * 0.55, 4) * 0.55 + noise1(x * 2.1, 6) * 0.12) * s)
          c.lineTo(fx + fw, gy); c.fill()
          c.fillStyle = "#7fb07a"
          c.beginPath(); c.moveTo(fx, gy)
          for (let x = -cover / 2 - 0.2; x <= cover / 2 + 0.3; x += 0.25) c.lineTo(cx + x * s, gy - (0.32 + noise1(x * 0.4, 9) * 0.26) * s)
          c.lineTo(fx + fw, gy); c.fill()
          // meadow, path and garden trees
          c.fillStyle = vgrad(c, gy, fy + fh, "#8ecb62", "#4f9440")
          c.fillRect(fx, gy, fw, fy + fh - gy)
          poly(c, [cx - 0.4 * s, gy, cx + 0.4 * s, gy, cx + 1.5 * s, gy + 3.4 * s, cx - 1.5 * s, gy + 3.4 * s], "#edd29a")
          poly(c, [cx + 0.1 * s, gy, cx + 0.4 * s, gy, cx + 1.5 * s, gy + 3.4 * s, cx + 0.5 * s, gy + 3.4 * s], "rgba(190,150,96,0.35)")
          for (const tx of [-3.5, 3.45]) pine(c, cx + tx * s, gy + 0.1 * s, 2.3 * s, "#2f6a3f", "#5fa255")
          castle(c, cx, gy, s, t)
          for (const [bx, by, br] of [[-1.5, 0.12, 0.34], [1.55, 0.14, 0.38], [-2.9, 0.4, 0.42], [2.95, 0.42, 0.4]]) {
            blob(c, cx + bx * s + 0.1 * s, gy + by * s, br * s * 1.2, br * s * 0.3, 0.3, "20,50,20")
            disc(c, cx + bx * s, gy + (by - br * 0.5) * s, br * s, "#2f7a3c")
            disc(c, cx + (bx - br * 0.3) * s, gy + (by - br * 0.75) * s, br * s * 0.6, "#7cc05a")
          }
          const bob = Math.sin(t * 3) * 0.04
          ;[-2.6, 0, 2.6].forEach((x, i) => hero(c, cx + x * s, gy + 0.95 * s - Math.abs(Math.sin(t * 3.2 + i * 1.3)) * 0.22 * s, s / 60 * 1.1, { body: [C.coral, C.sky, C.mint][i], squash: 1 + bob }))
          c.restore()
        }
        // landscape reference: slim tablet bezel
        caption(ctx, "16:9 reference", 100, 50, C.dim, 10, "center")
        ctx.fillStyle = "#05070b"
        rr(ctx, 9, 59, 182, 107, 9); ctx.fill()
        ctx.strokeStyle = "rgba(248,250,252,0.2)"; ctx.lineWidth = 1; ctx.stroke()
        drawScene(ctx, 14, 64, 172, 97, 8, 5)
        caption(ctx, "coverage: 8 m wide", 100, 180, C.cream, 10, "center")
        // portrait phone
        const pw = 112, ph = 200, px = 290, py = 50
        const coverPortrait = horiz ? 8 : 8 * (9 / 16) * (9 / 16)
        ctx.fillStyle = "#2a3040"
        rr(ctx, px - 9.5, py + 44, 3, 26, 1.5); ctx.fill()
        rr(ctx, px + pw + 6.5, py + 58, 3, 36, 1.5); ctx.fill()
        const bz = ctx.createLinearGradient(px - 8, 0, px + pw + 8, 0)
        bz.addColorStop(0, "#3a4154"); bz.addColorStop(0.5, "#141821"); bz.addColorStop(1, "#2b3142")
        ctx.fillStyle = bz
        rr(ctx, px - 8, py - 9, pw + 16, ph + 18, 21); ctx.fill()
        ctx.fillStyle = "#05070b"
        rr(ctx, px - 5.5, py - 6.5, pw + 11, ph + 13, 18.5); ctx.fill()
        drawScene(ctx, px, py, pw, ph, coverPortrait, 14)
        ctx.fillStyle = "#05070b"
        rr(ctx, px + pw / 2 - 16, py + 6, 32, 9, 4.5); ctx.fill()
        ctx.save()
        rr(ctx, px, py, pw, ph, 14); ctx.clip()
        poly(ctx, [px + 14, py, px + 54, py, px - 10, py + ph, px - 50, py + ph], "rgba(255,255,255,0.06)")
        ctx.restore()
        caption(ctx, "coverage", 236, 196, horiz ? C.good : C.bad, 10, "center")
        caption(ctx, `${coverPortrait.toFixed(1)} m wide`, 236, 210, horiz ? C.good : C.bad, 10, "center")
        if (!horiz) {
          pill(ctx, "2 of 3 heroes off-screen", 468, 268, "bad", "right", 10)
          arrow(ctx, 200, 112, 270, 140, alpha(C.cream, 0.5), 1.5)
        } else pill(ctx, "same width, more sky & ground", 468, 268, "good", "right", 10)
        mono(ctx, horiz ? "camera.filmGauge / Fit: horizontal" : "Camera.fieldOfView locks vertical", 14, 240, C.cream, 9.5)
        state(ctx, horiz ? "Horizontal FOV kept" : "Vertical FOV kept: sides cropped", horiz)
      },
    }
  },
}

// ------------------------------------------------------------------ 40 deadzone + look-ahead
const deadzone: DemoSpec = {
  id: "camera-deadzone-lookahead",
  controls: [seg("mode", "Camera", [["locked", "Hard-locked"], ["smart", "Deadzone + look-ahead"]], "smart")],
  create() {
    let camX = 0
    const lead = new Spring(0.9, 0.9, 0, 0)
    const camS = new Spring(1.6, 1, 0, 0)
    const hist: [number, number][] = []
    let prevX = 0
    return {
      frame({ ctx, t, dt, p }) {
        const smart = p.mode === "smart"
        // player motion: runs, stops, reverses, jitters
        const px = Math.sin(t * 0.55) * 380 + Math.sin(t * 1.9) * 26 + Math.sin(t * 5.3) * 5
        const vel = dt > 0 ? (px - prevX) / dt : 0
        prevX = px
        if (smart) {
          const la = lead.update(dt || 0.016, Math.sign(vel) * Math.min(1, Math.abs(vel) / 120) * 70)
          const target = px + la
          const dz = 36
          let want = camS.y
          if (target > want + dz) want = target - dz
          if (target < want - dz) want = target + dz
          camX = camS.update(dt || 0.016, want)
        } else {
          camX = px
          camS.reset(px)
        }
        hist.push([px, camX])
        if (hist.length > 200) hist.shift()
        // moonlit pine valley: three parallax planes anchored to the world so camera motion is readable
        ctx.fillStyle = vgrad(ctx, 0, 214, "#0a0f1c", "#16233c", "#2c4063")
        ctx.fillRect(0, 0, W, H)
        for (let i = 0; i < 30; i++) disc(ctx, hash2(i, 71) * W, 40 + hash2(i, 72) * 80, 0.6 + hash2(i, 73) * 0.6, alpha(C.cream, 0.2 + 0.3 * Math.abs(Math.sin(t + i))))
        glow(ctx, 392, 62, 60, "#c7d2fe", 0.22)
        disc(ctx, 392, 62, 13, "#eef1ff")
        ridge(ctx, 150, 46, "#16233c", 3, camX * 0.12, 0.006)
        ridge(ctx, 178, 38, "#1c2c47", 8, camX * 0.3, 0.008)
        const anchored = (sp: number, spacing: number, fn: (x: number, k: number) => void) => {
          const k0 = Math.floor((camX * sp - W / 2) / spacing) - 1
          for (let k = k0; k < k0 + W / spacing + 3; k++) fn(k * spacing - camX * sp + W / 2, k)
        }
        anchored(0.3, 64, (x, k) => pine(ctx, x + hash2(k, 4) * 20, ridgeY(x + hash2(k, 4) * 20, 178, 38, 8, camX * 0.3, 0.008) + 6, 26 + hash2(k, 5) * 16, "#172740"))
        ridge(ctx, 208, 30, "#22344f", 12, camX * 0.6, 0.01)
        anchored(0.6, 92, (x, k) => pine(ctx, x + hash2(k, 6) * 30, ridgeY(x + hash2(k, 6) * 30, 208, 30, 12, camX * 0.6, 0.01) + 8, 46 + hash2(k, 7) * 26, "#1b2c45", "#2c4667"))
        ground(ctx, 214, "#3a465c", "#18202c")
        anchored(1, 60, (x, k) => {
          line(ctx, x, 216, x - 10, 232, alpha(C.cream, 0.14), 2)
          if (((k % 4) + 4) % 4 === 0) {
            // lamp post
            line(ctx, x + 20, 214, x + 20, 160, "#2f3a50", 3)
            line(ctx, x + 20, 162, x + 30, 162, "#2f3a50", 2.4)
            glow(ctx, x + 30, 168, 30, "#fbbf24", 0.4)
            ctx.fillStyle = C.gold
            rr(ctx, x + 26, 163, 8, 9, 2); ctx.fill()
            blob(ctx, x + 30, 216, 34, 5, 0.12, "251,191,36")
          } else if (((k % 4) + 4) % 4 === 2) {
            ctx.fillStyle = "#4a566e"
            ctx.beginPath(); ctx.ellipse(x + 14, 214, 12, 7, 0, Math.PI, 0); ctx.fill()
            ctx.fillStyle = "rgba(203,213,225,0.25)"
            ctx.beginPath(); ctx.ellipse(x + 11, 212, 6, 3, -0.3, Math.PI, 0); ctx.fill()
          }
        })
        const sx = px - camX + W / 2
        hero(ctx, sx, 214, 0.8, { face: vel >= 0 ? 1 : -1, lean: clamp(vel / 900, -0.2, 0.2) })
        if (smart) {
          ctx.fillStyle = alpha(C.sky, 0.07)
          ctx.fillRect(W / 2 - 36 - lead.y, 120, 72, 100)
          ctx.strokeStyle = alpha(C.sky, 0.75)
          ctx.setLineDash([5, 4])
          ctx.lineWidth = 1.5
          ctx.strokeRect(W / 2 - 36 - lead.y, 120, 72, 100)
          ctx.setLineDash([])
          caption(ctx, "deadzone", W / 2 - 36 - lead.y + 3, 112, C.sky, 10)
          if (Math.abs(lead.y) > 8) {
            arrow(ctx, sx, 96, sx + lead.y * 1.2, 96, C.gold, 2)
            caption(ctx, "lead room", sx + lead.y * 0.6, 84, C.gold, 10, "center")
          }
        }
        // trace
        graphFrame(ctx, 20, 240, 440, 50)
        caption(ctx, "player x (dim) vs camera x (gold)", 28, 250, C.dim, 9.5)
        const minX = -440, maxX = 440
        for (const [idx, col, w] of [[0, alpha(C.cream, 0.35), 1.2], [1, C.gold, 2]] as const) {
          ctx.strokeStyle = col; ctx.lineWidth = w
          ctx.beginPath()
          hist.forEach((h, i) => {
            const xx = 28 + (i / 200) * 424, yy = 282 - ((h[idx] - minX) / (maxX - minX)) * 26
            i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy)
          })
          ctx.stroke()
        }
        state(ctx, smart ? "Deadzone + look-ahead: calm, sees ahead" : "Hard-locked: every twitch shakes the world", smart)
      },
    }
  },
}

// ------------------------------------------------------------------ 41 tilt-shift
/** Paint the static miniature village once: plots, roads, pitched-roof houses, trees with cast shadows. */
function paintVillage(c: Ctx) {
  c.fillStyle = "#7fb858"; c.fillRect(0, 0, W, H)
  for (let i = 0; i < 70; i++) {
    c.fillStyle = i % 2 ? "rgba(190,226,120,0.28)" : "rgba(52,110,52,0.2)"
    c.beginPath(); c.ellipse(hash2(i, 1) * W, hash2(i, 2) * H, 14 + hash2(i, 3) * 22, 6 + hash2(i, 4) * 9, hash2(i, 5) * 3, 0, TAU); c.fill()
  }
  // field plots with crop rows
  for (const [fx, fy, fw, fh, col, row] of [[18, 186, 86, 46, "#d9c06a", "#b89a44"], [356, 26, 104, 40, "#9ccf62", "#6fa84a"], [270, 196, 62, 40, "#c8a15c", "#9c7a3e"]] as const) {
    c.fillStyle = col; rr(c, fx, fy, fw, fh, 4); c.fill()
    c.strokeStyle = row; c.lineWidth = 1.2
    c.beginPath()
    for (let y = fy + 5; y < fy + fh - 2; y += 5) { c.moveTo(fx + 3, y); c.lineTo(fx + fw - 3, y) }
    c.stroke()
  }
  // pond
  c.fillStyle = "#3f8f52"; c.beginPath(); c.ellipse(398, 232, 42, 25, -0.15, 0, TAU); c.fill()
  const pg = c.createLinearGradient(360, 210, 430, 256)
  pg.addColorStop(0, "#8fd8ee"); pg.addColorStop(1, "#3a8fc4")
  c.fillStyle = pg
  c.beginPath(); c.ellipse(398, 231, 37, 21, -0.15, 0, TAU); c.fill()
  c.fillStyle = "rgba(255,255,255,0.6)"
  c.beginPath(); c.ellipse(386, 224, 12, 2.4, -0.2, 0, TAU); c.fill()
  // roads: kerb, asphalt, centre dashes, zebra crossings
  c.fillStyle = "#d8d0bd"; c.fillRect(0, 137, W, 32); c.fillRect(217, 0, 30, H)
  c.fillStyle = "#575866"; c.fillRect(0, 140, W, 26); c.fillRect(220, 0, 24, H)
  c.fillStyle = "#f2ecd8"
  for (let x = 4; x < W; x += 26) if (x < 200 || x > 262) c.fillRect(x, 152, 13, 2)
  for (let y = 6; y < H; y += 26) if (y < 122 || y > 184) c.fillRect(231, y, 2, 13)
  for (let k = 0; k < 5; k++) { c.fillRect(204, 142 + k * 5, 10, 2.6); c.fillRect(250, 142 + k * 5, 10, 2.6); c.fillRect(222 + k * 4.6, 126, 2.6, 9); c.fillRect(222 + k * 4.6, 171, 2.6, 9) }
  // houses
  const walls = ["#f7e7cb", "#f9d2b2", "#efdcf4", "#d6ecf7", "#fbf0d8"]
  const roofs: [string, string][] = [["#e2553a", "#a8321f"], ["#8b62c2", "#5d3d8e"], ["#3f86cc", "#285c96"], ["#e09a3a", "#a86a1e"], ["#4fb3a2", "#2f7c70"]]
  for (let r = 0; r < 6; r++)
    for (let k = 0; k < 9; k++) {
      const x = k * 56 + (r % 2) * 20 - 20, y = r * 52 - 22
      if (Math.abs(y + 22 - 153) < 34 || Math.abs(x + 19 - 232) < 34) continue
      if (x > 330 && y > 180) continue
      if ((x > 330 && y < 60) || (x < 100 && y > 160) || (x > 250 && x < 330 && y > 170)) continue
      const hi = Math.floor(hash2(r, k) * 5), [rl, rd] = roofs[(r * 3 + k) % 5]
      // cast shadow (sun top-left)
      poly(c, [x + 6, y + 16, x + 46, y + 16, x + 52, y + 44, x + 12, y + 44], "rgba(24,52,24,0.34)")
      // front wall with door and windows
      c.fillStyle = walls[hi]; c.fillRect(x, y + 22, 38, 13)
      c.fillStyle = mixHex(walls[hi], "#7a5a48", 0.3); c.fillRect(x, y + 33, 38, 2)
      c.fillStyle = "#6b4630"; c.fillRect(x + 16, y + 26, 6, 9)
      c.fillStyle = "#4b6a92"; c.fillRect(x + 5, y + 25, 6, 5); c.fillRect(x + 27, y + 25, 6, 5)
      c.fillStyle = "rgba(255,255,255,0.7)"; c.fillRect(x + 5, y + 25, 6, 1.2); c.fillRect(x + 27, y + 25, 6, 1.2)
      // pitched roof: sunlit rear plane, shaded front plane, ridge highlight, overhanging eave
      c.fillStyle = rl; c.fillRect(x - 3, y, 44, 12)
      c.fillStyle = rd; c.fillRect(x - 3, y + 12, 44, 12)
      c.fillStyle = "rgba(255,255,255,0.45)"; c.fillRect(x - 3, y + 11, 44, 1.6)
      c.strokeStyle = "rgba(0,0,0,0.16)"; c.lineWidth = 1
      c.beginPath()
      for (let ty = y + 4; ty < y + 24; ty += 4) { c.moveTo(x - 3, ty); c.lineTo(x + 41, ty) }
      c.stroke()
      c.fillStyle = "rgba(20,24,30,0.3)"; c.fillRect(x - 3, y + 24, 44, 1.8)
      if (hash2(k, r + 9) > 0.4) {
        c.fillStyle = "rgba(24,52,24,0.3)"; c.fillRect(x + 31, y + 6, 9, 6)
        c.fillStyle = "#b0553c"; c.fillRect(x + 28, y + 2, 6, 7)
        c.fillStyle = "#e58a6a"; c.fillRect(x + 28, y + 2, 6, 2)
      }
      // garden hedge + tree
      if (hash2(r + 3, k) > 0.35) {
        const tx = x + 47, ty = y + 30
        c.fillStyle = "rgba(24,52,24,0.36)"; c.beginPath(); c.ellipse(tx + 5, ty + 6, 9, 5, 0.5, 0, TAU); c.fill()
        disc(c, tx, ty, 8, "#2f7d3c"); disc(c, tx - 2, ty - 2.5, 5.6, "#57a548"); disc(c, tx - 3.4, ty - 4, 2.6, "#a6da6e")
      }
    }
  // roadside trees
  for (const [tx, ty] of [[60, 128], [128, 178], [176, 128], [300, 178], [352, 128], [440, 178], [208, 60], [256, 250], [256, 44], [208, 232]]) {
    c.fillStyle = "rgba(24,52,24,0.36)"; c.beginPath(); c.ellipse(tx + 5, ty + 6, 8, 4.4, 0.5, 0, TAU); c.fill()
    disc(c, tx, ty, 7, "#2a7238"); disc(c, tx - 1.8, ty - 2.2, 5, "#4f9d44"); disc(c, tx - 3, ty - 3.6, 2.3, "#a3d86c")
  }
}
const tilt: DemoSpec = {
  id: "tilt-shift-dof",
  controls: [seg("mode", "Lens", [["off", "Pin-sharp"], ["on", "Tilt-shift"]], "on"), sl("band", "Focus band", 10, 60, 1, 28, "%")],
  create() {
    const village = layer(W, H, 2)
    paintVillage(village.c)
    const sharp = layer(W, H, 2)
    const small = layer(W / 5, H / 5, 1)
    const blurred = layer(W, H, 1)
    const CARS = ["#ef4444", "#fbbf24", "#38bdf8", "#f8fafc", "#34d399", "#fb7185", "#a78bfa", "#f97316"]
    const car = (c: Ctx, x: number, y: number, dir: number, vertical: boolean, col: string) => {
      c.save()
      c.translate(x, y)
      if (vertical) c.rotate(dir > 0 ? Math.PI / 2 : -Math.PI / 2)
      else if (dir < 0) c.rotate(Math.PI)
      c.fillStyle = "rgba(10,12,20,0.4)"; rr(c, -8, -2.5, 19, 9.5, 3); c.fill()
      c.fillStyle = col; rr(c, -9.5, -4.5, 19, 9, 3); c.fill()
      c.fillStyle = mixHex(col, "#ffffff", 0.45); rr(c, -5, -3.4, 8.5, 6.8, 2); c.fill()
      c.fillStyle = "#1e293b"; c.fillRect(3.2, -3.2, 2.4, 6.4); c.fillRect(-6.6, -3, 1.6, 6)
      c.fillStyle = "#fff7c2"; c.fillRect(8.2, -4, 1.8, 2.2); c.fillRect(8.2, 1.8, 1.8, 2.2)
      c.fillStyle = "#ff3b30"; c.fillRect(-10, -4, 1.5, 2.2); c.fillRect(-10, 1.8, 1.5, 2.2)
      c.fillStyle = "rgba(255,244,190,0.3)"
      c.beginPath(); c.moveTo(10, -4); c.lineTo(24, -7); c.lineTo(24, 7); c.lineTo(10, 4); c.fill()
      c.restore()
    }
    return {
      frame({ ctx, t, p }) {
        const on = p.mode === "on"
        const band = (p.band as number) / 100
        const c = sharp.c
        c.drawImage(village.canvas, 0, 0, W, H)
        // traffic
        for (let i = 0; i < 6; i++) {
          const dir = i % 2 ? 1 : -1
          const x = ((i * 97 + t * (38 + i * 9)) % 560) - 40
          car(c, dir > 0 ? x : W - x, dir > 0 ? 159.5 : 146.5, dir, false, CARS[i])
        }
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 ? 1 : -1
          const y = ((i * 110 + t * (30 + i * 8)) % 380) - 40
          car(c, dir > 0 ? 226 : 238, dir > 0 ? y : H - y, dir, true, CARS[4 + i])
        }
        ctx.drawImage(sharp.canvas, 0, 0, W, H)
        if (on) {
          small.c.imageSmoothingQuality = "high"
          small.c.drawImage(sharp.canvas, 0, 0, W / 5, H / 5)
          const b = blurred.c
          b.globalCompositeOperation = "source-over"
          b.clearRect(0, 0, W, H)
          b.imageSmoothingEnabled = true
          b.imageSmoothingQuality = "high"
          b.drawImage(small.canvas, 0, 0, W, H)
          b.globalCompositeOperation = "destination-in"
          const g = b.createLinearGradient(0, 0, 0, H)
          const mid = 0.52
          g.addColorStop(0, "rgba(0,0,0,1)")
          g.addColorStop(clamp(mid - band / 2 - 0.14), "rgba(0,0,0,1)")
          g.addColorStop(clamp(mid - band / 2), "rgba(0,0,0,0)")
          g.addColorStop(clamp(mid + band / 2), "rgba(0,0,0,0)")
          g.addColorStop(clamp(mid + band / 2 + 0.14), "rgba(0,0,0,1)")
          g.addColorStop(1, "rgba(0,0,0,1)")
          b.fillStyle = g
          b.fillRect(0, 0, W, H)
          ctx.drawImage(blurred.canvas, 0, 0, W, H)
          // toy-model grade: lifted saturation and a warm top light
          ctx.save()
          ctx.globalCompositeOperation = "soft-light"
          ctx.fillStyle = "rgba(255,170,90,0.28)"
          ctx.fillRect(0, 0, W, H)
          ctx.restore()
          const y0 = (mid - band / 2) * H, y1 = (mid + band / 2) * H
          ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.moveTo(462, y0 + 6); ctx.lineTo(470, y0 + 6); ctx.lineTo(470, y1 - 6); ctx.lineTo(462, y1 - 6)
          ctx.stroke()
          pill(ctx, "focus band", 456, mid * H - 10, "plain", "right", 9.5)
        }
        state(ctx, on ? "Tilt-shift: reads as a toy model" : "Pin-sharp: reads as a map", on)
      },
    }
  },
}

// ------------------------------------------------------------------ 42 multiplane parallax
function pagoda(c: Ctx, x: number, y: number, s: number, col: string) {
  c.fillStyle = col
  let w = 22 * s, yy = y
  for (let i = 0; i < 3; i++) {
    const bh = 11 * s, bw = w * 0.56
    c.fillRect(x - bw, yy - bh, bw * 2, bh)
    const ry = yy - bh
    c.beginPath()
    c.moveTo(x - w - 5 * s, ry - 3 * s)
    c.quadraticCurveTo(x - w * 0.7, ry + 1.5 * s, x - bw * 0.9, ry - 6.5 * s)
    c.lineTo(x + bw * 0.9, ry - 6.5 * s)
    c.quadraticCurveTo(x + w * 0.7, ry + 1.5 * s, x + w + 5 * s, ry - 3 * s)
    c.quadraticCurveTo(x + w * 0.6, ry + 3.5 * s, x, ry + 2.5 * s)
    c.quadraticCurveTo(x - w * 0.6, ry + 3.5 * s, x - w - 5 * s, ry - 3 * s)
    c.fill()
    yy = ry - 6 * s
    w *= 0.76
  }
  c.fillRect(x - 1.1 * s, yy - 13 * s, 2.2 * s, 14 * s)
  disc(c, x, yy - 8 * s, 2.2 * s, col)
}
const parallax: DemoSpec = {
  id: "multiplane-parallax",
  controls: [sl("k", "Parallax", 0, 100, 1, 100, "%")],
  create() {
    return {
      frame({ ctx, t, p }) {
        const k = (p.k as number) / 100
        const cam = t * 70
        const ratios = [0.05, 0.18, 0.4, 0.7, 1.35]
        const sp = ratios.map((r) => lerp(0.7, r, k))
        ctx.fillStyle = vgrad(ctx, 0, 230, "#e2795f", "#f6ad79", "#ffd9a6", "#ffecd0")
        ctx.fillRect(0, 0, W, H)
        // sky plane: sun and clouds
        const sunX = ((330 - cam * sp[0]) % 640 + 640) % 640 - 80
        const sg = ctx.createRadialGradient(sunX, 96, 3, sunX, 96, 96)
        sg.addColorStop(0, "rgba(255,252,236,1)"); sg.addColorStop(0.16, "rgba(255,240,196,0.95)"); sg.addColorStop(1, "rgba(255,214,160,0)")
        ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H)
        disc(ctx, sunX, 96, 17, "#fffdf0")
        for (let i = 0; i < 6; i++) {
          const x = ((i * 118 - cam * sp[0] * 1.6) % 700 + 700) % 700 - 90
          cloud(ctx, x, 46 + (i % 3) * 22, 0.8 + (i % 2) * 0.5, "#fff3e2", 0.75, "rgba(226,121,95,0.35)")
        }
        const anchored = (speed: number, spacing: number, fn: (x: number, kk: number) => void) => {
          const off = cam * speed
          const k0 = Math.floor(off / spacing) - 1
          for (let kk = k0; kk < k0 + W / spacing + 3; kk++) fn(kk * spacing - off, kk)
        }
        const mist = (y: number, a: number) => {
          const g = ctx.createLinearGradient(0, y - 26, 0, y + 30)
          g.addColorStop(0, "rgba(255,226,196,0)"); g.addColorStop(1, `rgba(255,226,196,${a})`)
          ctx.fillStyle = g; ctx.fillRect(0, y - 26, W, 56)
        }
        // far: snow-capped range
        ridge(ctx, 168, 76, "#f7ddd0", 1, cam * sp[1], 0.007, 0.3)
        ridge(ctx, 180, 76, "#c595a4", 1, cam * sp[1], 0.007, 0.3)
        mist(176, 0.5)
        // mid: temple hills with pagodas on the crests
        ridge(ctx, 204, 50, "#9a7699", 2, cam * sp[2], 0.006)
        anchored(sp[2], 300, (x, kk) => {
          const px = x + 80 + hash2(kk, 3) * 60
          pagoda(ctx, px, ridgeY(px, 204, 50, 2, cam * sp[2], 0.006) + 4, 1.05 + hash2(kk, 4) * 0.35, "#86638c")
        })
        mist(208, 0.4)
        // trees: pine forest ridge
        ridge(ctx, 240, 40, "#5d4d82", 3, cam * sp[3], 0.008)
        anchored(sp[3], 34, (x, kk) => {
          const px = x + hash2(kk, 5) * 22
          pine(ctx, px, ridgeY(px, 240, 40, 3, cam * sp[3], 0.008) + 6, 34 + hash2(kk, 6) * 30, "#4a3d70", kk % 3 === 0 ? "#6b5a94" : undefined)
        })
        mist(246, 0.24)
        // foreground: big pines, reeds and a torii gate
        ridge(ctx, 292, 26, "#1d1830", 4, cam * sp[4], 0.012)
        anchored(sp[4], 150, (x, kk) => {
          const px = x + hash2(kk, 7) * 70
          const gy = ridgeY(px, 292, 26, 4, cam * sp[4], 0.012) + 10
          if (((kk % 3) + 3) % 3 === 1) {
            // torii
            ctx.fillStyle = "#2a1d3c"
            ctx.fillRect(px - 26, gy - 74, 7, 76); ctx.fillRect(px + 19, gy - 74, 7, 76)
            ctx.fillRect(px - 30, gy - 62, 60, 6)
            ctx.beginPath(); ctx.moveTo(px - 40, gy - 84); ctx.quadraticCurveTo(px, gy - 76, px + 40, gy - 84); ctx.lineTo(px + 37, gy - 73); ctx.quadraticCurveTo(px, gy - 66, px - 37, gy - 73); ctx.fill()
          } else pine(ctx, px, gy, 128 + hash2(kk, 8) * 50, "#1d1830")
        })
        anchored(sp[4], 13, (x, kk) => {
          const gy = ridgeY(x, 292, 26, 4, cam * sp[4], 0.012)
          line(ctx, x, gy + 2, x + 3 + Math.sin(t * 2 + kk) * 2, gy - 9 - hash2(kk, 9) * 9, "#1d1830", 1.6)
        })
        // labels
        const labels = ["sky ×", "far ×", "mid ×", "trees ×", "fg ×"]
        graphFrame(ctx, 380, 12, 88, 104, "speed")
        sp.forEach((s, i) => {
          mono(ctx, `${labels[i]}${s.toFixed(2)}`, 388, 34 + i * 17, C.cream, 9.5)
        })
        state(ctx, k < 0.15 ? "Flat: one sliding wallpaper" : "Each plane its own speed: depth", k >= 0.15)
      },
    }
  },
}

// ------------------------------------------------------------------ 43 occluder cutout
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const occluder: DemoSpec = {
  id: "occluder-cutout",
  controls: [seg("mode", "Occlusion", [["off", "Hidden"], ["dither", "Dither window"], ["sil", "Silhouette"]], "dither")],
  create() {
    const bld = layer(W, H, 2)
    const mask = document.createElement("canvas")
    mask.width = 120; mask.height = 75
    const mctx = mask.getContext("2d")!
    const mimg = mctx.createImageData(120, 75)
    const paintHouse = (b: Ctx) => {
      // shaded west wall with timber framing
      const wg = b.createLinearGradient(160, 0, 240, 0)
      wg.addColorStop(0, "#b38d68"); wg.addColorStop(1, "#c9a47c")
      poly(b, [160, 120, 240, 160, 240, 250, 160, 210], wg)
      const eg = b.createLinearGradient(240, 0, 320, 0)
      eg.addColorStop(0, "#f3dcb6"); eg.addColorStop(1, "#e6c89c")
      poly(b, [240, 160, 320, 120, 320, 210, 240, 250], eg)
      b.strokeStyle = "#5a3a26"; b.lineWidth = 3; b.lineJoin = "round"
      b.beginPath()
      b.moveTo(160, 120); b.lineTo(160, 210); b.lineTo(240, 250); b.lineTo(320, 210); b.lineTo(320, 120)
      b.moveTo(240, 160); b.lineTo(240, 250)
      b.moveTo(160, 165); b.lineTo(240, 205); b.lineTo(320, 165)
      b.moveTo(200, 140); b.lineTo(200, 230); b.moveTo(280, 140); b.lineTo(280, 230)
      b.stroke()
      // stone footing
      poly(b, [160, 202, 240, 242, 240, 250, 160, 210], "#7d6a5c")
      poly(b, [240, 242, 320, 202, 320, 210, 240, 250], "#a08a76")
      // windows + door
      const win = (x: number, y: number, sk: number, lit: boolean) => {
        poly(b, [x, y, x + 16, y + sk * 8, x + 16, y + sk * 8 + 20, x, y + 20], lit ? "#ffd27a" : "#33405e")
        b.strokeStyle = "#5a3a26"; b.lineWidth = 2
        b.beginPath(); b.moveTo(x, y); b.lineTo(x + 16, y + sk * 8); b.lineTo(x + 16, y + sk * 8 + 20); b.lineTo(x, y + 20); b.closePath()
        b.moveTo(x + 8, y + sk * 4); b.lineTo(x + 8, y + sk * 4 + 20); b.stroke()
      }
      win(172, 136, 1, false); win(212, 156, 1, false); win(252, 164, -1, true); win(292, 144, -1, true)
      poly(b, [252, 208, 272, 198, 272, 234, 252, 244], "#6b4630")
      b.strokeStyle = "#3a2416"; b.lineWidth = 1.6
      b.beginPath(); b.moveTo(252, 208); b.lineTo(272, 198); b.lineTo(272, 234); b.lineTo(252, 244); b.closePath(); b.stroke()
      disc(b, 268, 220, 1.6, C.gold)
      // hipped roof: shaded west plane, sunlit east plane, tile courses
      poly(b, [148, 124, 240, 58, 240, 170], "#a53a26")
      poly(b, [240, 58, 332, 124, 240, 170], "#d9553a")
      b.strokeStyle = "rgba(60,16,10,0.35)"; b.lineWidth = 1.2
      b.beginPath()
      for (let i = 1; i < 6; i++) {
        const u = i / 6
        b.moveTo(lerp(240, 148, u), lerp(58, 124, u)); b.lineTo(240, lerp(58, 170, u)); b.lineTo(lerp(240, 332, u), lerp(58, 124, u))
      }
      b.stroke()
      b.strokeStyle = "#fbe0b0"; b.lineWidth = 2
      b.beginPath(); b.moveTo(240, 58); b.lineTo(240, 170); b.stroke()
      b.strokeStyle = "#5a1d12"; b.lineWidth = 2.4
      b.beginPath(); b.moveTo(148, 124); b.lineTo(240, 170); b.lineTo(332, 124); b.stroke()
      // chimney
      poly(b, [276, 66, 290, 60, 290, 92, 276, 98], "#d8c2a0")
      poly(b, [264, 60, 276, 66, 276, 98, 264, 92], "#a58c6c")
      poly(b, [264, 60, 278, 54, 290, 60, 276, 66], "#6b5a4a")
    }
    return {
      frame({ ctx, t, p }) {
        const mode = p.mode
        stage(ctx)
        // iso courtyard: checkered turf, flagstone path
        poly(ctx, [240, 40, 470, 160, 240, 290, 10, 160], "#5f9a4e")
        ctx.save()
        ctx.beginPath(); ctx.moveTo(240, 40); ctx.lineTo(470, 160); ctx.lineTo(240, 290); ctx.lineTo(10, 160); ctx.closePath(); ctx.clip()
        for (let i = 0; i < 10; i++)
          for (let j = 0; j < 10; j++) {
            if ((i + j) & 1) continue
            const ox = 240 + (i - j) * 23, oy = 40 + (i + j) * 12.5
            poly(ctx, [ox, oy, ox + 23, oy + 12.5, ox, oy + 25, ox - 23, oy + 12.5], "rgba(160,214,110,0.2)")
          }
        poly(ctx, [240, 250, 320, 210, 420, 262, 340, 302], "#d9c08e")
        poly(ctx, [240, 250, 330, 205, 470, 275, 380, 320], "rgba(18,40,22,0.3)")
        ctx.restore()
        ctx.strokeStyle = "rgba(9,11,16,0.5)"; ctx.lineWidth = 2
        ctx.beginPath(); ctx.moveTo(240, 40); ctx.lineTo(470, 160); ctx.lineTo(240, 290); ctx.lineTo(10, 160); ctx.closePath(); ctx.stroke()
        leafTree(ctx, 120, 122, 0.62, { sway: Math.sin(t * 1.3) * 1.5 })
        leafTree(ctx, 352, 112, 0.55, { sway: Math.sin(t * 1.1 + 1) * 1.5, seed: 3 })
        // character orbiting the building
        const a = t * 0.7
        const cx = 240 + Math.cos(a) * 150, cy = 160 + Math.sin(a) * 70
        const behind = cy < 175 && Math.abs(cx - 240) < 95 && Math.sin(a) < 0.15
        const drawChar = () => hero(ctx, cx, cy, 0.8, { face: -Math.sin(a) >= 0 ? 1 : -1 })
        if (behind) drawChar()
        // building on its own layer
        const b = bld.c
        b.globalCompositeOperation = "source-over"
        b.clearRect(0, 0, W, H)
        paintHouse(b)
        if (behind && mode === "dither") {
          const d = mimg.data
          const mx = (cx / W) * 120, my = ((cy - 30) / H) * 75
          for (let y = 0; y < 75; y++)
            for (let x = 0; x < 120; x++) {
              const dd = hyp((x - mx) / 1.0, (y - my) / 0.9) / 13
              const fade = clamp(1.25 - dd)
              const th = (BAY[(y & 3) * 4 + (x & 3)] + 0.5) / 16
              const o = (y * 120 + x) * 4
              d[o] = d[o + 1] = d[o + 2] = 0
              d[o + 3] = fade > th ? 255 : 0
            }
          mctx.putImageData(mimg, 0, 0)
          b.globalCompositeOperation = "destination-out"
          b.imageSmoothingEnabled = false
          b.drawImage(mask, 0, 0, W, H)
        }
        ctx.drawImage(bld.canvas, 0, 0, W, H)
        if (!behind) drawChar()
        leafTree(ctx, 150, 262, 0.6, { sway: Math.sin(t * 1.2 + 2) * 1.5, seed: 5 })
        if (behind && mode === "sil") {
          ctx.save()
          ctx.fillStyle = alpha(C.sky, 0.4)
          ctx.strokeStyle = C.sky; ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(cx - 10, cy - 2); ctx.lineTo(cx - 13, cy - 34); ctx.lineTo(cx - 10, cy - 44)
          ctx.arc(cx, cy - 45, 10, Math.PI, 0)
          ctx.lineTo(cx + 13, cy - 34); ctx.lineTo(cx + 10, cy - 2); ctx.closePath()
          ctx.fill(); ctx.stroke()
          ctx.restore()
          glow(ctx, cx, cy - 26, 34, "#38bdf8", 0.3)
        }
        if (behind && mode === "off") pill(ctx, "where did the hero go?", 240, 18, "bad", "center")
        state(ctx, mode === "off" ? "Hidden: player loses the hero" : mode === "dither" ? "Dither window: wall stays, hero shows" : "Silhouette: x-ray outline", mode !== "off")
      },
    }
  },
}

// ------------------------------------------------------------------ 44 silhouette test
type Part = [string, (c: Ctx) => void]
const P = (pts: number[]) => (c: Ctx) => { c.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[i], pts[i + 1]); c.closePath() }
const E = (x: number, y: number, rx: number, ry: number, rot = 0) => (c: Ctx) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU) }
const RR = (x: number, y: number, w: number, h: number, r: number) => (c: Ctx) => { rr(c, x, y, w, h, r) }
const BEAN: Part[] = [
  ["#8f86a6", RR(-23, -14, 19, 14, 6)], ["#8f86a6", RR(4, -14, 19, 14, 6)],
  ["#a59bbd", RR(-27, -132, 54, 124, 27)],
]
const MAGE: Part[] = [
  // staff with crescent head
  ["#7a4a2a", RR(43, -150, 5.5, 150, 2)],
  ["#7a4a2a", (c) => { c.beginPath(); c.arc(45.5, -160, 15, -0.22 * Math.PI, 1.22 * Math.PI, false); c.arc(45.5, -160, 10.5, 1.22 * Math.PI, -0.22 * Math.PI, true); c.closePath() }],
  ["#fbbf24", E(45.5, -160, 6.5, 6.5)],
  // robe with scalloped hem
  ["#4f63cf", (c) => {
    c.beginPath(); c.moveTo(-17, -86); c.lineTo(17, -86); c.lineTo(41, -2)
    c.quadraticCurveTo(31, 7, 21, -1); c.quadraticCurveTo(11, 7, 0, -1); c.quadraticCurveTo(-11, 7, -22, -1); c.quadraticCurveTo(-32, 7, -40, -2)
    c.closePath()
  }],
  // drooping bell sleeves
  ["#3d4fb8", P([-15, -82, -40, -50, -34, -30, -22, -38, -8, -66])],
  ["#3d4fb8", P([13, -82, 50, -72, 50, -58, 38, -40, 26, -50, 10, -64])],
  ["#fbbf24", RR(-13, -62, 26, 5, 2)],
  // head, beard, brim, bent cone hat
  ["#f2d6b8", E(0, -96, 13, 13)],
  ["#eeeaf6", P([-11, -92, 11, -92, 6, -72, 0, -58, -6, -72])],
  ["#35409a", E(0, -106, 33, 7.5, -0.06)],
  ["#35409a", (c) => { c.beginPath(); c.moveTo(-19, -106); c.quadraticCurveTo(-12, -136, -2, -152); c.quadraticCurveTo(8, -168, 26, -166); c.quadraticCurveTo(14, -158, 13, -146); c.quadraticCurveTo(14, -124, 20, -106); c.closePath() }],
  ["#fbbf24", P([-17, -112, 19, -112, 20, -106, -19, -106])],
]
const KNIGHT: Part[] = [
  // cape
  ["#b83a1e", P([-20, -86, 20, -86, 34, -8, 14, -16, 0, -6, -16, -16, -36, -8])],
  // legs + sabatons
  ["#7d8aa3", RR(-20, -46, 16, 44, 4)], ["#7d8aa3", RR(4, -46, 16, 44, 4)],
  ["#5d6880", RR(-25, -11, 23, 11, 4)], ["#5d6880", RR(2, -11, 23, 11, 4)],
  // cuirass + fauld
  ["#aab5c8", P([-23, -88, 23, -88, 18, -42, -18, -42])],
  ["#8a95aa", P([-20, -46, 20, -46, 25, -30, -25, -30])],
  // sword raised
  ["#e8eef8", P([39, -78, 46, -78, 49, -150, 45.5, -160, 42, -150])],
  ["#fbbf24", RR(30, -80, 25, 5.5, 2)], ["#7a4a2a", RR(39.5, -75, 6, 13, 2)],
  // pauldrons
  ["#8a95aa", E(-30, -86, 19, 12.5, -0.22)], ["#8a95aa", E(30, -86, 19, 12.5, 0.22)],
  // kite shield
  ["#38bdf8", (c) => { c.beginPath(); c.moveTo(-62, -92); c.lineTo(-26, -92); c.quadraticCurveTo(-24, -52, -44, -26); c.quadraticCurveTo(-64, -52, -62, -92); c.closePath() }],
  ["#fbbf24", P([-46.5, -86, -41.5, -86, -41.5, -68, -32, -68, -32, -63, -41.5, -63, -41.5, -42, -46.5, -42, -46.5, -63, -56, -63, -56, -68, -46.5, -68])],
  // helm + plume
  ["#f97316", (c) => { c.beginPath(); c.moveTo(4, -124); c.quadraticCurveTo(-8, -158, -36, -150); c.quadraticCurveTo(-22, -142, -24, -126); c.quadraticCurveTo(-12, -134, -4, -122); c.closePath() }],
  ["#cbd3e0", RR(-16, -124, 32, 37, 11)],
  ["#1e2433", RR(-2, -108, 17, 6, 2.5)],
]
const silhouette: DemoSpec = {
  id: "silhouette-test",
  controls: [seg("mode", "View", [["color", "Colour"], ["sil", "Silhouette"]], "sil"), sl("bg", "Background value", 0, 100, 1, 78, "%")],
  create() {
    const relL = (r: number, g: number, b: number) => {
      const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    }
    const ink = "#09090b"
    const figure = (ctx: Ctx, parts: Part[], x: number, y: number, sil: boolean, breathe: number) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(1 / Math.sqrt(breathe), breathe)
      ctx.lineJoin = "round"
      if (!sil) {
        // one dark contour under everything keeps the outer edge crisp
        ctx.strokeStyle = ink; ctx.lineWidth = 4.2
        parts.forEach(([, path]) => { path(ctx); ctx.stroke() })
      }
      parts.forEach(([col, path]) => {
        path(ctx)
        ctx.fillStyle = sil ? ink : col
        ctx.fill()
        if (!sil) {
          ctx.save()
          ctx.clip()
          const sh = ctx.createLinearGradient(-60, 0, 60, 0)
          sh.addColorStop(0, "rgba(255,255,255,0.3)"); sh.addColorStop(0.5, "rgba(255,255,255,0)"); sh.addColorStop(0.5, "rgba(9,9,11,0)"); sh.addColorStop(1, "rgba(9,9,11,0.3)")
          ctx.fillStyle = sh; ctx.fillRect(-70, -180, 140, 190)
          ctx.restore()
          path(ctx); ctx.strokeStyle = "rgba(9,9,11,0.55)"; ctx.lineWidth = 1; ctx.stroke()
        }
      })
      ctx.restore()
    }
    return {
      frame({ ctx, t, p }) {
        const sil = p.mode === "sil"
        const bv = (p.bg as number) / 100
        const bgc = Math.round(lerp(24, 236, bv))
        const bgCol = (k: number) => `rgb(${Math.round(bgc * k)},${Math.round(bgc * 0.96 * k)},${Math.round((bgc * 0.9 + 10) * k)})`
        ctx.fillStyle = bgCol(1)
        ctx.fillRect(0, 0, W, H)
        const gy = 214
        ctx.fillStyle = bgCol(0.93)
        ctx.fillRect(0, gy - 6, W, H - gy + 6)
        const figs: [number, string, Part[], number[], boolean][] = [
          [88, "bean", BEAN, [165, 155, 189], false], [238, "mage", MAGE, [79, 99, 207], true], [396, "knight", KNIGHT, [170, 181, 200], true],
        ]
        figs.forEach(([x, , parts], i) => {
          blob(ctx, x, gy + 1, 46, 7, 0.3, "9,9,11")
          figure(ctx, parts, x, gy, sil, 1 + Math.sin(t * 2 + i * 1.4) * 0.018)
        })
        if (!sil) {
          // face details only exist in colour: the silhouette has to read without them
          disc(ctx, 80, gy - 104, 3, ink); disc(ctx, 96, gy - 104, 3, ink)
          disc(ctx, 233, gy - 98, 1.8, ink); disc(ctx, 243, gy - 98, 1.8, ink)
        }
        // contrast telemetry
        const bgL = relL(bgc, bgc * 0.96, bgc * 0.9 + 10)
        graphFrame(ctx, 12, 228, 456, 62, "silhouette read · contrast against the background")
        figs.forEach(([x, n, , rgbC, reads]) => {
          const fL = sil ? relL(9, 9, 11) : relL(rgbC[0], rgbC[1], rgbC[2])
          const cr = (Math.max(fL, bgL) + 0.05) / (Math.min(fL, bgL) + 0.05)
          const ok = cr >= 3
          pill(ctx, `${n} · ${reads ? "reads" : "generic"}`, x - 58, 249, reads ? "good" : "bad", "left", 9)
          rr(ctx, x - 56, 279.5, 74, 5, 2.5); ctx.fillStyle = alpha(C.cream, 0.1); ctx.fill()
          rr(ctx, x - 56, 279.5, 74 * clamp(Math.log(cr) / Math.log(21)), 5, 2.5); ctx.fillStyle = ok ? C.good : C.bad; ctx.fill()
          line(ctx, x - 56 + 74 * (Math.log(3) / Math.log(21)), 277, x - 56 + 74 * (Math.log(3) / Math.log(21)), 287, alpha(C.cream, 0.6), 1)
          mono(ctx, `${cr.toFixed(1)}:1`, x + 24, 282, ok ? C.good : C.bad, 9.5)
        })
        pill(ctx, sil ? "150 px tall · filled black" : "150 px tall · full colour", 12, 12, "plain", "left", 10.5)
      },
    }
  },
}

// ------------------------------------------------------------------ 45 composition
function temple(c: Ctx, x: number, y: number, s: number) {
  const lit = "#fbf1dc", shade = "#d9c7a6", deep = "#b39d7c"
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  blob(c, 8, 2, 112, 9, 0.28, "20,50,24")
  // stylobate
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i % 2 ? shade : lit
    c.fillRect(-96 + i * 6, -6 * (i + 1), 192 - i * 12, 6)
    c.fillStyle = "rgba(120,96,70,0.25)"; c.fillRect(-96 + i * 6, -6 * i - 1.2, 192 - i * 12, 1.2)
  }
  // cella
  c.fillStyle = "#4a3a5c"; c.fillRect(-74, -78, 148, 60)
  c.fillStyle = "#2c2038"
  c.beginPath(); c.moveTo(-15, -18); c.lineTo(-15, -52); c.arc(0, -52, 15, Math.PI, 0); c.lineTo(15, -18); c.fill()
  glow(c, 0, -34, 26, "#fbbf24", 0.3)
  // columns
  for (let i = 0; i < 6; i++) {
    const cx = -75 + i * 30
    const g = c.createLinearGradient(cx - 7, 0, cx + 7, 0)
    g.addColorStop(0, "#fffaf0"); g.addColorStop(0.55, lit); g.addColorStop(1, deep)
    c.fillStyle = g
    c.fillRect(cx - 6, -76, 12, 58)
    c.fillStyle = shade
    c.fillRect(cx - 8.5, -80, 17, 5); c.fillRect(cx - 8, -21, 16, 3.5)
    c.strokeStyle = "rgba(120,96,70,0.3)"; c.lineWidth = 0.8
    c.beginPath(); c.moveTo(cx - 2, -74); c.lineTo(cx - 2, -22); c.moveTo(cx + 2, -74); c.lineTo(cx + 2, -22); c.stroke()
  }
  // entablature + pediment
  c.fillStyle = lit; c.fillRect(-92, -92, 184, 12)
  c.fillStyle = C.gold; c.fillRect(-92, -86, 184, 2.4)
  c.fillStyle = shade; c.fillRect(-92, -82, 184, 2)
  poly(c, [-98, -92, 0, -128, 98, -92], lit)
  poly(c, [0, -128, 98, -92, 14, -92], "rgba(160,130,96,0.28)")
  poly(c, [-84, -95, 0, -121, 84, -95], "#e9d8b8")
  c.strokeStyle = "#c2452f"; c.lineWidth = 3.4; c.lineJoin = "round"
  c.beginPath(); c.moveTo(-100, -92); c.lineTo(0, -129); c.lineTo(100, -92); c.stroke()
  disc(c, 0, -104, 6.5, C.gold); disc(c, -1.5, -105.5, 2.4, "#fff3b0")
  disc(c, 0, -132, 3.4, C.gold)
  c.restore()
}
const compose: DemoSpec = {
  id: "composition-thirds",
  controls: [seg("mode", "Frame", [["center", "Dead centre"], ["thirds", "Thirds + lead room"], ["plan", "Planimetric"]], "thirds")],
  create() {
    const s = { x: new Spring(1.2, 1, 0, 240), hz: new Spring(1.2, 1, 0, 150), tx: new Spring(1.2, 1, 0, 320), ts: new Spring(1.2, 1, 0, 0.5) }
    return {
      frame({ ctx, t, dt, p }) {
        const mode = p.mode
        const tx = mode === "thirds" ? 160 : 240
        const thz = mode === "thirds" ? 200 : mode === "plan" ? 186 : 150
        const x = s.x.update(dt || 0.016, tx)
        const hz = s.hz.update(dt || 0.016, thz)
        const tpx = s.tx.update(dt || 0.016, mode === "thirds" ? 322 : 240)
        const tps = s.ts.update(dt || 0.016, mode === "plan" ? 1 : 0.52)
        daySky(ctx, t, hz, { top: "#4c94e4", bottom: "#fde8c2", sun: [70, hz - 86], clouds: 5 })
        ridge(ctx, hz - 2, 54, "#9cb4dc", 3, 0, 0.006, 0.22)
        ridge(ctx, hz + 2, 24, "#7fae86", 6, 0, 0.009)
        grassField(ctx, hz, "#9bd068", "#4a8a3a", 3)
        // processional path from the temple steps to the foreground
        const pathW = 34 * tps
        ctx.fillStyle = "#ecd39c"
        ctx.beginPath()
        ctx.moveTo(tpx - pathW / 2, hz + 4)
        ctx.bezierCurveTo(tpx - 40, hz + 40, x + 150, hz + 50, x + 60, H)
        ctx.lineTo(x + 190, H)
        ctx.bezierCurveTo(x + 220, hz + 60, tpx + 30, hz + 40, tpx + pathW / 2, hz + 4)
        ctx.fill()
        // flanking cypress rows
        const cyp = (cx: number, cy: number, h: number) => {
          blob(ctx, cx + h * 0.16, cy + 1, h * 0.3, h * 0.06, 0.3, "20,50,24")
          ctx.fillStyle = "#1f5a3c"
          ctx.beginPath(); ctx.moveTo(cx, cy - h); ctx.quadraticCurveTo(cx + h * 0.2, cy - h * 0.4, cx + h * 0.11, cy); ctx.lineTo(cx - h * 0.11, cy); ctx.quadraticCurveTo(cx - h * 0.2, cy - h * 0.4, cx, cy - h); ctx.fill()
          ctx.fillStyle = "#4f9a52"
          ctx.beginPath(); ctx.moveTo(cx, cy - h); ctx.quadraticCurveTo(cx - h * 0.2, cy - h * 0.4, cx - h * 0.11, cy); ctx.lineTo(cx - h * 0.02, cy); ctx.quadraticCurveTo(cx - h * 0.08, cy - h * 0.4, cx, cy - h); ctx.fill()
        }
        for (const side of [-1, 1]) for (let i = 0; i < 2; i++) cyp(tpx + side * (118 + i * 34) * tps, hz + 6 + i * 3, (96 - i * 14) * tps)
        if (mode === "thirds") for (const [gx, gy] of [[W / 3, (2 * H) / 3], [(2 * W) / 3, H / 3], [W / 3, H / 3], [(2 * W) / 3, (2 * H) / 3]]) {
          ctx.strokeStyle = C.ink; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(gx, gy, 6.5, 0, TAU); ctx.stroke()
          ctx.strokeStyle = C.gold; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(gx, gy, 6.5, 0, TAU); ctx.stroke()
        }
        temple(ctx, tpx, hz + 6, tps)
        const walking = mode !== "plan"
        hero(ctx, x, mode === "plan" ? hz + 40 : hz + 64, mode === "plan" ? 1.0 : 1.25, { face: walking ? 1 : 0, lean: walking ? Math.sin(t * 6) * 0.04 : 0, squash: 1 + Math.abs(Math.sin(t * 6)) * 0.03 })
        // overlay guides
        if (mode === "thirds") {
          for (const gx of [W / 3, (2 * W) / 3]) line(ctx, gx, 0, gx, H, alpha("#ffffff", 0.6), 1)
          for (const gy of [H / 3, (2 * H) / 3]) line(ctx, 0, gy, W, gy, alpha("#ffffff", 0.6), 1)
          arrow(ctx, x + 40, hz + 30, x + 210, hz + 30, alpha(C.ink, 0.75), 2)
          pill(ctx, "lead room: space to walk into", x + 44, hz + 38, "plain", "left", 10)
        } else if (mode === "center") {
          line(ctx, W / 2, 0, W / 2, H, alpha("#ffffff", 0.6), 1)
          line(ctx, 0, H / 2, W, H / 2, alpha("#ffffff", 0.6), 1)
          pill(ctx, "horizon cuts the frame in half · hero hides the temple", 12, 268, "plain", "left", 10)
        } else {
          ctx.setLineDash([4, 4])
          line(ctx, W / 2, 0, W / 2, H, alpha("#ffffff", 0.85), 1.5)
          ctx.setLineDash([])
          pill(ctx, "frontal, symmetric, flat: a storybook plate", 12, 268, "plain", "left", 10)
        }
        state(ctx, mode === "center" ? "Dead centre: static, no story" : mode === "thirds" ? "Thirds + lead room: motion reads" : "Planimetric: deliberate symmetry", mode !== "center")
      },
    }
  },
}

export const cameraDemos = [dolly, portrait, deadzone, tilt, parallax, occluder, silhouette, compose]
