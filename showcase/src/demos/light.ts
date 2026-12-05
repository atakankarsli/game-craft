import {
  Buf, C, H, W, TAU, alpha, blob, caption, clamp, cloud, disc, fract, glow, graphFrame, ground, hash2, hero, hex, lerp, line,
  march, mixHex, mixRGB, mono, noise1, pill, pine, rgb, ridge, ridgeY, rr, smoothstep, stage, state, valueNoise2, hyp, type DemoSpec, type RGB,
} from "./kit"

const seg = (key: string, label: string, opts: [string, string][], def: string) => ({
  kind: "segment" as const, key, label, options: opts.map(([value, l]) => ({ value, label: l })), default: def,
})
const sl = (key: string, label: string, min: number, max: number, step: number, def: number, unit = "") => ({
  kind: "slider" as const, key, label, min, max, step, default: def, unit,
})

const toS = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.pow(v, 1 / 2.2) * 255)
const lin = (c: string): RGB => hex(c).map((v) => Math.pow(v / 255, 2.2)) as RGB
const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b

function norm3(x: number, y: number, z: number): [number, number, number] {
  const l = hyp(x, y, z) || 1
  return [x / l, y / l, z / l]
}
function put(d: Uint8ClampedArray, o: number, r: number, g: number, b: number) {
  d[o] = toS(r); d[o + 1] = toS(g); d[o + 2] = toS(b); d[o + 3] = 255
}

// Ellipsoid sample with anti-aliased coverage. Returns coverage 0..1 and writes the normal into n.
const NRM = new Float64Array(4)
function ellip(x: number, y: number, cx: number, cy: number, rx: number, ry: number): number {
  const u = (x - cx) / rx, v = (y - cy) / ry
  const s = Math.sqrt(u * u + v * v)
  const cov = clamp((1 - s) * Math.min(rx, ry) + 0.5)
  if (cov <= 0) return 0
  const k = s > 0.999 ? 0.999 / s : 1
  const uu = u * k, vv = v * k
  const w = Math.sqrt(Math.max(0, 1 - uu * uu - vv * vv))
  const rz = (rx + ry) * 0.5
  const nx = uu / rx, ny = -vv / ry, nz = w / rz
  const l = hyp(nx, ny, nz) || 1
  NRM[0] = nx / l; NRM[1] = ny / l; NRM[2] = nz / l; NRM[3] = w * rz
  return cov
}

// ------------------------------------------------------------------ 20 chromatic shadows
const chroma: DemoSpec = {
  id: "chromatic-shadows",
  controls: [seg("mode", "Shadow", [["grey", "Grey shadow"], ["chroma", "Warm key · cool fill"]], "chroma"), sl("fill", "Fill chroma", 0, 100, 1, 75, "%")],
  create() {
    const buf = new Buf(240, 150)
    // sand grain and wind ripples are static: bake them once
    const GRAIN = new Float32Array(240 * 150)
    for (let y = 0; y < 150; y++) for (let x = 0; x < 240; x++) {
      const dep = Math.max(0, y - 52)
      const rip = Math.sin(dep * (1.5 - dep * 0.006) + Math.sin(x * 0.045) * 2.2 + x * 0.03)
      GRAIN[y * 240 + x] = 0.9 + valueNoise2(x * 0.9, y * 0.9) * 0.1 + hash2(x, y) * 0.07 + rip * 0.035
    }
    const DUNE = new Float32Array(240), DLIT = new Float32Array(240)
    for (let x = 0; x < 240; x++) { DUNE[x] = 52 - 2.5 - (noise1(x * 0.022, 2) * 0.5 + 0.5) * 7; DLIT[x] = 0.75 + noise1(x * 0.05, 5) * 0.12 }
    return {
      frame({ ctx, t, p }) {
        const on = p.mode === "chroma"
        const k = (p.fill as number) / 100
        const sa = -0.55 + Math.sin(t * 0.35) * 0.25
        const [lx, ly, lz] = norm3(sa, 0.75, 0.45)
        const [hx, hy, hz] = norm3(lx, ly, lz + 1)
        const sun: RGB = on ? [1.18, 0.96, 0.72] : [1.0, 1.0, 1.0]
        const grey: RGB = [0.17, 0.17, 0.18]
        const cool: RGB = [lerp(0.17, 0.08, k), lerp(0.17, 0.11, k), lerp(0.18, 0.44, k)]
        const tint: RGB = [0.03 * k, 0.02 * k, 0.075 * k]
        const amb = on ? cool : grey
        const add = on ? tint : ([0, 0, 0] as RGB)
        const sand = lin("#e9c79a"), red = lin("#e0643f"), teal = lin("#3fb8a6")
        const spheres: [number, number, number, RGB][] = [[90, 82, 34, red], [168, 96, 20, teal]]
        const hor = 52
        const d = buf.d
        const ground = (x: number, y: number, grain: number, out: RGB) => {
          let vis = 1, occ = 1
          for (const [cx, cy, R] of spheres) {
            const sx = cx - (lx / ly) * R * 1.3, sy = cy + R * 0.98
            const ex = (x - sx) / (R * 1.35), ey = (y - sy) / (R * 0.36)
            vis = Math.min(vis, smoothstep(0.55, 1.08, Math.sqrt(ex * ex + ey * ey)))
            const ox = (x - cx) / (R * 0.62), oy = (y - (cy + R * 0.99)) / (R * 0.13)
            occ *= 1 - 0.55 * Math.exp(-(ox * ox + oy * oy))
          }
          out[0] = sand[0] * grain * (sun[0] * ly * vis + amb[0]) * occ + add[0]
          out[1] = sand[1] * grain * (sun[1] * ly * vis + amb[1]) * occ + add[1]
          out[2] = sand[2] * grain * (sun[2] * ly * vis + amb[2]) * occ + add[2]
        }
        const G: RGB = [0, 0, 0]
        for (let y = 0; y < 150; y++)
          for (let x = 0; x < 240; x++) {
            let r: number, g: number, b: number
            const dune = DUNE[x]
            if (y < dune) {
              const v = Math.pow(y / hor, 1.3)
              const sunG = Math.exp(-(((x - 196) / 70) ** 2 + ((y - 44) / 34) ** 2))
              r = lerp(0.3, 0.98, v) + sunG * 0.25; g = lerp(0.44, 0.8, v) + sunG * 0.16; b = lerp(0.9, 0.7, v)
            } else if (y < hor) {
              // far dune ridge, hazed toward the sky
              const lit = DLIT[x]
              r = sand[0] * 1.5 * lit + 0.14; g = sand[1] * 1.45 * lit + 0.13; b = sand[2] * 1.6 * lit + 0.16
            } else {
              ground(x, y, GRAIN[y * 240 + x], G)
              r = G[0]; g = G[1]; b = G[2]
            }
            for (const [cx, cy, R, alb] of spheres) {
              const cov = ellip(x, y, cx, cy, R, R)
              if (cov <= 0) continue
              const nx = NRM[0], ny = NRM[1], nz = NRM[2]
              const diff = Math.max(0, nx * lx + ny * ly + nz * lz)
              const nh = Math.max(0, nx * hx + ny * hy + nz * hz)
              // glazed ceramic: tight sun glint, broad sheen, sky fresnel on the rim, warm sand bounce underneath
              const spec = Math.pow(nh, 90) * 1.5 + Math.pow(nh, 14) * 0.1
              const fres = Math.pow(1 - nz, 3) * 0.42
              const bounce = Math.max(0, -ny) * 0.3 * ly
              const sr = alb[0] * (sun[0] * diff + amb[0] * 1.1) + add[0] + sun[0] * spec + amb[0] * fres * 2.2 + sand[0] * sun[0] * bounce * alb[0] * 2
              const sg = alb[1] * (sun[1] * diff + amb[1] * 1.1) + add[1] + sun[1] * spec + amb[1] * fres * 2.2 + sand[1] * sun[1] * bounce * alb[1] * 2
              const sb = alb[2] * (sun[2] * diff + amb[2] * 1.1) + add[2] + sun[2] * spec + amb[2] * fres * 2.2 + sand[2] * sun[2] * bounce * alb[2] * 2
              r = lerp(r, sr, cov); g = lerp(g, sg, cov); b = lerp(b, sb, cov)
            }
            put(d, (y * 240 + x) * 4, r, g, b)
          }
        buf.draw(ctx)
        const litS: RGB = [0, 0, 0], shS: RGB = [0, 0, 0]
        ground(40, 132, 1, litS)
        ground(112, 116, 1, shS)
        // sample probes
        for (const [px, py] of [[80, 264], [224, 232]]) {
          ctx.strokeStyle = "rgba(9,9,11,0.7)"; ctx.lineWidth = 3
          ctx.beginPath(); ctx.arc(px, py, 6, 0, TAU); ctx.stroke()
          ctx.strokeStyle = C.cream; ctx.lineWidth = 1.5
          ctx.beginPath(); ctx.arc(px, py, 6, 0, TAU); ctx.stroke()
        }
        graphFrame(ctx, 330, 196, 138, 92, "sampled ground")
        const sw = (c: RGB, x: number, label: string) => {
          ctx.fillStyle = rgb([toS(c[0]), toS(c[1]), toS(c[2])])
          rr(ctx, x, 222, 52, 30, 6); ctx.fill()
          ctx.strokeStyle = alpha(C.cream, 0.45); ctx.lineWidth = 1.2; ctx.stroke()
          caption(ctx, label, x, 262, C.cream, 10)
        }
        sw(litS, 342, "lit")
        sw(shS, 404, "shadow")
        const hueOf = (c: RGB) => {
          const [r, g, b] = c
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b)
          if (mx - mn < 0.012) return "grey"
          let h = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn)
          h = ((h * 60) + 360) % 360
          return h < 50 || h > 330 ? "warm" : h < 170 ? "green" : h < 285 ? "cool" : "violet"
        }
        const hs = hueOf(shS)
        caption(ctx, `${hueOf(litS)} → ${hs}`, 342, 276, hs === "cool" || hs === "violet" ? C.good : C.bad, 10)
        state(ctx, on ? "Warm key, cool violet fill" : "Grey shadow: colour dies in the dark", on && k > 0.2)
      },
    }
  },
}

// ------------------------------------------------------------------ 21 rim light / fresnel
const rim: DemoSpec = {
  id: "rim-fresnel",
  controls: [sl("rim", "Rim strength", 0, 100, 1, 80, "%"), sl("width", "Rim width", 0, 100, 1, 55, "%")],
  create() {
    const buf = new Buf(240, 150)
    let tick = 0
    const sminR = (a: number, b: number, k: number) => {
      const h = clamp(0.5 + (0.5 * (b - a)) / k)
      return lerp(b, a, h) - k * h * (1 - h)
    }
    const sdCap = (px: number, py: number, pz: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r1: number, r2: number) => {
      const pax = px - ax, pay = py - ay, paz = pz - az
      const bax = bx - ax, bay = by - ay, baz = bz - az
      const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz + 1e-6))
      return hyp(pax - bax * h, pay - bay * h, paz - baz * h) - lerp(r1, r2, h)
    }
    const armor = lin("#232d42"), rimCol: RGB = [1.0, 0.74, 0.3]
    return {
      frame({ ctx, t, dt, p }) {
        const st = (p.rim as number) / 100 * 2.5
        const ex = lerp(7, 1.4, (p.width as number) / 100)
        const yaw = Math.sin(t * 0.75) * 0.34
        const eye: [number, number, number] = [Math.sin(yaw) * 3.15, 0.14, Math.cos(yaw) * 3.15]
        const ev = norm3(eye[0], eye[1], eye[2])
        if ((tick++ & 1) === 0 || dt === 0) march(buf, {
          eye, target: [0, 0.08, 0], fov: 37, bound: 1.55, steps: 52,
          sdf: (x, y, z) => {
            const ax = Math.abs(x)
            // Sleek broad-shouldered, narrow-waisted armored torso + draped cloak
            const taper = clamp(0.96 + (y + 0.42) * 0.56, 0.58, 1.12)
            const chest = hyp((x / taper) / 0.5, (y + 0.56) / 0.54, (z + 0.02) / 0.32) - 0.84
            const pauldron = sdCap(ax, y, z, 0.32, -0.22, -0.02, 0.66, -0.44, -0.06, 0.19, 0.14)
            const neck = hyp(x, (y + 0.04) * 0.55, z) - 0.2
            const dome = hyp(x / 0.88, (y - 0.34) / 1.04, (z + 0.02) / 0.98) - 0.36
            const jaw = hyp(x / 0.65, (y - 0.1) / 0.72, (z - 0.05) / 0.92) - 0.31
            const crest = sdCap(x, y, z, 0, 0.66, 0.14, 0, 0.54, -0.34, 0.044, 0.068)
            const horn1 = sdCap(ax, y, z, 0.25, 0.48, 0.0, 0.54, 0.68, -0.08, 0.08, 0.042)
            const horn2 = sdCap(ax, y, z, 0.54, 0.68, -0.08, 0.46, 0.94, -0.15, 0.042, 0.013)
            const torso = sminR(sminR(chest, pauldron, 0.08), neck, 0.08)
            const helm = sminR(sminR(dome, jaw, 0.08), crest, 0.04)
            const withHorns = sminR(helm, sminR(horn1, horn2, 0.05), 0.05)
            return sminR(torso, withHorns, 0.06)
          },
          shade: (out, _px, _py, _pz, nx, ny, nz) => {
            const ndv = Math.max(0, nx * ev[0] + ny * ev[1] + nz * ev[2])
            const fill = 0.06 + 0.16 * Math.max(0, -0.4 * nx + 0.35 * ny + 0.75 * nz)
            const fres = Math.pow(1 - ndv, ex) * st
            const topBias = 0.62 + 0.38 * Math.max(0, ny * 0.4 + 0.6)
            out[0] = toS(armor[0] * fill + rimCol[0] * fres * topBias)
            out[1] = toS(armor[1] * fill * 1.05 + rimCol[1] * fres * topBias)
            out[2] = toS(armor[2] * fill * 1.35 + rimCol[2] * fres * topBias)
          },
          bg: (out, u, v) => {
            const dx = (u - 0.5) * 1.7, dy = (v - 0.72) * 1.4
            const sunG = Math.exp(-(dx * dx + dy * dy) * 3.2)
            let r = lerp(0.03, 0.58, v * v) + sunG * 0.8
            let g = lerp(0.045, 0.26, v * v) + sunG * 0.46
            let b = lerp(0.095, 0.2, v) + sunG * 0.14
            const ridge = 0.80 - Math.abs(Math.sin(u * 7.5 + 0.5)) * 0.11 - Math.sin(u * 19) * 0.025
            if (v > ridge) { r *= 0.22; g *= 0.22; b *= 0.3 }
            out[0] = toS(r); out[1] = toS(g); out[2] = toS(b)
          },
        })
        buf.draw(ctx)
        // Subtle glowing cyan visor slit tracking knight yaw
        const vx = 240 - Math.sin(yaw) * 26, vy = 109
        ctx.save()
        ctx.fillStyle = "rgba(56,189,248,0.88)"
        ctx.shadowColor = "#38bdf8"; ctx.shadowBlur = 9
        rr(ctx, vx - 13, vy - 1.5, 10, 3, 1.5); ctx.fill()
        rr(ctx, vx + 3, vy - 1.5, 10, 3, 1.5); ctx.fill()
        ctx.restore()
        mono(ctx, `rim = (1 − N·V)^${ex.toFixed(1)} × ${st.toFixed(1)}`, 14, 286, C.cream, 10.5)
        state(ctx, st < 0.15 ? "No rim: silhouette sinks into dusk" : "Rim light carves the silhouette", st >= 0.15)
      },
    }
  },
}

// ------------------------------------------------------------------ 22 aerial perspective
const aerial: DemoSpec = {
  id: "aerial-perspective",
  controls: [sl("haze", "Haze", 0, 100, 1, 70, "%")],
  create() {
    return {
      frame({ ctx, t, p }) {
        const hz = (p.haze as number) / 100
        const sky = ctx.createLinearGradient(0, 0, 0, 230)
        sky.addColorStop(0, "#3f5cb4")
        sky.addColorStop(0.5, "#f0b995")
        sky.addColorStop(1, "#fde3c0")
        ctx.fillStyle = sky
        ctx.fillRect(0, 0, W, H)
        // warm sun bloom: wide scatter, tight corona, crisp disc
        const sx = 352, sy = 116
        const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150)
        sg.addColorStop(0, "rgba(255,246,214,1)"); sg.addColorStop(0.1, "rgba(255,232,180,0.85)")
        sg.addColorStop(0.4, "rgba(255,200,140,0.3)"); sg.addColorStop(1, "rgba(255,190,130,0)")
        ctx.fillStyle = sg
        ctx.fillRect(0, 0, W, H)
        disc(ctx, sx, sy, 15, "#fffdf2")
        for (let i = 0; i < 4; i++) cloud(ctx, ((i * 150 + t * 6) % 640) - 80, 62 + (i % 2) * 24, 0.6 + (i % 3) * 0.25, "#ffe9d2", 0.5, "rgba(120,110,170,0.3)")
        const haze = hex("#cfc8e2")
        const bases = ["#3a5f78", "#35645a", "#2f5c3a", "#27482a", "#141d16"].map(hex)
        const depth = [5.5, 3.6, 2.2, 1.1, 0.25]
        const lums: number[] = []
        for (let i = 0; i < 5; i++) {
          const f = 1 - Math.exp(-depth[i] * 0.55 * hz * 1.4)
          const col = mixRGB(bases[i], haze, f)
          const dark = mixRGB(mixRGB(bases[i], [10, 20, 14], 0.4), haze, f)
          const litC = mixRGB(mixRGB(bases[i], [255, 196, 120], 0.2), haze, f)
          const baseY = 128 + i * 34
          const off = t * (4 + i * 9)
          const amp = i === 0 ? 74 : 52 - i * 6, freq = 0.005 + i * 0.002, jag = i === 0 ? 0.34 : 0.14
          if (i === 0) {
            // snow line on the far range: paint the ridge light, then the body 9px lower
            ridge(ctx, baseY, amp, rgb(mixRGB([244, 236, 240], haze, f * 0.6)), i, off, freq, jag)
            ridge(ctx, baseY + 9, amp, rgb(col), i, off, freq, jag)
          } else ridge(ctx, baseY, amp, rgb(col), i, off, freq, jag)
          const yAt = (x: number) => ridgeY(x, baseY, amp, i, off, freq, jag)
          if (i === 1) {
            // watchtower keep on the second ridge
            const kx = ((300 - off) % 760 + 760) % 760 - 100, ky = yAt(kx) + 4
            ctx.fillStyle = rgb(dark)
            ctx.fillRect(kx - 9, ky - 34, 18, 36); ctx.fillRect(kx + 9, ky - 16, 26, 18)
            for (let m = 0; m < 3; m++) ctx.fillRect(kx - 11 + m * 9, ky - 39, 5, 6)
            ctx.beginPath(); ctx.moveTo(kx - 12, ky - 39); ctx.lineTo(kx, ky - 56); ctx.lineTo(kx + 12, ky - 39); ctx.fill()
          }
          if (i >= 2) {
            const spacing = 54 - i * 9
            const k0 = Math.floor(off / spacing) - 1
            for (let kk = k0; kk < k0 + W / spacing + 3; kk++) {
              const x = kk * spacing - off + hash2(kk, i) * spacing * 0.6
              const th = (20 + i * 13) * (0.7 + hash2(kk, i + 9) * 0.6)
              pine(ctx, x, yAt(x) + 5, th, rgb(dark), i === 4 ? rgb(litC) : undefined)
            }
          }
          if (i < 4) {
            const fg = ctx.createLinearGradient(0, baseY - 16, 0, baseY + 44)
            fg.addColorStop(0, rgb(haze, 0))
            fg.addColorStop(1, rgb(haze, 0.6 * hz))
            ctx.fillStyle = fg
            ctx.fillRect(0, baseY - 16, W, 60)
            // the sun scatters into every veil of air between the planes
            const wg = ctx.createRadialGradient(sx, baseY + 10, 0, sx, baseY + 10, 170)
            wg.addColorStop(0, `rgba(255,214,160,${0.3 * hz})`); wg.addColorStop(1, "rgba(255,214,160,0)")
            ctx.fillStyle = wg
            ctx.fillRect(0, baseY - 60, W, 130)
          }
          lums.push(lum(col[0], col[1], col[2]) / 255)
        }
        graphFrame(ctx, 14, 14, 132, 96, "value by depth")
        lums.forEach((l, i) => {
          const h = Math.max(2, l * 60)
          rr(ctx, 26 + i * 23, 92 - h, 15, h, 3)
          ctx.fillStyle = mixHex("#1d1a2c", "#fbf3e6", l)
          ctx.fill()
          ctx.strokeStyle = alpha(C.cream, 0.3); ctx.lineWidth = 1; ctx.stroke()
        })
        caption(ctx, "far", 26, 102, C.dim, 9)
        caption(ctx, "near", 134, 102, C.dim, 9, "right")
        pill(ctx, hz < 0.15 ? "No haze: cardboard cut-outs" : "Far = lighter, cooler, softer", 466, 14, hz < 0.15 ? "bad" : "good", "right")
      },
    }
  },
}

// ------------------------------------------------------------------ 23 wrapped lighting
const wrapped: DemoSpec = {
  id: "wrapped-lighting",
  controls: [sl("wrap", "Wrap", 0, 100, 1, 55, "%")],
  create() {
    const buf = new Buf(240, 150)
    return {
      frame({ ctx, t, p }) {
        const w = (p.wrap as number) / 100
        const a = Math.sin(t * 0.6) * 0.9 - 0.2
        const [lx, ly, lz] = norm3(Math.sin(a), 0.35, Math.cos(a) * 0.6)
        const alb = lin("#f1c3a3")
        const term = lin("#ff5a3a")
        const cool = lin("#5a5aa8")
        const d = buf.d
        for (let y = 0; y < 150; y++)
          for (let x = 0; x < 240; x++) {
            const v = y / 150
            let r = lerp(0.012, 0.032, v), g = lerp(0.015, 0.038, v), b = lerp(0.025, 0.056, v)
            for (const [cx, mode] of [[62, 0], [178, 1]] as const) {
              const cov = ellip(x, y, cx, 68, 46, 46)
              if (cov <= 0) continue
              const ndl = NRM[0] * lx + NRM[1] * ly + NRM[2] * lz
              let sr: number, sg: number, sb: number
              if (mode === 0) {
                const dd = Math.max(0, ndl)
                sr = alb[0] * dd * 1.1 + 0.01; sg = alb[1] * dd * 1.1 + 0.01; sb = alb[2] * dd * 1.1 + 0.012
              } else {
                const dd = clamp((ndl + w) / (1 + w))
                const band = smoothstep(0.0, 0.22, dd) * (1 - smoothstep(0.22, 0.55, dd)) * w
                sr = alb[0] * dd * 1.05 + term[0] * band * 0.5 + cool[0] * (1 - dd) * 0.22
                sg = alb[1] * dd * 1.05 + term[1] * band * 0.5 + cool[1] * (1 - dd) * 0.22
                sb = alb[2] * dd * 1.05 + term[2] * band * 0.5 + cool[2] * (1 - dd) * 0.22
              }
              r = lerp(r, sr, cov); g = lerp(g, sg, cov); b = lerp(b, sb, cov)
            }
            put(d, (y * 240 + x) * 4, r, g, b)
          }
        buf.draw(ctx)
        blob(ctx, 124, 236, 70, 8, 0.35)
        blob(ctx, 356, 236, 70, 8, 0.35)
        caption(ctx, "Lambert: N·L", 124, 254, C.cream, 12, "center")
        caption(ctx, "hard black terminator", 124, 270, C.bad, 10, "center")
        caption(ctx, "Wrapped + warm terminator", 356, 254, C.cream, 12, "center")
        mono(ctx, `(N·L + ${w.toFixed(2)}) / ${(1 + w).toFixed(2)}`, 356, 270, w > 0.1 ? C.good : C.dim, 10, "center")
        pill(ctx, "same light, same albedo", 240, 12, "warm", "center")
      },
    }
  },
}

// ------------------------------------------------------------------ 24 god rays
const godrays: DemoSpec = {
  id: "god-rays",
  controls: [sl("rays", "Ray intensity", 0, 100, 1, 75, "%"), seg("motes", "Dust motes", [["off", "Off"], ["on", "On"]], "on")],
  create() {
    const BW = 200, BH = 125, SC = W / BW
    const FLOOR = 104, CAN = 62
    const buf = new Buf(BW, BH)
    const rays = new Buf(BW, BH)
    const Lb = new Float32Array(BW * BH)
    const O = new Float32Array(BW * BH)
    const R = new Float32Array(BW * BH)
    // foreground trunks: centre x and width in buffer pixels (they occlude the light, then get drawn crisp on top)
    const TR: [number, number][] = [[24, 9], [74, 13], [116, 6], [150, 10], [186, 7]]
    const half = (tw: number, y: number) => tw * 0.5 * (0.8 + 0.4 * (y / BH))
    const motes = Array.from({ length: 90 }, (_, i) => ({ x: hash2(i, 1) * W, y: hash2(i, 2) * 250, s: 0.5 + hash2(i, 3) }))
    let tick = 0, lastI = -1
    return {
      frame({ ctx, t, dt, p }) {
        const I = (p.rays as number) / 100
        const sx = 132 + Math.sin(t * 0.15) * 18, sy = 4
        const sway = Math.sin(t * 0.8) * 0.6
        // the light transport is slow-moving: solve it every other frame, draw every frame
        const solve = tick < 2 || (tick & 1) === 1 || dt === 0 || I !== lastI
        tick++; lastI = I
        // 1. canopy gaps and the light that enters through them
        if (solve) for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            const i = y * BW + x
            let open = 0
            if (y < CAN) {
              const th = 0.655 - (1 - y / CAN) * 0.05
              const n = valueNoise2(x * 0.046 + sway * (1 - y / 75), y * 0.062) * 0.66 + valueNoise2(x * 0.14 + sway, y * 0.16) * 0.34
              open = smoothstep(th - 0.04, th + 0.04, n) * smoothstep(CAN, CAN - 22, y)
            }
            for (const [tx, tw] of TR) if (Math.abs(x - tx) < half(tw, y)) open = 0
            O[i] = open
            const dx = x - sx, dy = y - sy
            Lb[i] = open * (0.35 + 2.4 * Math.exp(-(dx * dx + dy * dy) / 1400))
          }
        // 2. radial accumulation toward the sun
        const N = 26
        if (solve) for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            let acc = 0, decay = 1
            const ddx = (sx - x) / N, ddy = (sy - y) / N
            const jit = hash2(x, y)
            let px = x + ddx * jit, py = y + ddy * jit
            for (let k = 0; k < N; k++) {
              px += ddx; py += ddy
              const ix = px | 0, iy = py | 0
              if (ix >= 0 && iy >= 0 && ix < BW && iy < BH) acc += Lb[iy * BW + ix] * decay
              decay *= 0.96
            }
            R[y * BW + x] = acc / N
          }
        // 3. forest interior, canopy, floor with light pools; shafts go to their own additive buffer
        const d = buf.d, rd = rays.d
        if (solve) for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            const i = y * BW + x
            let r: number, g: number, b: number
            const n = valueNoise2(x * 0.12, y * 0.12)
            const ray = R[i] * I
            if (y >= FLOOR) {
              const m = valueNoise2(x * 0.25, y * 0.5), fine = hash2(x, y)
              r = 0.03 + m * 0.03 + fine * 0.012; g = 0.06 + m * 0.05 + fine * 0.02; b = 0.04 + m * 0.02
              // sun pools on the moss
              r += ray * 0.9 * (0.5 + m); g += ray * 1.0 * (0.5 + m); b += ray * 0.25
            } else {
              const v = y / FLOOR
              const mist = Math.exp(-((v - 0.74) ** 2) * 9)
              const inR = 0.028 + mist * 0.1 + n * 0.015, inG = 0.062 + mist * 0.145 + n * 0.02, inB = 0.07 + mist * 0.125
              const canopy = smoothstep(CAN + 8, CAN - 14, y)
              const lfR = 0.018 + n * 0.035, lfG = 0.058 + n * 0.075, lfB = 0.032 + n * 0.02
              const o = O[i]
              // leaves around a gap catch the light: bright translucent green rim
              const rimL = o * (1 - o) * 4
              r = lerp(lerp(inR, lfR, canopy), 1.0, o) + rimL * 0.2
              g = lerp(lerp(inG, lfG, canopy), 0.93, o) + rimL * 0.42
              b = lerp(lerp(inB, lfB, canopy), 0.7, o) + rimL * 0.05
            }
            put(d, i * 4, r, g, b)
            const o4 = i * 4
            rd[o4] = toS(ray * 0.9); rd[o4 + 1] = toS(ray * 0.62); rd[o4 + 2] = toS(ray * 0.26); rd[o4 + 3] = 255
          }
        buf.draw(ctx)
        // far trunks dissolving into mist
        for (const [fx, fw, a] of [[18, 7, 0.5], [118, 6, 0.42], [218, 8, 0.5], [318, 6, 0.4], [408, 7, 0.46], [262, 5, 0.3], [156, 5, 0.3]]) {
          const fg = ctx.createLinearGradient(0, 110, 0, FLOOR * SC)
          fg.addColorStop(0, `rgba(10,26,24,${a})`); fg.addColorStop(1, `rgba(34,66,58,${a * 0.7})`)
          ctx.fillStyle = fg
          ctx.fillRect(fx, 96, fw, FLOOR * SC - 94)
        }
        // crisp foreground trunks: bark, root flare, rim light on the sun side
        const sunX = sx * SC
        TR.forEach(([tx, tw], ti) => {
          const x0 = tx * SC, top = half(tw, 0) * SC, bot = half(tw, FLOOR) * SC, gy = FLOOR * SC + 4
          const lean = sway * 0.6 * (ti % 2 ? 1 : -1)
          const tg = ctx.createLinearGradient(x0 - bot, 0, x0 + bot, 0)
          const toSun = sunX > x0 ? 1 : 0
          tg.addColorStop(toSun ? 0 : 1, "#0b0807"); tg.addColorStop(0.5, "#1a120d"); tg.addColorStop(toSun ? 1 : 0, "#4a3220")
          ctx.fillStyle = tg
          ctx.beginPath()
          ctx.moveTo(x0 - top + lean, 0); ctx.lineTo(x0 + top + lean, 0)
          ctx.lineTo(x0 + bot, gy - 16)
          ctx.quadraticCurveTo(x0 + bot + 2, gy - 4, x0 + bot + 13, gy + 2)
          ctx.lineTo(x0 - bot - 13, gy + 2)
          ctx.quadraticCurveTo(x0 - bot - 2, gy - 4, x0 - bot, gy - 16)
          ctx.closePath(); ctx.fill()
          ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 1.2
          ctx.beginPath()
          for (let k = 1; k < 4; k++) {
            const u = k / 4 - 0.5
            ctx.moveTo(x0 + u * top * 2 + lean, 6 + k * 9); ctx.quadraticCurveTo(x0 + u * (top + bot) + 2, 130, x0 + u * bot * 2, gy - 22 - k * 6)
          }
          ctx.stroke()
          ctx.strokeStyle = `rgba(255,216,150,${0.2 + I * 0.55})`; ctx.lineWidth = 1.6
          ctx.beginPath()
          const side = toSun ? 1 : -1
          ctx.moveTo(x0 + side * top + lean, 26); ctx.lineTo(x0 + side * bot, gy - 18)
          ctx.stroke()
        })
        // volumetric shafts over everything behind the foreground
        rays.put()
        ctx.save()
        ctx.globalCompositeOperation = "lighter"
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"
        ctx.drawImage(rays.canvas, 0, 0, W, H)
        ctx.restore()
        // broad-leaf undergrowth frames the bottom edge
        for (const [fx, fs] of [[28, 1.25], [166, 0.8], [304, 0.95], [454, 1.3]]) {
          for (let k = 0; k < 7; k++) {
            const a = -Math.PI / 2 + (k - 3) * 0.36 + Math.sin(t * 1.1 + fx + k) * 0.035
            const len = (58 - Math.abs(k - 3) * 9) * fs, wd = 6.5 * fs
            const ex = fx + Math.cos(a) * len, ey = H + 6 + Math.sin(a) * len * 0.8
            const mx = fx + Math.cos(a) * len * 0.5, my = H + 6 + Math.sin(a) * len * 0.62
            const nx = -Math.sin(a) * wd, ny = Math.cos(a) * wd
            ctx.fillStyle = k % 2 ? "#040907" : "#07110c"
            ctx.beginPath(); ctx.moveTo(fx, H + 6)
            ctx.quadraticCurveTo(mx + nx, my + ny, ex, ey)
            ctx.quadraticCurveTo(mx - nx, my - ny, fx, H + 6)
            ctx.fill()
          }
        }
        if (p.motes === "on") {
          motes.forEach((m, i) => {
            m.x += (Math.sin(t * 0.5 + i) * 6 + 3) * dt * m.s
            m.y += (Math.cos(t * 0.4 + i * 1.3) * 4 + 2) * dt * m.s
            if (m.x > W) m.x = 0
            if (m.y > 260) m.y = 10
            const bx = clamp((m.x / W) * BW, 0, BW - 1) | 0, by = clamp((m.y / H) * BH, 0, BH - 1) | 0
            const br = clamp(R[by * BW + bx] * I * 3)
            if (br > 0.06) {
              if (br > 0.35 && i % 3 === 0) glow(ctx, m.x, m.y, 7 + m.s * 3, "#ffd78a", br * 0.5)
              disc(ctx, m.x, m.y, 0.9 + m.s * 0.9, `rgba(255,240,200,${br})`)
            }
          })
        }
        state(ctx, I < 0.1 ? "No shafts: the air is empty" : "Shafts + motes: the air has volume", I >= 0.1)
      },
    }
  },
}

// ------------------------------------------------------------------ 25 hemisphere bounce & warm AO
const hemi: DemoSpec = {
  id: "hemisphere-ao",
  controls: [seg("mode", "Ambient", [["flat", "Flat + grey AO"], ["hemi", "Hemisphere + warm AO"]], "hemi")],
  create() {
    const buf = new Buf(240, 150)
    let tick = 0
    const GY = -0.92
    const len3 = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z)
    const sm = (a: number, b: number, k: number) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return lerp(b, a, h) - k * h * (1 - h) }
    const box = (x: number, y: number, z: number, bx: number, by: number, bz: number, r: number) => {
      const qx = Math.abs(x) - bx, qy = Math.abs(y) - by, qz = Math.abs(z) - bz
      return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r
    }
    const OX = 0.8, OY = GY + 0.23, OZ = 0.3, OR = 0.23
    // marble bust on a stone plinth, terracotta orb resting on the grass beside it
    const objects = (x: number, y: number, z: number) => {
      const plinth = Math.min(box(x, y + 0.63, z, 0.31, 0.27, 0.31, 0.02), box(x, y + 0.325, z, 0.38, 0.028, 0.38, 0.016), box(x, y + 0.89, z, 0.39, 0.03, 0.39, 0.012))
      const shoulders = (len3(x / 1.95, (y + 0.12) / 0.86, z / 1.02) - 0.225) * 0.86
      const chest = len3(x, y + 0.13, z - 0.09) - 0.165
      const neck = Math.max(len3(x, 0, z) - 0.075, Math.abs(y - 0.13) - 0.14)
      const head = (len3(x / 0.84, (y - 0.42) / 1.1, (z - 0.02) / 0.96) - 0.215) * 0.84
      const jaw = len3(x, y - 0.3, z - 0.085) - 0.11
      const nose = len3(x, (y - 0.4) * 0.7, z - 0.235) - 0.036
      const brow = (len3(x / 2.3, (y - 0.475) / 0.55, z - 0.185) - 0.055) * 0.55
      const bun = len3(x, y - 0.5, z + 0.2) - 0.1
      // laurel wreath: a torus tilted back around the crown
      const wy = y - 0.55 - z * 0.3
      const ringR = Math.sqrt(x * x + z * z) - 0.205
      const wreath = Math.sqrt(ringR * ringR + wy * wy) - 0.034
      const face = sm(sm(sm(head, jaw, 0.035), nose, 0.025), brow, 0.02)
      const bust = Math.max(sm(sm(sm(shoulders, chest, 0.05), neck, 0.035), Math.min(sm(face, bun, 0.03), wreath), 0.025), -(y + 0.277))
      return Math.min(plinth, bust, len3(x - OX, y - OY, z - OZ) - OR)
    }
    const withGround = (x: number, y: number, z: number) => Math.min(objects(x, y, z), y - GY)
    const OCC: [number, number, number, number][] = [[0, -0.63, 0, 0.44], [0, -0.08, 0, 0.3], [0, 0.44, 0, 0.2], [OX, OY, OZ, OR]]
    const grass = lin("#7fb35a"), marble = lin("#f4efe6"), stone = lin("#b6aa98"), terra = lin("#e89a5c")
    const skyC: RGB = [0.42, 0.55, 0.85], bounce: RGB = [0.4, 0.46, 0.12], flat: RGB = [0.3, 0.3, 0.32]
    return {
      frame({ ctx, t, dt, p }) {
        const on = p.mode === "hemi"
        const L = norm3(-0.5 + Math.sin(t * 0.3) * 0.3, 0.8, 0.4)
        const aoT: RGB = on ? [0.66, 0.34, 0.22] : [0.1, 0.1, 0.1]
        const a = 0.3 + Math.sin(t * 0.27) * 0.36
        const tgt: [number, number, number] = [-0.26, -0.1, 0.1]
        const eye: [number, number, number] = [tgt[0] + Math.sin(a) * 3.3, 0.52, tgt[2] + Math.cos(a) * 3.3]
        // camera basis for the analytic ground / sky
        let fx = tgt[0] - eye[0], fy = tgt[1] - eye[1], fz = tgt[2] - eye[2]
        const fl = len3(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl
        let rx = -fz, rz = fx
        const rl = hyp(rx, rz); rx /= rl; rz /= rl
        const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy
        const tanF = Math.tan((32 * Math.PI) / 360)
        const groundShade = (out: Float32Array, px: number, pz: number) => {
          const blades = 0.76 + valueNoise2(px * 3.1 + 7, pz * 3.1) * 0.26 + valueNoise2(px * 34, pz * 12 + 3) * 0.2 + valueNoise2(px * 9, pz * 9) * 0.08
          const dP = Math.max(Math.abs(px) - 0.4, Math.abs(pz) - 0.4)
          let ao = 1 - 0.8 * Math.exp(-Math.max(dP, 0) * 6.5)
          const dO = hyp(px - OX, pz - OZ)
          ao *= 1 - 0.82 * Math.exp(-((dO / 0.27) ** 2) * 1.15)
          let vis = 1
          for (const [cx, cy, cz, r] of OCC) {
            const hgt = (cy - GY) / L[1]
            const dd = hyp(px - (cx - L[0] * hgt), pz - (cz - L[2] * hgt)) / (r * 1.15)
            vis = Math.min(vis, smoothstep(0.6, 1.14, dd))
          }
          const amb = on ? skyC : flat
          const k = 1 - ao
          const far = clamp((hyp(px - eye[0], pz - eye[2]) - 4.5) / 16)
          const r = grass[0] * blades * (L[1] * vis * 1.05 + amb[0] * 0.5) * lerp(1, aoT[0], k)
          const g = grass[1] * blades * (L[1] * vis * 1.0 + amb[1] * 0.5) * lerp(1, aoT[1], k)
          const b = grass[2] * blades * (L[1] * vis * 0.9 + amb[2] * 0.5) * lerp(1, aoT[2], k)
          out[0] = toS(lerp(r, 0.5, far)); out[1] = toS(lerp(g, 0.68, far)); out[2] = toS(lerp(b, 0.62, far))
        }
        if (tick++ < 1 || (tick & 1) === 0 || dt === 0) march(buf, {
          eye, target: tgt, fov: 32, bound: 1.5, steps: 48,
          sdf: objects,
          shade: (out, px, py, pz, nx, ny, nz, dx, dy, dz) => {
            const isOrb = len3(px - OX, py - OY, pz - OZ) < OR + 0.03
            let alb = isOrb ? terra : py < -0.27 ? stone : marble
            if (!isOrb && py < -0.27) { const sp = 0.88 + valueNoise2(px * 26 + pz * 9, py * 26) * 0.2; alb = [stone[0] * sp, stone[1] * sp, stone[2] * sp] }
            const diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2])
            // ambient occlusion from three taps along the normal (the ground counts as an occluder)
            let occ = 0
            for (const [h, w] of [[0.05, 1], [0.13, 0.7], [0.26, 0.45]]) occ += (w * Math.max(0, h - withGround(px + nx * h, py + ny * h, pz + nz * h))) / h
            const ao = clamp(1 - occ * 0.62)
            const hw = ny * 0.5 + 0.5
            const amb: RGB = on ? [lerp(bounce[0], skyC[0], hw), lerp(bounce[1], skyC[1], hw), lerp(bounce[2], skyC[2], hw)] : flat
            const hv = norm3(L[0] - dx, L[1] - dy, L[2] - dz)
            const spec = Math.pow(Math.max(0, nx * hv[0] + ny * hv[1] + nz * hv[2]), isOrb ? 26 : 50) * (isOrb ? 0.16 : 0.3) * diff
            const k = 1 - ao
            out[0] = toS(alb[0] * (diff * 1.08 + amb[0] * 0.6) * lerp(1, aoT[0], k) + spec)
            out[1] = toS(alb[1] * (diff * 1.0 + amb[1] * 0.6) * lerp(1, aoT[1], k) + spec)
            out[2] = toS(alb[2] * (diff * 0.88 + amb[2] * 0.6) * lerp(1, aoT[2], k) + spec * 0.9)
          },
          bg: (out, u, v) => {
            const su = (u * 2 - 1) * tanF * 1.6, sv = (1 - v * 2) * tanF
            const dx = fx + rx * su + ux * sv, dy = fy + uy * sv, dz = fz + rz * su + uz * sv
            if (dy < -0.004) {
              const th = (GY - eye[1]) / dy
              groundShade(out, eye[0] + dx * th, eye[2] + dz * th)
              return
            }
            const el = dy / hyp(dx, dz)
            const az = Math.atan2(dx, dz)
            const hill = 0.035 + noise1(az * 5, 3) * 0.022 + noise1(az * 17, 5) * 0.008
            if (el < hill) { out[0] = toS(0.2); out[1] = toS(0.36); out[2] = toS(0.3); return }
            const k = clamp(el * 2.6)
            out[0] = toS(lerp(0.82, 0.2, k)); out[1] = toS(lerp(0.86, 0.42, k)); out[2] = toS(lerp(0.9, 0.9, k))
          },
        })
        buf.draw(ctx)
        // crisp foreground blades over the soft ray-marched meadow
        ctx.lineCap = "round"
        for (let i = 0; i < 84; i++) {
          const bx = hash2(i, 11) * (W + 20) - 10, by = 276 + hash2(i, 12) * 34
          const sc = 0.7 + (by - 276) / 34 * 0.9, hgt = (9 + hash2(i, 13) * 12) * sc
          const bend = 0.15 + Math.sin(t * 1.7 + bx * 0.03 + hash2(i, 14) * 6) * 0.22
          const shade = hash2(i, 15)
          ctx.strokeStyle = on ? mixHex("#3f8a3c", "#b9e36a", shade) : mixHex("#4f7a46", "#a9c98a", shade)
          ctx.lineWidth = 2 * sc
          ctx.beginPath(); ctx.moveTo(bx, by)
          ctx.quadraticCurveTo(bx + Math.sin(bend) * hgt * 0.35, by - hgt * 0.6, bx + Math.sin(bend) * hgt, by - Math.cos(bend) * hgt)
          ctx.stroke()
        }
        pill(ctx, on ? "green bounce below · warm crevice AO" : "grey underside · sooty AO", 12, 270, "plain", "left", 9.5)
        state(ctx, on ? "Hemisphere bounce + warm AO" : "Flat ambient + grey AO", on)
      },
    }
  },
}

// ------------------------------------------------------------------ 26 contact shadows
const contact: DemoSpec = {
  id: "contact-shadows",
  controls: [seg("mode", "Shadow", [["none", "None"], ["fixed", "Fixed blob"], ["scaled", "Altitude-scaled"]], "scaled")],
  create() {
    return {
      frame({ ctx, t, p }) {
        stage(ctx, "#0b0f18", "#1a2234")
        ground(ctx, 176, "#b49872", "#7d6448")
        for (let i = 0; i < 9; i++) line(ctx, i * 60, 176, i * 60 - 40, H, "rgba(45,32,20,0.22)", 1)
        const mode = p.mode
        const objs: [number, number, number, number][] = [[120, 1.6, 0, 0], [250, 1.9, 1.3, 1], [375, 1.45, 2.4, 2]]
        objs.forEach(([x, w, ph, kind]) => {
          const alt = Math.pow(Math.abs(Math.sin(t * w + ph)), 0.8) * 80
          const gy = 232
          const a = alt / 80
          if (mode === "fixed") blob(ctx, x, gy, 26, 7, 0.5)
          if (mode === "scaled") {
            blob(ctx, x, gy, 30 * (1 - a * 0.55), 8 * (1 - a * 0.5), 0.6 * (1 - a * 0.75))
            if (alt < 8) blob(ctx, x, gy, 15, 4, 0.7 * (1 - alt / 8))
          }
          const y = gy - alt
          if (kind === 0) hero(ctx, x, y, 0.9, { shadow: false })
          else if (kind === 1) {
            // Banded RPG treasure crate with brass fittings
            const cg = ctx.createLinearGradient(x - 20, y - 46, x + 20, y)
            cg.addColorStop(0, "#9c6842"); cg.addColorStop(1, "#6b4226")
            ctx.fillStyle = cg
            rr(ctx, x - 21, y - 46, 42, 46, 7); ctx.fill()
            ctx.strokeStyle = "#3a2212"; ctx.lineWidth = 1.4; ctx.stroke()
            ctx.fillStyle = "#52321b"
            ctx.fillRect(x - 21, y - 33, 42, 4); ctx.fillRect(x - 21, y - 14, 42, 4)
            // Brass corner brackets + center lock clasp
            ctx.fillStyle = "#eab308"
            rr(ctx, x - 5, y - 35, 10, 11, 2); ctx.fill()
            ctx.fillStyle = "#18181b"
            disc(ctx, x, y - 29.5, 2, "#18181b")
          } else {
            // Glowing arcane orb with rim reflection
            const g = ctx.createRadialGradient(x - 6, y - 26, 2, x, y - 18, 20)
            g.addColorStop(0, "#e0f7ff"); g.addColorStop(0.55, C.sky); g.addColorStop(1, "#0369a1")
            ctx.fillStyle = g
            ctx.beginPath(); ctx.arc(x, y - 18, 18, 0, TAU); ctx.fill()
            ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 1.2; ctx.stroke()
            disc(ctx, x - 6, y - 25, 3.5, "rgba(255,255,255,0.7)")
          }
          if (kind === 0) {
            ctx.setLineDash([2, 3])
            line(ctx, x - 34, gy, x - 34, y, alpha(C.cream, 0.5), 1)
            ctx.setLineDash([])
            mono(ctx, `${alt.toFixed(0)}px`, x - 38, (gy + y) / 2, C.cream, 9.5, "right")
          }
        })
        state(ctx, mode === "none" ? "No shadow: objects float in space" : mode === "fixed" ? "Fixed blob: altitude unreadable" : "Shadow shrinks & fades with height", mode === "scaled")
      },
    }
  },
}

// ------------------------------------------------------------------ 27 practicals & inverse square
const practical: DemoSpec = {
  id: "practicals-inverse-square",
  controls: [seg("mode", "Falloff", [["linear", "Linear disc"], ["inv", "Inverse-square"]], "inv"), sl("I", "Intensity", 10, 100, 1, 60, "%")],
  create() {
    const BW = 160, BH = 100
    const buf = new Buf(BW, BH)
    const lamps: [number, number][] = [[-2.3, 3.2], [1.9, 5.6], [-1.6, 9.5]]
    return {
      frame({ ctx, t, p }) {
        const inv = p.mode === "inv"
        const I = (p.I as number) / 100
        const hor = 40, f = 62, camH = 1.0, lh = 1.7
        const fl = lamps.map((_, i) => 1 + noise1(t * 6 + i * 10, i) * 0.12)
        const d = buf.d
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            let r: number, g: number, b: number
            if (y <= hor) {
              const v = y / hor
              r = lerp(0.01, 0.05, v); g = lerp(0.012, 0.035, v); b = lerp(0.05, 0.1, v)
              if (hash2(x, y) > 0.992 && y < 28) r = g = b = 0.6
            } else {
              const z = (camH * f) / (y - hor)
              const wx = ((x - BW / 2) / f) * z
              const n = valueNoise2(wx * 3, z * 3)
              const cob = 0.08 + n * 0.06 + (fract(wx * 1.6) < 0.06 || fract(z * 1.6) < 0.06 ? -0.04 : 0)
              let E = 0
              lamps.forEach(([lx, lz], i) => {
                const dx = wx - lx, dz = z - lz
                const dd2 = dx * dx + dz * dz
                if (inv) {
                  const dd = Math.sqrt(dd2 + lh * lh)
                  E += (I * 5.5 * fl[i] * lh) / (dd * dd * dd)
                } else {
                  E += I * 0.9 * fl[i] * Math.max(0, 1 - Math.sqrt(dd2) / 2.2)
                }
              })
              r = cob * (0.08 + E * 1.25); g = cob * (0.07 + E * 0.82); b = cob * (0.12 + E * 0.4)
              r = 1 - Math.exp(-r * 3.2); g = 1 - Math.exp(-g * 3.2); b = 1 - Math.exp(-b * 3.2)
            }
            put(d, (y * BW + x) * 4, r, g, b)
          }
        buf.draw(ctx)
        // street frontage: gabled silhouettes, chimneys, mullioned windows
        for (let i = 0; i < 8; i++) {
          const x = i * 64 - 10, h = 40 + hash2(i, 4) * 40
          ctx.fillStyle = "#090b10"
          ctx.fillRect(x, 120 - h, 58, h)
          ctx.beginPath(); ctx.moveTo(x - 5, 120 - h); ctx.lineTo(x + 29, 98 - h); ctx.lineTo(x + 63, 120 - h); ctx.fill()
          if (i % 2) ctx.fillRect(x + 40, 92 - h, 8, 20)
          ctx.strokeStyle = "rgba(120,130,170,0.28)"; ctx.lineWidth = 1
          ctx.beginPath(); ctx.moveTo(x - 5, 120 - h); ctx.lineTo(x + 29, 98 - h); ctx.lineTo(x + 63, 120 - h); ctx.stroke()
          for (let w = 0; w < 2; w++) {
            if (hash2(i, 8 + w) < 0.35) continue
            const wx = x + 10 + w * 26, wy = 132 - h
            glow(ctx, wx + 6, wy + 7, 16, "#ffb45a", 0.22)
            ctx.fillStyle = alpha("#ffc878", 0.9)
            ctx.fillRect(wx, wy, 12, 13)
            ctx.strokeStyle = "#090b10"; ctx.lineWidth = 1.4
            ctx.beginPath(); ctx.moveTo(wx + 6, wy); ctx.lineTo(wx + 6, wy + 13); ctx.moveTo(wx, wy + 6.5); ctx.lineTo(wx + 12, wy + 6.5); ctx.stroke()
          }
        }
        lamps.forEach(([lx, lz], i) => {
          const sx = (lx / lz) * f * 3 + W / 2
          const gy = ((camH * f) / lz) * 3 + hor * 3
          const ly = gy - ((lh * f) / lz) * 3
          const k = 4 / lz
          line(ctx, sx, gy, sx, ly, "#141820", 3 * k + 1)
          ctx.fillStyle = "#141820"
          ctx.fillRect(sx - 3.4 * k, gy - 3 * k, 6.8 * k, 3 * k)
          const r = (10 / lz) * 4 * fl[i]
          const g = ctx.createRadialGradient(sx, ly, 0, sx, ly, r * 4)
          g.addColorStop(0, "rgba(255,226,160,0.95)")
          g.addColorStop(0.25, "rgba(255,170,80,0.35)")
          g.addColorStop(1, "rgba(255,150,60,0)")
          ctx.fillStyle = g
          ctx.beginPath(); ctx.arc(sx, ly, r * 4, 0, TAU); ctx.fill()
          // lantern head: glass, cap and finial
          ctx.fillStyle = "#fff4d6"
          ctx.beginPath(); ctx.moveTo(sx - 2.6 * k, ly + 3.4 * k); ctx.lineTo(sx - 3.6 * k, ly - 3 * k); ctx.lineTo(sx + 3.6 * k, ly - 3 * k); ctx.lineTo(sx + 2.6 * k, ly + 3.4 * k); ctx.closePath(); ctx.fill()
          ctx.fillStyle = "#141820"
          ctx.beginPath(); ctx.moveTo(sx - 5 * k, ly - 3 * k); ctx.lineTo(sx, ly - 7.4 * k); ctx.lineTo(sx + 5 * k, ly - 3 * k); ctx.closePath(); ctx.fill()
          ctx.fillRect(sx - 3.2 * k, ly + 3.2 * k, 6.4 * k, 1.4 * k)
        })
        graphFrame(ctx, 330, 186, 138, 102, "falloff with distance")
        ctx.lineWidth = 2
        for (const m of [0, 1]) {
          ctx.strokeStyle = m === (inv ? 1 : 0) ? C.gold : alpha(C.cream, 0.25)
          ctx.beginPath()
          for (let i = 0; i <= 40; i++) {
            const dd = (i / 40) * 3
            const v = m ? clamp((1.7 / Math.pow(dd * dd + 0.6, 1.5)) * 0.5) : Math.max(0, 1 - dd / 2.2)
            const xx = 342 + i * 2.85, yy = 262 - v * 54
            i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy)
          }
          ctx.stroke()
        }
        caption(ctx, inv ? "1/d²: hot core, long tail" : "linear: flat disc, hard edge", 342, 276, inv ? C.good : C.bad, 9.5)
        state(ctx, inv ? "Inverse-square pools: real lamps" : "Linear discs: stickers on the floor", inv)
      },
    }
  },
}

// ------------------------------------------------------------------ 28 key-to-fill ratio
const ratio: DemoSpec = {
  id: "key-fill-ratio",
  controls: [sl("r", "Key : fill", 0, 4, 0.05, 1.58, "")],
  create() {
    const buf = new Buf(200, 125)
    return {
      frame({ ctx, t, p }) {
        const rv = Math.pow(2, p.r as number)
        const name = rv < 1.6 ? "High-key 1:1" : rv < 4.5 ? "Portrait ~3:1" : rv < 10 ? "Dramatic 8:1" : "Chiaroscuro 16:1"
        const keyA = -0.75 + Math.sin(t * 0.4) * 0.08
        const [kx, ky, kz] = norm3(keyA, 0.35, 0.6)
        const [fx, fy, fz] = norm3(0.85, 0.05, 0.55)
        const skin = lin("#eab894"), shirt = lin("#4f6fa8")
        const bgV = lerp(0.42, 0.03, clamp((p.r as number) / 4))
        const d = buf.d
        let litL = 0, shL = 0
        const parts: [number, number, number, number, RGB][] = [[100, 118, 64, 34, shirt], [100, 54, 28, 34, skin]]
        for (let y = 0; y < 125; y++)
          for (let x = 0; x < 200; x++) {
            let r = bgV * 0.9, g = bgV * 0.82, b = bgV * 0.78
            for (const [cx, cy, rx, ry, alb] of parts) {
              const cov = ellip(x, y, cx, cy, rx, ry)
              if (cov <= 0) continue
              const nx = NRM[0], ny = NRM[1], nz = NRM[2]
              const key = Math.max(0, nx * kx + ny * ky + nz * kz)
              const fill = Math.max(0, nx * fx + ny * fy + nz * fz) / rv
              const sr = alb[0] * (key * 1.1 + fill * 0.85 + 0.01)
              const sg = alb[1] * (key * 1.0 + fill * 0.9 + 0.01)
              const sb = alb[2] * (key * 0.85 + fill * 1.05 + 0.012)
              r = lerp(r, sr, cov); g = lerp(g, sg, cov); b = lerp(b, sb, cov)
              if (alb === skin && x === 84 && y === 60) litL = lum(sr, sg, sb)
              if (alb === skin && x === 116 && y === 60) shL = lum(sr, sg, sb)
            }
            put(d, (y * 200 + x) * 4, r, g, b)
          }
        buf.draw(ctx, 0, 0, W, H)
        // Stylised hair, eyes and collar drawn over the studio-lit bust (the lit skin underneath is the measurement)
        const fxp = 240, fyp = 130
        ctx.save()
        const hairG = ctx.createLinearGradient(fxp - 70, 0, fxp + 70, 0)
        hairG.addColorStop(0, mixHex("#3a2a22", "#c98a4a", clamp(0.5 - (p.r as number) * 0.05))); hairG.addColorStop(0.45, "#241a18"); hairG.addColorStop(1, "#120d10")
        ctx.fillStyle = hairG
        ctx.beginPath()
        ctx.moveTo(fxp - 69, fyp - 4)
        ctx.bezierCurveTo(fxp - 80, fyp - 70, fxp - 44, fyp - 98, fxp + 4, fyp - 94)
        ctx.bezierCurveTo(fxp + 52, fyp - 96, fxp + 82, fyp - 62, fxp + 68, fyp - 2)
        ctx.bezierCurveTo(fxp + 62, fyp - 34, fxp + 46, fyp - 52, fxp + 18, fyp - 56)
        ctx.bezierCurveTo(fxp - 4, fyp - 40, fxp - 40, fyp - 44, fxp - 58, fyp - 30)
        ctx.bezierCurveTo(fxp - 62, fyp - 22, fxp - 66, fyp - 14, fxp - 69, fyp - 4)
        ctx.closePath(); ctx.fill()
        // swept fringe strands
        ctx.strokeStyle = "rgba(255,214,170,0.2)"; ctx.lineWidth = 1.6; ctx.lineCap = "round"
        for (let k = 0; k < 5; k++) {
          ctx.beginPath(); ctx.moveTo(fxp - 52 + k * 16, fyp - 84 + Math.abs(k - 2) * 5)
          ctx.quadraticCurveTo(fxp - 40 + k * 15, fyp - 66, fxp - 50 + k * 17, fyp - 46); ctx.stroke()
        }
        // eyes: sclera, iris, pupil, catchlight, lash line
        for (const s2 of [-1, 1]) {
          const exx = fxp + s2 * 24, eyy = fyp - 6
          ctx.fillStyle = "rgba(255,250,244,0.92)"
          ctx.beginPath(); ctx.ellipse(exx, eyy, 9.5, 5.4, 0, 0, TAU); ctx.fill()
          ctx.save()
          ctx.beginPath(); ctx.ellipse(exx, eyy, 9.5, 5.4, 0, 0, TAU); ctx.clip()
          disc(ctx, exx + 1, eyy + 0.4, 5.2, "#3b6f8f"); disc(ctx, exx + 1, eyy + 0.4, 2.6, "#0b0b10")
          ctx.restore()
          disc(ctx, exx - 1.4, eyy - 1.8, 1.5, "rgba(255,255,255,0.9)")
          ctx.strokeStyle = "rgba(22,16,20,0.85)"; ctx.lineWidth = 2.2
          ctx.beginPath(); ctx.ellipse(exx, eyy, 9.8, 5.6, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke()
          ctx.strokeStyle = "rgba(26,18,20,0.8)"; ctx.lineWidth = 3.4
          ctx.beginPath(); ctx.moveTo(exx - s2 * 13, fyp - 17); ctx.quadraticCurveTo(exx, fyp - 24, exx + s2 * 13, fyp - 19); ctx.stroke()
        }
        ctx.strokeStyle = "rgba(70,34,28,0.4)"; ctx.lineWidth = 2.4
        ctx.beginPath(); ctx.moveTo(fxp + 1, fyp); ctx.quadraticCurveTo(fxp + 8, fyp + 20, fxp - 1, fyp + 25); ctx.stroke()
        ctx.strokeStyle = "rgba(120,44,40,0.6)"; ctx.lineWidth = 2.8
        ctx.beginPath(); ctx.moveTo(fxp - 14, fyp + 42); ctx.quadraticCurveTo(fxp, fyp + 49, fxp + 14, fyp + 42); ctx.stroke()
        ctx.strokeStyle = "rgba(255,230,214,0.3)"; ctx.lineWidth = 1.6
        ctx.beginPath(); ctx.moveTo(fxp - 8, fyp + 51); ctx.quadraticCurveTo(fxp, fyp + 54, fxp + 8, fyp + 51); ctx.stroke()
        // gold-trimmed collar on the tunic
        ctx.strokeStyle = alpha(C.gold, 0.85); ctx.lineWidth = 3; ctx.lineJoin = "round"
        ctx.beginPath(); ctx.moveTo(fxp - 46, fyp + 96); ctx.lineTo(fxp, fyp + 132); ctx.lineTo(fxp + 46, fyp + 96); ctx.stroke()
        ctx.strokeStyle = "rgba(9,11,16,0.45)"; ctx.lineWidth = 1.2
        ctx.beginPath(); ctx.moveTo(fxp - 46, fyp + 100); ctx.lineTo(fxp, fyp + 136); ctx.lineTo(fxp + 46, fyp + 100); ctx.stroke()
        ctx.restore()
        graphFrame(ctx, 330, 14, 138, 78, "measured cheeks")
        const meas = litL / Math.max(shL, 1e-4)
        mono(ctx, `ratio ${meas.toFixed(1)} : 1`, 340, 44, C.cream, 12)
        mono(ctx, `${Math.log2(Math.max(1, meas)).toFixed(1)} stops apart`, 340, 66, C.gold, 10)
        pill(ctx, name, 14, 12, rv > 1.6 && rv < 10 ? "good" : "warm")
        caption(ctx, "warm key from the left · cool fill from the right", 14, 286, C.cream, 10.5)
      },
    }
  },
}

export const lightDemos = [chroma, rim, aerial, wrapped, godrays, hemi, contact, practical, ratio]
