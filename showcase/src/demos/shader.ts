import {
  Buf, C, H, W, TAU, alpha, blob, caption, clamp, cloud, fract, graphFrame, hash2, hex, layer, lerp, line, march,
  mixHex, mono, noise1, pill, rgb, rr, smoothstep, stage, state, valueNoise2, hyp, type DemoSpec, type RGB,
} from "./kit"

const seg = (key: string, label: string, opts: [string, string][], def: string) => ({
  kind: "segment" as const, key, label, options: opts.map(([value, l]) => ({ value, label: l })), default: def,
})
const sl = (key: string, label: string, min: number, max: number, step: number, def: number, unit = "") => ({
  kind: "slider" as const, key, label, min, max, step, default: def, unit,
})
const toS = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.pow(v, 1 / 2.2) * 255)
const lin = (c: string): RGB => hex(c).map((v) => Math.pow(v / 255, 2.2)) as RGB

function sdRBox(x: number, y: number, z: number, bx: number, by: number, bz: number, r: number) {
  const qx = Math.abs(x) - bx, qy = Math.abs(y) - by, qz = Math.abs(z) - bz
  return hyp(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r
}
function smin(a: number, b: number, k: number) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k)
  return lerp(b, a, h) - k * h * (1 - h)
}
function camBasis(eye: number[], tgt: number[]) {
  let fx = tgt[0] - eye[0], fy = tgt[1] - eye[1], fz = tgt[2] - eye[2]
  const fl = hyp(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl
  let rx = -fz, rz = fx
  const rl = hyp(rx, rz); rx /= rl; rz /= rl
  const ry = 0
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx
  return { rx, ry, rz, ux, uy, uz }
}

// ------------------------------------------------------------------ 29 triplanar
const triplanar: DemoSpec = {
  id: "triplanar",
  controls: [seg("mode", "Projection", [["planar", "Top-down UV"], ["tri", "Triplanar"]], "tri"), sl("sharp", "Blend sharpness", 1, 8, 1, 4)],
  create() {
    const buf = new Buf(240, 150)
    let tick = 0
    const brick = (u: number, v: number, out: Float32Array) => {
      const bh = 0.16, bw = 0.32
      const row = Math.floor(v / bh)
      const uu = u / bw + (row & 1) * 0.5
      const fu = fract(uu), fv = fract(v / bh)
      // Smooth bevelled mortar seam + stone surface grain
      const mortarU = smoothstep(0.055, 0.095, fu) * (1 - smoothstep(0.92, 0.96, fu))
      const mortarV = smoothstep(0.09, 0.16, fv) * (1 - smoothstep(0.86, 0.93, fv))
      const face = mortarU * mortarV
      const h = hash2(row, Math.floor(uu))
      const grain = (valueNoise2(u * 14, v * 14) - 0.5) * 0.08
      const bev = 0.88 + 0.18 * smoothstep(0.1, 0.45, fv)
      const br = (lerp(0.56, 0.78, h) + grain) * bev
      const bg = (lerp(0.24, 0.36, h) + grain * 0.6) * bev
      const bb = (lerp(0.14, 0.22, h) + grain * 0.4) * bev
      // Deep warm charcoal-slate mortar
      out[0] = lerp(0.16, br, face)
      out[1] = lerp(0.15, bg, face)
      out[2] = lerp(0.18, bb, face)
    }
    const tA = new Float32Array(3), tB = new Float32Array(3), tC = new Float32Array(3)
    return {
      frame({ ctx, t, dt, p }) {
        const tri = p.mode === "tri"
        const k = p.sharp as number
        const a = t * 0.32 + 0.65
        const eye: [number, number, number] = [Math.cos(a) * 3.05, 1.72, Math.sin(a) * 3.05]
        if ((tick++ & 1) === 0 || dt === 0) march(buf, {
          eye, target: [0, 0.12, 0], fov: 41, bound: 1.75, steps: 58,
          sdf: (x, y, z) => {
            const base = sdRBox(x, y + 0.12, z, 0.82, 0.42, 0.82, 0.06)
            const tier = sdRBox(x + 0.24, y - 0.36, z + 0.16, 0.42, 0.34, 0.42, 0.05)
            const dome = hyp(x - 0.32, y - 0.56, z - 0.22) - 0.42
            return smin(Math.min(base, tier), dome, 0.08)
          },
          shade: (out, px, py, pz, nx, ny, nz) => {
            const S = 1.65
            if (tri) {
              let wx = Math.pow(Math.abs(nx), k), wy = Math.pow(Math.abs(ny), k), wz = Math.pow(Math.abs(nz), k)
              const s = wx + wy + wz; wx /= s; wy /= s; wz /= s
              brick(pz * S + 5, py * S + 5, tA)
              brick(px * S + 5, pz * S + 5, tB)
              brick(px * S + 5, py * S + 5, tC)
              out[0] = tA[0] * wx + tB[0] * wy + tC[0] * wz
              out[1] = tA[1] * wx + tB[1] * wy + tC[1] * wz
              out[2] = tA[2] * wx + tB[2] * wy + tC[2] * wz
            } else {
              brick(px * S + 5, pz * S + 5, tB)
              out[0] = tB[0]; out[1] = tB[1]; out[2] = tB[2]
            }
            const dif = Math.max(0, nx * -0.48 + ny * 0.76 + nz * 0.44)
            const fill = Math.max(0, nx * 0.55 + ny * 0.15 - nz * 0.45) * 0.28
            const ao = clamp(0.62 + (py + 0.55) * 0.42)
            const sh = (0.24 + 0.98 * dif) * ao
            const rim = Math.pow(clamp(1 - Math.abs(nz)), 3) * Math.max(0, ny * 0.5 + 0.5) * 0.18
            out[0] = toS(out[0] * (sh * 1.08 + fill * 0.4) + rim * 0.95 + 0.012)
            out[1] = toS(out[1] * (sh * 1.0 + fill * 0.65) + rim * 0.75 + 0.015)
            out[2] = toS(out[2] * (sh * 0.92 + fill * 1.05) + rim * 0.9 + 0.022)
          },
          bg: (out, u, v) => {
            const rad = hyp((u - 0.5) * 1.35, v - 0.44)
            const glow = Math.max(0, 1 - rad * 1.35) * 0.024
            out[0] = toS(lerp(0.012, 0.028, v) + glow * 0.9)
            out[1] = toS(lerp(0.015, 0.034, v) + glow * 1.0)
            out[2] = toS(lerp(0.024, 0.052, v) + glow * 1.45)
          },
        })
        buf.draw(ctx)
        if (!tri) pill(ctx, "side walls: smeared streaks", 466, 260, "bad", "right")
        else pill(ctx, "every face: even masonry", 466, 260, "good", "right")
        state(ctx, tri ? "Triplanar: 3 projections blended by normal" : "Top-down UV: cliffs stretch", tri)
      },
    }
  },
}

// ------------------------------------------------------------------ 30 matcap
function makeMatcap(kind: string) {
  const N = 128
  const data = new Uint8ClampedArray(N * N * 4)
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const nx = (i + 0.5) / N * 2 - 1, ny = 1 - (j + 0.5) / N * 2
      const q = 1 - nx * nx - ny * ny
      const nz = Math.sqrt(Math.max(0, q))
      const L = [-0.48, 0.62, 0.62]
      const L2 = [0.68, -0.18, 0.71]
      const d = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2])
      const d2 = Math.max(0, nx * L2[0] + ny * L2[1] + nz * L2[2])
      const Rx = 2 * nz * nx, Ry = 2 * nz * ny, Rz = 2 * nz * nz - 1
      const spec = (e: number) => Math.pow(Math.max(0, Rx * L[0] + Ry * L[1] + Rz * L[2]), e)
      const fres = Math.pow(1 - nz, 2.6)
      let r: number, g: number, b: number
      if (kind === "clay") {
        const base = lin("#d47e5c")
        r = base[0] * (0.24 + 0.92 * d + 0.16 * d2) + spec(16) * 0.14 + fres * 0.12
        g = base[1] * (0.22 + 0.88 * d + 0.18 * d2) + spec(16) * 0.12 + fres * 0.08
        b = base[2] * (0.28 + 0.82 * d + 0.24 * d2) + spec(16) * 0.1 + fres * 0.1
      } else if (kind === "gold") {
        // Rich ZBrush-style studio metallic gold: deep dark bronze troughs vs blazing amber-gold rim & specular
        const band = Math.exp(-Math.pow((Ry - 0.36) * 3.6, 2)) * 1.15
          + Math.exp(-Math.pow((Ry + 0.35) * 4.5, 2)) * 0.32
          + smoothstep(0.68, 0.92, Ry) * 0.65
        const sideRefl = Math.exp(-Math.pow((Rx + 0.42) * 3.5, 2)) * smoothstep(-0.3, 0.6, Ry) * 0.48
        const base = 0.035 + band + sideRefl
        const s = spec(72) * 2.4 + fres * 0.24
        r = 1.0 * base + s * 1.0
        g = 0.64 * base + s * 0.84
        b = 0.16 * base + s * 0.44
      } else if (kind === "jade") {
        const core = Math.pow(nz, 0.65)
        const sss = Math.pow(1 - nz, 1.8) * (0.3 + 0.7 * d)
        r = lerp(0.015, 0.14, core) + sss * 0.25 + spec(48) * 0.75
        g = lerp(0.14, 0.68, core) * (0.55 + 0.55 * d) + sss * 0.55 + spec(48) * 0.85
        b = lerp(0.1, 0.44, core) + sss * 0.35 + spec(48) * 0.75
      } else {
        const sheen = Math.pow(1 - nz, 2.0)
        r = 0.16 * (0.14 + 0.38 * d) + sheen * 0.92 + d2 * 0.05
        g = 0.025 * (0.18 + 0.35 * d) + sheen * 0.28 + d2 * 0.04
        b = 0.11 * (0.18 + 0.42 * d) + sheen * 0.56 + d2 * 0.1
      }
      const o = (j * N + i) * 4
      data[o] = toS(r); data[o + 1] = toS(g); data[o + 2] = toS(b); data[o + 3] = q > 0 ? 255 : 0
    }
  const c = document.createElement("canvas")
  c.width = N; c.height = N
  c.getContext("2d")!.putImageData(new ImageData(data, N, N), 0, 0)
  return { data, N, canvas: c }
}
const matcap: DemoSpec = {
  id: "matcap",
  controls: [seg("mat", "Matcap", [["clay", "Clay"], ["gold", "Gold"], ["jade", "Jade"], ["velvet", "Velvet"]], "gold")],
  create() {
    const buf = new Buf(240, 150)
    let tick = 0
    const caps: Record<string, ReturnType<typeof makeMatcap>> = {}
    for (const k of ["clay", "gold", "jade", "velvet"]) caps[k] = makeMatcap(k)
    // Sculpted Horned Knight / Guardian Helmet Bust SDF
    const sdCapsule = (px: number, py: number, pz: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r1: number, r2: number) => {
      const pax = px - ax, pay = py - ay, paz = pz - az
      const bax = bx - ax, bay = by - ay, baz = bz - az
      const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz + 1e-6))
      return hyp(pax - bax * h, pay - bay * h, paz - baz * h) - lerp(r1, r2, h)
    }
    return {
      frame({ ctx, t, dt, p }) {
        const mc = caps[p.mat as string] ?? caps.gold
        const a = t * 0.48
        const eye = [Math.cos(a) * 3.0, 0.55 + Math.sin(t * 0.42) * 0.25, Math.sin(a) * 3.0]
        const B = camBasis(eye, [0, 0.04, 0])
        if (tick++ < 1 || (tick & 1) === 0 || dt === 0) march(buf, {
          eye: eye as [number, number, number], target: [0, 0.06, 0], fov: 38, bound: 1.55, steps: 56,
          sdf: (x, y, z) => {
            const ax = Math.abs(x)
            // Tapered V-shaped heroic armored chest plastron (narrows smoothly toward waist, zero boxy slab)
            const taper = clamp(1.0 + (y + 0.45) * 0.52, 0.62, 1.18)
            const chest = hyp((x / taper) / 0.56, (y + 0.58) / 0.52, (z + 0.02) / 0.36) - 0.86
            const cutBot = -y - 0.82
            const plastron = Math.max(chest, cutBot)
            // Sculpted rounded gorget collar + neck
            const gorget = hyp(hyp(x * 0.95, z * 1.08) - 0.30, (y + 0.18) * 1.5) - 0.11
            const neck = hyp(x, (y + 0.06) * 0.55, z) - 0.23
            // Layered swept armored shoulder pauldrons
            const pauldron = sdCapsule(ax, y, z, 0.34, -0.28, -0.02, 0.64, -0.50, -0.04, 0.21, 0.16)
            // Sleek sculpted knight helm (domed cranium + tapered pointed cheek/jaw guard)
            const dome = hyp(x / 0.9, (y - 0.32) / 1.04, (z + 0.02) / 1.0) - 0.38
            const jaw = hyp(x / 0.68, (y - 0.08) / 0.72, (z - 0.06) / 0.94) - 0.34
            // Swept aerodynamic helm crest fin
            const crest = sdCapsule(x, y, z, 0, 0.64, 0.16, 0, 0.52, -0.36, 0.048, 0.075)
            // Graceful curved twin guardian horns
            const horn1 = sdCapsule(ax, y, z, 0.26, 0.48, 0.0, 0.56, 0.68, -0.10, 0.085, 0.044)
            const horn2 = sdCapsule(ax, y, z, 0.56, 0.68, -0.10, 0.48, 0.94, -0.18, 0.045, 0.014)
            // Visor brow ridge
            const brow = sdCapsule(ax, y, z, 0.0, 0.28, 0.36, 0.28, 0.33, 0.20, 0.055, 0.042)
            const torso = smin(smin(plastron, pauldron, 0.08), smin(gorget, neck, 0.06), 0.07)
            const helm = smin(smin(dome, jaw, 0.09), crest, 0.045)
            const fullHelm = smin(smin(helm, brow, 0.03), smin(horn1, horn2, 0.05), 0.05)
            const slit = sdRBox(x, y - 0.21, z - 0.34, 0.24, 0.028, 0.14, 0.014)
            return Math.max(smin(torso, fullHelm, 0.06), -slit)
          },
          shade: (out, _px, _py, _pz, nx, ny, nz) => {
            const vx = nx * B.rx + ny * B.ry + nz * B.rz
            const vy = nx * B.ux + ny * B.uy + nz * B.uz
            const i = clamp(((vx * 0.5 + 0.5) * mc.N) | 0, 0, mc.N - 1)
            const j = clamp(((0.5 - vy * 0.5) * mc.N) | 0, 0, mc.N - 1)
            const o = (j * mc.N + i) * 4
            out[0] = mc.data[o]; out[1] = mc.data[o + 1]; out[2] = mc.data[o + 2]
          },
          bg: (out, u, v) => {
            const d = hyp((u - 0.46) * 1.25, v - 0.46)
            const glow = Math.max(0, 1 - d * 1.45)
            out[0] = 10 + glow * 22; out[1] = 12 + glow * 25; out[2] = 18 + glow * 34
          },
        })
        buf.draw(ctx)
        // the lookup texture itself in a crisp shadcn telemetry card
        graphFrame(ctx, 366, 178, 102, 110, "MATCAP ORB")
        ctx.save()
        ctx.beginPath(); ctx.arc(417, 234, 32, 0, TAU); ctx.clip()
        ctx.imageSmoothingEnabled = true
        ctx.drawImage(mc.canvas, 385, 202, 64, 64)
        ctx.restore()
        ctx.strokeStyle = alpha(C.cream, 0.24); ctx.lineWidth = 1.2
        ctx.beginPath(); ctx.arc(417, 234, 32, 0, TAU); ctx.stroke()
        caption(ctx, "1 texture · 0 lights", 417, 277, C.dim, 9, "center")
        pill(ctx, "1 texture fetch · no lights", 12, 12, "good")
      },
    }
  },
}

// ------------------------------------------------------------------ 31 radial foliage normals
const foliage: DemoSpec = {
  id: "radial-foliage-normals",
  controls: [sl("k", "Normal transfer", 0, 100, 1, 85, "%")],
  create() {
    const leaves = Array.from({ length: 320 }, (_, i) => {
      const a = hash2(i, 1) * TAU, r = Math.sqrt(hash2(i, 2))
      let nx = hash2(i, 3) * 2 - 1, ny = hash2(i, 4) * 2 - 1, nz = hash2(i, 5) * 1.4 - 0.2
      const l = hyp(nx, ny, nz); nx /= l; ny /= l; nz /= l
      return { a, r, nx, ny, nz, rot: hash2(i, 6) * TAU, s: 0.72 + hash2(i, 7) * 0.56, tree: i < 210 ? 0 : 1 }
    })
    const ramp: RGB[] = [hex("#163f48"), hex("#276846"), hex("#65a83e"), hex("#e2ec72")]
    const col = (v: number) => {
      v = clamp(v) * 3
      const i = Math.min(2, Math.floor(v))
      const f = v - i
      return rgb([lerp(ramp[i][0], ramp[i + 1][0], f), lerp(ramp[i][1], ramp[i + 1][1], f), lerp(ramp[i][2], ramp[i + 1][2], f)])
    }
    return {
      frame({ ctx, t, p }) {
        const k = (p.k as number) / 100
        stage(ctx, "#6c9ed8", "#f3dbb2")
        // Distant sunlit ridge & rolling meadow
        ctx.fillStyle = "#8ba89c"
        ctx.beginPath(); ctx.moveTo(0, 232)
        for (let x = 0; x <= W; x += 24) ctx.lineTo(x, 212 + Math.sin(x * 0.015 + 1.2) * 14)
        ctx.lineTo(W, 250); ctx.lineTo(0, 250); ctx.closePath(); ctx.fill()
        const grd = ctx.createLinearGradient(0, 232, 0, H)
        grd.addColorStop(0, "#6fa34f"); grd.addColorStop(1, "#4c7a38")
        ctx.fillStyle = grd
        ctx.fillRect(0, 234, W, H - 234)
        const L = [-0.55, -0.6, 0.58]
        const trees = [[172, 118, 94, 76], [372, 150, 64, 52]]
        trees.forEach(([cx, cy, rx], ti) => {
          const bw = ti === 0 ? 15 : 10
          const gy = 240
          blob(ctx, cx + 6, gy + 2, rx * 0.92, 10, 0.34)
          // Tapered organic trunk with root flare and branches
          ctx.fillStyle = "#3f281b"
          ctx.beginPath()
          ctx.moveTo(cx - bw * 1.4, gy)
          ctx.quadraticCurveTo(cx - bw * 0.7, gy - 26, cx - bw * 0.55, cy + 16)
          ctx.lineTo(cx + bw * 0.55, cy + 16)
          ctx.quadraticCurveTo(cx + bw * 0.7, gy - 26, cx + bw * 1.45, gy)
          ctx.closePath(); ctx.fill()
          // Warm sunlit left bark highlight
          ctx.fillStyle = "#6e4730"
          ctx.beginPath()
          ctx.moveTo(cx - bw * 1.2, gy)
          ctx.quadraticCurveTo(cx - bw * 0.62, gy - 26, cx - bw * 0.45, cy + 18)
          ctx.lineTo(cx - bw * 0.05, cy + 18)
          ctx.quadraticCurveTo(cx - bw * 0.12, gy - 26, cx - bw * 0.35, gy)
          ctx.closePath(); ctx.fill()
          // Two spreading boughs into canopy
          line(ctx, cx - 2, cy + 44, cx - rx * 0.42, cy + 14, "#3f281b", ti === 0 ? 7 : 5)
          line(ctx, cx + 2, cy + 50, cx + rx * 0.38, cy + 18, "#3f281b", ti === 0 ? 6 : 4.5)
        })
        const sway = Math.sin(t * 1.1) * 3
        leaves.forEach((lf) => {
          const [cx, cy, rx, ry] = trees[lf.tree]
          const x = cx + Math.cos(lf.a) * lf.r * rx + sway * (1 - lf.r * 0.3)
          const y = cy + Math.sin(lf.a) * lf.r * ry
          const dx = (x - cx) / rx, dy = (y - cy) / ry
          const rz = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy))
          let nx = lerp(lf.nx, dx, k), ny = lerp(lf.ny, dy, k), nz = lerp(lf.nz, rz, k)
          const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l
          const ndl = nx * L[0] + ny * L[1] + nz * L[2]
          const v = clamp((ndl + 0.35) / 1.35)
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(lf.rot + sway * 0.02)
          ctx.fillStyle = col(v)
          const lw = 13.5 * lf.s, lh = 8.2 * lf.s
          ctx.beginPath()
          ctx.moveTo(-lw, 0)
          ctx.quadraticCurveTo(-lw * 0.2, -lh, lw, 0)
          ctx.quadraticCurveTo(-lw * 0.2, lh, -lw, 0)
          ctx.fill()
          ctx.restore()
        })
        state(ctx, k < 0.3 ? "Card normals: noisy confetti" : "Radial normals: one soft volume", k >= 0.3)
      },
    }
  },
}

// ------------------------------------------------------------------ 32 bayer dithering
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const bayer: DemoSpec = {
  id: "bayer-dither",
  controls: [seg("mode", "Fade", [["alpha", "Alpha blend"], ["dither", "Bayer dither"]], "dither"), sl("fade", "Opacity", 0, 100, 1, 50, "%")],
  create() {
    const BW = 160, BH = 100
    const buf = new Buf(BW, BH)
    return {
      frame({ ctx, t, p }) {
        const dither = p.mode === "dither"
        const op = (p.fade as number) / 100
        const d = buf.d
        const bob = Math.sin(t * 2.2) * 1.8
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            let r: number, g: number, b: number
            if (y < 66) {
              const v = y / 66
              r = lerp(66, 214, v); g = lerp(110, 184, v); b = lerp(188, 174, v)
            } else {
              const v = (y - 66) / 34
              r = lerp(84, 58, v); g = lerp(128, 92, v); b = lerp(66, 48, v)
            }
            // far timber cottage (depth 10)
            const inHouse = x > 68 && x < 130 && y > 35 && y < 74
            const inRoof = y <= 36 && y > 16 && Math.abs(x - 99) < (y - 16) * 1.8
            const isWin = (x > 79 && x < 91 && y > 46 && y < 58) || (x > 107 && x < 119 && y > 46 && y < 58)
            const isDoor = x > 94 && x < 104 && y > 58 && y < 74
            const houseCol: RGB | null = inHouse
              ? (isWin ? [255, 212, 118] : isDoor ? [108, 66, 44] : x % 15 === 0 ? [126, 90, 62] : [238, 218, 188])
              : inRoof ? [184, 68, 46] : null
            // near armored hero silhouette (depth 2)
            const hx = 68, hy = 40 + bob
            const inHelm = (x - hx) ** 2 + (y - hy) ** 2 < 144
            const inCrest = x > hx - 3 && x < hx + 3 && y > hy - 18 && y <= hy - 10
            const inVisor = Math.abs(x - hx) < 8 && Math.abs(y - (hy - 1)) < 2.2
            const inCape = y > hy + 11 && y < hy + 48 && Math.abs(x - hx) < 12 + (y - hy - 11) * 0.28
            const inTorso = x > hx - 13 && x < hx + 13 && y > hy + 10 && y < hy + 38
            const charCol: RGB | null = inVisor
              ? [56, 210, 255]
              : inCrest ? [249, 115, 22]
              : inHelm ? [216, 224, 238]
              : inTorso ? [234, 96, 42]
              : inCape ? [44, 54, 78] : null
            if (dither) {
              if (houseCol) { r = houseCol[0]; g = houseCol[1]; b = houseCol[2] }
              const th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16
              if (charCol && op > th) { r = charCol[0]; g = charCol[1]; b = charCol[2] }
            } else {
              // wrong sort: transparent character drawn first, house drawn after it
              if (charCol) { r = lerp(r, charCol[0], op); g = lerp(g, charCol[1], op); b = lerp(b, charCol[2], op) }
              if (houseCol) { r = houseCol[0]; g = houseCol[1]; b = houseCol[2] }
            }
            const o = (y * BW + x) * 4
            d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255
          }
        buf.draw(ctx, 0, 0, W, H, false)
        // bayer matrix inset
        graphFrame(ctx, 352, 14, 116, 114, "4×4 Bayer threshold")
        for (let i = 0; i < 16; i++) {
          const cx = 364 + (i % 4) * 23, cy = 34 + Math.floor(i / 4) * 22
          const on = op > (BAYER[i] + 0.5) / 16
          ctx.fillStyle = on ? C.coral : alpha(C.cream, 0.08)
          rr(ctx, cx, cy, 20, 19, 3); ctx.fill()
          mono(ctx, String(BAYER[i]), cx + 10, cy + 10, on ? C.ink : C.dim, 9, "center")
        }
        if (!dither) pill(ctx, "far house drawn over near hero", 12, 270, "bad")
        state(ctx, dither ? "Dither: opaque, depth-correct, no sorting" : "Alpha: needs sorting, gets it wrong", dither)
      },
    }
  },
}

// ------------------------------------------------------------------ 33 notan + chroma floor
function oklabChroma(c: RGB) {
  const l = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) })
  const L = 0.4122214708 * l[0] + 0.5363325363 * l[1] + 0.0514459929 * l[2]
  const M = 0.2119034982 * l[0] + 0.6806995451 * l[1] + 0.1073969566 * l[2]
  const S = 0.0883024619 * l[0] + 0.2817188376 * l[1] + 0.6299787005 * l[2]
  const l_ = Math.cbrt(L), m_ = Math.cbrt(M), s_ = Math.cbrt(S)
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_
  const b = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_
  return hyp(a, b)
}
const notan: DemoSpec = {
  id: "notan-chroma-floor",
  controls: [seg("view", "View", [["color", "Colour"], ["squint", "Squint"], ["notan", "3-value"]], "color"), sl("g", "Value grouping", 0, 100, 1, 100, "%")],
  create() {
    const L = layer(W, H, 1)
    const small = layer(30, 19, 1)
    const pal: [string, string, string][] = [
      ["sky", "#f6dcae", "#9d968b"], ["hills", "#8fa6cc", "#8c8b82"], ["wall", "#fbecd2", "#a39a8c"], ["roof", "#c8482f", "#7f6c62"],
      ["tree", "#234d38", "#7d8372"], ["ground", "#86ad4c", "#8b8b76"], ["path", "#f0d090", "#9b9385"], ["door", "#2a1c30", "#6f675f"],
    ]
    const TONES = ["#261d38", "#877b9a", "#f1e6d4"]
    type Cx = CanvasRenderingContext2D
    return {
      frame({ ctx, t, p }) {
        const g = (p.g as number) / 100
        const view = p.view
        const base = (i: number) => mixHex(pal[i][2], pal[i][1], g)
        // every fill goes through q(): in the 3-value view a colour snaps to its notan tone, so shapes stay vector-crisp
        const q = (c: string) => {
          if (view !== "notan") return c
          const [r, gg, b] = hex(c)
          const l = (0.2126 * r + 0.7152 * gg + 0.0722 * b) / 255
          return TONES[l < 0.36 ? 0 : l < 0.68 ? 1 : 2]
        }
        const m = (a: number, b: number, k: number) => q(mixHex(base(a), base(b), k))
        const SKY = 0, HILL = 1, WALL = 2, ROOF = 3, TREE = 4, GRD = 5, PATH = 6, DARK = 7
        const paint = (s: Cx) => {
          const fill = (col: string, pts: number[]) => {
            s.fillStyle = col
            s.beginPath()
            for (let i = 0; i < pts.length; i += 2) i ? s.lineTo(pts[i], pts[i + 1]) : s.moveTo(pts[i], pts[i + 1])
            s.closePath(); s.fill()
          }
          const blobby = (col: string, x: number, y: number, rx: number, ry: number, rot = 0) => { s.fillStyle = col; s.beginPath(); s.ellipse(x, y, rx, ry, rot, 0, TAU); s.fill() }
          s.fillStyle = q(base(SKY)); s.fillRect(0, 0, W, H)
          // high clouds, a shade lighter than the sky
          for (let i = 0; i < 3; i++) {
            const cx = ((i * 190 + t * 5) % 620) - 70, cy = 44 + i * 16
            blobby(m(SKY, WALL, 0.7), cx, cy, 46, 8); blobby(m(SKY, WALL, 0.7), cx + 18, cy - 7, 24, 9)
          }
          // far blue range, then a nearer olive ridge
          s.fillStyle = q(base(HILL))
          s.beginPath(); s.moveTo(0, H)
          for (let x = 0; x <= W; x += 8) s.lineTo(x, 132 - Math.sin(x * 0.013 + 1) * 20 - Math.sin(x * 0.041) * 7 - Math.max(0, 1 - Math.abs(x - 330) / 110) * 26)
          s.lineTo(W, H); s.fill()
          s.fillStyle = m(HILL, GRD, 0.45)
          s.beginPath(); s.moveTo(0, H)
          for (let x = 0; x <= W; x += 8) s.lineTo(x, 158 - Math.sin(x * 0.009 + 2.4) * 14 - Math.sin(x * 0.05) * 3)
          s.lineTo(W, H); s.fill()
          // sunlit hillside the farmhouse sits on
          s.fillStyle = q(base(GRD))
          s.beginPath(); s.moveTo(0, H); s.lineTo(0, 188)
          s.bezierCurveTo(90, 150, 210, 150, 300, 176); s.bezierCurveTo(360, 192, 430, 176, W, 168)
          s.lineTo(W, H); s.fill()
          // terraced vineyard rows on the right slope, shadowed troughs
          s.strokeStyle = m(GRD, DARK, 0.3); s.lineWidth = 3.4; s.lineCap = "round"
          for (let k = 0; k < 6; k++) {
            s.beginPath(); s.moveTo(318 + k * 6, 190 + k * 13)
            s.quadraticCurveTo(400, 180 + k * 15, W + 6, 178 + k * 17); s.stroke()
          }
          // lit meadow bands
          blobby(m(GRD, PATH, 0.4), 120, 236, 120, 12, -0.08); blobby(m(GRD, PATH, 0.4), 250, 270, 90, 9, 0.05)
          // winding path up to the door
          s.fillStyle = q(base(PATH))
          s.beginPath(); s.moveTo(96, H)
          s.bezierCurveTo(150, 262, 60, 236, 150, 214); s.bezierCurveTo(186, 205, 196, 200, 199, 196)
          s.lineTo(215, 196)
          s.bezierCurveTo(214, 206, 196, 216, 172, 226); s.bezierCurveTo(120, 248, 210, 268, 190, H)
          s.fill()
          // cast shadows fall to the right (sun upper-left)
          const shadow = m(GRD, DARK, 0.42)
          fill(shadow, [236, 196, 318, 196, 350, 210, 262, 212])
          for (const [cx, cy, h] of [[62, 204, 96], [86, 210, 70], [300, 200, 84], [116, 200, 52]]) blobby(shadow, cx + h * 0.36, cy + 3, h * 0.42, 5, 0.06)
          // cypress spires: the darkest accents
          const cyp = (cx: number, cy: number, h: number) => {
            const sw = Math.sin(t * 1.1 + cx) * h * 0.012
            s.fillStyle = q(base(DARK)); s.fillRect(cx - 1.6, cy - 6, 3.2, 8)
            s.fillStyle = q(base(TREE))
            s.beginPath(); s.moveTo(cx + sw * 3, cy - h)
            s.bezierCurveTo(cx + h * 0.2 + sw, cy - h * 0.6, cx + h * 0.16, cy - h * 0.1, cx, cy - 2)
            s.bezierCurveTo(cx - h * 0.16, cy - h * 0.1, cx - h * 0.2 + sw, cy - h * 0.6, cx + sw * 3, cy - h)
            s.fill()
            s.fillStyle = m(TREE, GRD, 0.45)
            s.beginPath(); s.moveTo(cx + sw * 3, cy - h)
            s.bezierCurveTo(cx - h * 0.2 + sw, cy - h * 0.6, cx - h * 0.16, cy - h * 0.1, cx - h * 0.05, cy - 4)
            s.bezierCurveTo(cx - h * 0.1, cy - h * 0.3, cx - h * 0.08 + sw, cy - h * 0.6, cx + sw * 3, cy - h)
            s.fill()
          }
          cyp(300, 200, 84); cyp(318, 204, 60)
          // farmhouse: lit front, cool shaded gable end, terracotta roof planes
          fill(m(WALL, HILL, 0.5), [236, 142, 268, 150, 268, 196, 236, 196])
          fill(q(base(WALL)), [150, 142, 236, 142, 236, 196, 150, 196])
          fill(m(ROOF, DARK, 0.38), [236, 142, 252, 112, 276, 148, 268, 150])
          fill(q(base(ROOF)), [142, 144, 166, 110, 252, 112, 242, 144])
          s.strokeStyle = m(ROOF, DARK, 0.3); s.lineWidth = 1.2
          for (let k = 1; k < 5; k++) { s.beginPath(); s.moveTo(lerp(166, 142, k / 5), lerp(110, 144, k / 5)); s.lineTo(lerp(252, 242, k / 5), lerp(112, 144, k / 5)); s.stroke() }
          fill(m(WALL, DARK, 0.4), [150, 144, 236, 144, 236, 150, 150, 150])
          // chimney + drifting smoke
          fill(q(base(WALL)), [214, 92, 226, 92, 226, 116, 214, 116]); fill(m(WALL, HILL, 0.5), [226, 92, 231, 95, 231, 116, 226, 116])
          fill(m(ROOF, DARK, 0.2), [212, 88, 233, 88, 233, 93, 212, 93])
          for (let k = 0; k < 4; k++) {
            const u = ((t * 0.22 + k * 0.25) % 1)
            s.globalAlpha = (1 - u) * 0.7
            blobby(m(SKY, WALL, 0.85), 222 + u * 34 + Math.sin(t + k) * 3, 84 - u * 40, 5 + u * 9, 4 + u * 6)
          }
          s.globalAlpha = 1
          // lean-to wing
          fill(q(base(WALL)), [112, 164, 150, 164, 150, 196, 112, 196])
          fill(q(base(ROOF)), [106, 166, 118, 150, 150, 150, 150, 166])
          // door, shuttered windows, pergola shade
          s.fillStyle = q(base(DARK))
          s.beginPath(); s.moveTo(198, 196); s.lineTo(198, 174); s.arc(207, 174, 9, Math.PI, 0); s.lineTo(216, 196); s.fill()
          for (const [wx, wy] of [[164, 158], [184, 158], [244, 164]]) {
            s.fillStyle = q(base(DARK)); s.fillRect(wx, wy, 10, 13)
            s.fillStyle = m(TREE, HILL, 0.35); s.fillRect(wx - 4, wy, 4, 13); s.fillRect(wx + 10, wy, 4, 13)
          }
          s.fillStyle = q(base(DARK)); s.fillRect(124, 174, 12, 12)
          // terracotta pots and a low stone wall
          for (const px of [156, 190, 226]) { blobby(m(TREE, GRD, 0.3), px, 189, 5, 5); fill(m(ROOF, PATH, 0.3), [px - 4, 192, px + 4, 192, px + 3, 198, px - 3, 198]) }
          fill(m(WALL, DARK, 0.28), [40, 214, 132, 208, 132, 215, 40, 222]); fill(m(WALL, PATH, 0.4), [40, 212, 132, 206, 132, 209, 40, 215])
          cyp(62, 204, 96); cyp(86, 210, 70); cyp(116, 200, 52)
          // foreground repoussoir: dark foliage and poppies
          const fgc = m(TREE, DARK, 0.45)
          for (const [bx, by, br] of [[10, 292, 44], [58, 300, 34], [-6, 256, 30], [468, 298, 30]]) blobby(fgc, bx, by, br, br * 0.8)
          for (let i = 0; i < 9; i++) blobby(q(base(ROOF)), 14 + i * 9 + Math.sin(i * 3) * 4, 262 + Math.cos(i * 2.2) * 10 + Math.sin(t * 2 + i) * 1.2, 2.6, 2.6)
          // two birds keep the sky alive
          s.strokeStyle = q(base(DARK)); s.lineWidth = 1.6
          for (let k = 0; k < 2; k++) {
            const bx = ((t * 26 + k * 140) % 560) - 40, by = 86 + k * 14 + Math.sin(t * 1.6 + k) * 5, f = Math.sin(t * 9 + k) * 4
            s.beginPath(); s.moveTo(bx - 7, by - f); s.quadraticCurveTo(bx - 3, by - 3, bx, by); s.quadraticCurveTo(bx + 3, by - 3, bx + 7, by - f); s.stroke()
          }
        }
        if (view === "squint") {
          paint(L.c)
          small.c.drawImage(L.canvas, 0, 0, 30, 19)
          ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"
          ctx.drawImage(small.canvas, 0, 0, W, H); ctx.restore()
        } else paint(ctx)
        // chroma strip
        graphFrame(ctx, 300, 196, 168, 92, "OKLCH chroma per swatch")
        const floorY = 280 - 0.08 * 300
        pal.forEach((_, i) => {
          const cc = hex(base(i))
          const ch = oklabChroma(cc)
          const x = 312 + i * 19.5
          rr(ctx, x, 280 - Math.min(ch * 300, 56), 13, Math.min(ch * 300, 56), 3)
          ctx.fillStyle = ch >= 0.08 ? rgb(cc) : alpha(C.bad, 0.85)
          ctx.fill()
        })
        ctx.setLineDash([3, 3])
        line(ctx, 306, floorY, 462, floorY, C.cream, 1)
        ctx.setLineDash([])
        caption(ctx, "floor 0.08", 462, floorY - 7, C.cream, 9, "right")
        state(ctx, g > 0.6 ? "Grouped: big light & dark shapes" : "Muddy: everything mid-grey", g > 0.6)
      },
    }
  },
}

// ------------------------------------------------------------------ 34 filmic roll-off
const filmic: DemoSpec = {
  id: "filmic-rolloff",
  controls: [seg("mode", "Tone map", [["clip", "Clip"], ["reinhard", "Reinhard"], ["filmic", "Filmic + split"]], "filmic"), sl("ev", "Exposure", -2, 3, 0.1, 1, " EV")],
  create() {
    const BW = 200, BH = 125
    const buf = new Buf(BW, BH)
    const aces = (x: number) => clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14))
    const HOR = 70, SX = 132, SY = 56
    // sun direction as the chrome sphere sees it: right, a little up, behind the scene
    const sl3 = hyp(0.74, 0.3, 0.6)
    const SUN = [0.74 / sl3, 0.3 / sl3, -0.6 / sl3]
    const E = new Float32Array(3)
    // scene-referred sky radiance for a direction (also what the sphere reflects)
    const sky = (dx: number, dy: number, dz: number) => {
      const el = clamp(dy * 1.4 + 0.02)
      const v = 1 - el
      const sd = Math.max(0, dx * SUN[0] + dy * SUN[1] + dz * SUN[2])
      const glow = Math.pow(sd, 9) * 0.9 + Math.pow(sd, 90) * 6 + Math.pow(sd, 900) * 60
      E[0] = lerp(0.05, 0.8, v * v) + glow; E[1] = lerp(0.08, 0.34, v * v) + glow * 0.74; E[2] = lerp(0.3, 0.24, v) + glow * 0.42
    }
    return {
      frame({ ctx, t, p }) {
        const mode = p.mode
        const ex = Math.pow(2, (p.ev as number) + Math.sin(t * 0.5) * 0.35)
        const d = buf.d
        const cy = 92 + Math.sin(t * 1.3) * 2.5, cx = 106
        const pulse = 0.85 + 0.15 * Math.sin(t * 3.1)
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            let r: number, g: number, b: number
            const dx = x - SX, dy = y - SY
            const dd = dx * dx + dy * dy
            const sunGlow = Math.exp(-dd / 620) * 0.75 + Math.exp(-dd / 110) * 1.6 + Math.exp(-dd / 26) * 30
            if (y < HOR) {
              const v = y / HOR
              r = lerp(0.05, 0.8, v * v); g = lerp(0.08, 0.34, v * v); b = lerp(0.3, 0.24, v)
              // lit cloud streaks: dark tops, molten undersides near the sun
              const cl = smoothstep(0.52, 0.74, valueNoise2(x * 0.045 + t * 0.03, y * 0.21 + 3))
              const near = Math.exp(-dd / 5200)
              r = lerp(r, 0.09 + near * 1.5, cl * 0.8); g = lerp(g, 0.06 + near * 0.55, cl * 0.8); b = lerp(b, 0.11 + near * 0.16, cl * 0.8)
              r += sunGlow; g += sunGlow * 0.76; b += sunGlow * 0.46
              // island silhouettes with a thin rim of light
              const hgt = Math.max(0, (noise1(x * 0.05, 4) * 0.5 + 0.5) * 15 * (smoothstep(96, 40, x) + smoothstep(158, 200, x)))
              if (y > HOR - hgt) {
                const rim = smoothstep(2.4, 0, y - (HOR - hgt)) * near * 2.4
                r = 0.022 + rim; g = 0.02 + rim * 0.6; b = 0.045 + rim * 0.3
              }
            } else {
              // sea: dim mirrored sky plus a glitter path that widens toward the viewer
              const dep = y - HOR
              const v = clamp(1 - dep / 60)
              r = 0.015 + 0.26 * v * v; g = 0.028 + 0.12 * v * v; b = 0.06 + 0.1 * v
              const wv = 0.5 + 0.5 * Math.sin(y * 1.7 + valueNoise2(x * 0.2, y * 0.5 + t * 2.2) * 6 - t * 3)
              const path = Math.exp(-((dx / (5 + dep * 0.42)) ** 2))
              const glit = path * (0.2 + wv * wv * 2.4) * (0.9 + 6 * v)
              r += glit; g += glit * 0.72; b += glit * 0.38
              r += wv * 0.02; g += wv * 0.03; b += wv * 0.05
            }
            // emissive crystal core hovering over the water: HDR orange that must not clip to yellow
            const ux = Math.abs(x - cx) / 8.5, uy = Math.abs(y - cy) / 17
            const dia = ux + uy
            const halo = Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 230) * 0.7 * pulse
            r += halo; g += halo * 0.32; b += halo * 0.08
            if (y > HOR + 30) { const rf = Math.exp(-(((x - cx) / 7) ** 2)) * Math.exp(-((y - 112) ** 2) / 90) * 1.3 * pulse; r += rf; g += rf * 0.3; b += rf * 0.06 }
            if (dia < 1) {
              const core = Math.pow(1 - dia, 1.4)
              const facet = x < cx ? 1.25 : 0.7
              const e = (0.9 + core * 11) * pulse * facet
              r = e; g = e * 0.3; b = e * 0.07
            }
            // rock ledge
            const ledge = 104 + (x - 20) * 0.07 + noise1(x * 0.09, 8) * 2.5
            if (x < 96 && y > ledge) {
              const rim = smoothstep(2.6, 0, y - ledge)
              const n = valueNoise2(x * 0.3, y * 0.3)
              r = 0.016 + n * 0.014 + rim * 0.5; g = 0.015 + n * 0.012 + rim * 0.22; b = 0.026 + n * 0.014 + rim * 0.1
            }
            // chrome sphere on the ledge: mirrors the whole HDR sky, so its sun glint is as hot as the sun
            const bx = x - 52, by = y - 89, R = 17
            const b2 = bx * bx + by * by
            if (b2 < R * R) {
              const nx = bx / R, ny = -by / R, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
              const rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1
              if (ry > -0.04) sky(rx, ry, rz)
              else { const k = clamp(-ry * 2.4); E[0] = lerp(0.16, 0.016, k); E[1] = lerp(0.085, 0.018, k); E[2] = lerp(0.08, 0.032, k) }
              const fres = 0.62 + 0.38 * Math.pow(1 - nz, 4)
              const aa = clamp((R - Math.sqrt(b2)) * 1.2)
              r = lerp(r, E[0] * fres * 0.95, aa); g = lerp(g, E[1] * fres * 0.97, aa); b = lerp(b, E[2] * fres * 1.02, aa)
            } else if (y > 100 && x < 96) {
              // contact shadow under the sphere
              const sh = Math.exp(-(((x - 54) / 15) ** 2 + ((y - 107) / 2.6) ** 2))
              r *= 1 - sh * 0.8; g *= 1 - sh * 0.8; b *= 1 - sh * 0.8
            }
            r *= ex; g *= ex; b *= ex
            if (mode === "clip") { r = Math.min(1, r); g = Math.min(1, g); b = Math.min(1, b) }
            else if (mode === "reinhard") { r = r / (1 + r); g = g / (1 + g); b = b / (1 + b) }
            else {
              r = aces(r * 0.8); g = aces(g * 0.8); b = aces(b * 0.8)
              const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
              const hd = smoothstep(0.7, 1, l) * 0.5
              r = lerp(r, l, hd); g = lerp(g, l, hd); b = lerp(b, l, hd)
              r += (1 - l) * -0.012 + l * 0.03; g += (1 - l) * 0.012 + l * 0.01; b += (1 - l) * 0.03 - l * 0.02
            }
            const o = (y * BW + x) * 4
            d[o] = toS(r); d[o + 1] = toS(g); d[o + 2] = toS(b); d[o + 3] = 255
          }
        buf.draw(ctx)
        graphFrame(ctx, 346, 192, 122, 96, "scene light → screen")
        const curves: [string, (v: number) => number][] = [["clip", (v) => Math.min(1, v)], ["reinhard", (v) => v / (1 + v)], ["filmic", (v) => aces(v * 0.8)]]
        curves.forEach(([n, f]) => {
          ctx.strokeStyle = n === mode ? C.gold : alpha(C.cream, 0.22)
          ctx.lineWidth = n === mode ? 2.2 : 1.2
          ctx.beginPath()
          for (let i = 0; i <= 50; i++) {
            const v = (i / 50) * 6
            const xx = 356 + (i / 50) * 102, yy = 278 - Math.pow(f(v), 1 / 2.2) * 64
            i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy)
          }
          ctx.stroke()
        })
        state(ctx, mode === "clip" ? "Clip: sun, core & glint blow out flat" : mode === "reinhard" ? "Reinhard: safe but greyed" : "Filmic shoulder + split tone", mode === "filmic")
      },
    }
  },
}

// ------------------------------------------------------------------ 35 inverted hull + dab pass
function buildInkParts(bob: number) {
  const ellipse = (x: number, y: number, rx: number, ry: number, rot = 0) => (cc: CanvasRenderingContext2D) => { cc.beginPath(); cc.ellipse(x, y, rx, ry, rot, 0, TAU) }
  const poly = (pts: [number, number][]) => (cc: CanvasRenderingContext2D) => {
    cc.beginPath()
    pts.forEach(([x, y], i) => (i ? cc.lineTo(x, y) : cc.moveTo(x, y)))
    cc.closePath()
  }
  return [
    // Mossy rune stone boulder on left
    { draw: poly([[56, 236], [76, 174], [134, 166], [176, 198], [182, 238]]), base: "#9ea7b8", shade: "#687388", sx: 14, sy: 10 },
    // Flowing ranger cape behind hero
    { draw: poly([[222, 160 + bob], [190, 238], [292, 238], [282, 160 + bob]]), base: "#2f4166", shade: "#1b2640", sx: 10, sy: 6 },
    // Armored tunic torso
    { draw: poly([[220, 152 + bob], [292, 152 + bob], [282, 234 + bob * 0.4], [228, 234 + bob * 0.4]]), base: "#f97316", shade: "#c2410c", sx: 14, sy: 8 },
    // Left & right pauldrons
    { draw: ellipse(216, 162 + bob, 20, 14, -0.35), base: "#e2e8f0", shade: "#94a3b8", sx: 8, sy: 6 },
    { draw: ellipse(296, 162 + bob, 20, 14, 0.35), base: "#e2e8f0", shade: "#94a3b8", sx: 8, sy: 6 },
    // Pointed fox-knight ears
    { draw: poly([[224, 102 + bob], [214, 62 + bob], [244, 88 + bob]]), base: "#ea580c", shade: "#9a3412", sx: 6, sy: 4 },
    { draw: poly([[286, 102 + bob], [298, 62 + bob], [268, 88 + bob]]), base: "#ea580c", shade: "#9a3412", sx: 6, sy: 4 },
    // Stylized sculpted head
    { draw: ellipse(256, 114 + bob, 36, 33), base: "#fde6cc", shade: "#e0ad89", sx: 11, sy: 6 },
    // Flowing golden-amber hair sweep
    { draw: poly([[220, 106 + bob], [238, 76 + bob], [278, 80 + bob], [292, 106 + bob], [268, 96 + bob], [244, 96 + bob]]), base: "#fbbf24", shade: "#d97706", sx: 8, sy: 4 },
    // Scarf tail
    { draw: poly([[276, 142 + bob], [336, 148 + bob], [348, 170 + bob], [294, 162 + bob]]), base: "#ef4444", shade: "#b91c1c", sx: 8, sy: 5 },
  ]
}
const ink: DemoSpec = {
  id: "inverted-hull-outline",
  controls: [seg("mode", "Style", [["none", "Flat"], ["ink", "Ink hull"], ["dab", "Ink + dab pass"]], "dab"), sl("w", "Outline", 0, 6, 0.5, 3, " px")],
  create() {
    const L = layer(240, 150, 1)
    let cache: ImageData | null = null
    let frameN = 0
    return {
      frame({ ctx, t, p }) {
        const mode = p.mode
        const w = mode === "none" ? 0 : (p.w as number)
        frameN++
        const bob = Math.sin(t * 2.2) * 2.2
        const parts = buildInkParts(bob)
        const drawFace = (c: CanvasRenderingContext2D) => {
          c.fillStyle = "#18181b"
          c.beginPath(); c.ellipse(243, 116 + bob, 3.6, 5.2, 0, 0, TAU); c.ellipse(269, 116 + bob, 3.6, 5.2, 0, 0, TAU); c.fill()
          c.fillStyle = "#ffffff"
          c.beginPath(); c.arc(241.5, 114 + bob, 1.4, 0, TAU); c.arc(267.5, 114 + bob, 1.4, 0, TAU); c.fill()
          // Glowing cyan rune etched on boulder
          c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.lineCap = "round"
          c.beginPath(); c.moveTo(114, 188); c.lineTo(114, 218); c.moveTo(104, 198); c.lineTo(124, 206); c.stroke()
        }
        const drawScene = (c: CanvasRenderingContext2D, sc: number, outline: number) => {
          c.save()
          c.scale(sc, sc)
          const g = c.createLinearGradient(0, 0, 0, 300)
          g.addColorStop(0, "#f2cf9e"); g.addColorStop(1, "#df9c84")
          c.fillStyle = g; c.fillRect(0, 0, 480, 300)
          // Painted meadow hill
          c.fillStyle = "#76a85c"; c.fillRect(0, 224, 480, 76)
          c.fillStyle = "#5f8c48"
          c.beginPath(); c.moveTo(0, 240); c.quadraticCurveTo(240, 214, 480, 242); c.lineTo(480, 300); c.lineTo(0, 300); c.fill()
          parts.forEach((pt) => {
            if (outline > 0) {
              pt.draw(c)
              c.lineWidth = outline * 2
              c.strokeStyle = "#18181b"
              c.lineJoin = "round"
              c.stroke()
            }
            c.save()
            pt.draw(c)
            c.clip()
            c.fillStyle = pt.shade
            c.fillRect(0, 0, 480, 300)
            c.translate(-pt.sx, -pt.sy)
            pt.draw(c)
            c.fillStyle = pt.base
            c.fill()
            c.restore()
          })
          drawFace(c)
          c.restore()
        }
        if (mode !== "dab") {
          drawScene(ctx, 1, w)
        } else {
          if (!cache || frameN % 2 === 0) {
            L.c.setTransform(1, 0, 0, 1, 0, 0)
            drawScene(L.c, 0.5, 0)
            cache = L.c.getImageData(0, 0, 240, 150)
          }
          const src = cache.data
          stage(ctx, "#f2cf9e", "#df9c84")
          const lumAt = (x: number, y: number) => {
            const o = (clamp(y, 0, 149) * 240 + clamp(x, 0, 239)) * 4
            return src[o] * 0.3 + src[o + 1] * 0.59 + src[o + 2] * 0.11
          }
          for (let gy = 0; gy < 150; gy += 3)
            for (let gx = 0; gx < 240; gx += 3) {
              const jx = gx + (hash2(gx, gy) - 0.5) * 2.5, jy = gy + (hash2(gy, gx) - 0.5) * 2.5
              const ix = clamp(jx | 0, 0, 239), iy = clamp(jy | 0, 0, 149)
              const grad = Math.abs(lumAt(ix + 2, iy) - lumAt(ix - 2, iy)) + Math.abs(lumAt(ix, iy + 2) - lumAt(ix, iy - 2))
              if (grad > 60) continue
              const o = (iy * 240 + ix) * 4
              ctx.fillStyle = `rgb(${src[o]},${src[o + 1]},${src[o + 2]})`
              const a = noise1(jx * 0.05 + jy * 0.03, 2) * 2
              ctx.save()
              ctx.translate(jx * 2, jy * 2)
              ctx.rotate(a)
              ctx.beginPath()
              ctx.ellipse(0, 0, 5.5, 3, 0, 0, TAU)
              ctx.fill()
              ctx.restore()
            }
          // edge-guarded: crisp ink silhouettes drawn back over the dabs
          if (w > 0) {
            ctx.strokeStyle = "#18181b"
            ctx.lineWidth = w
            ctx.lineJoin = "round"
            parts.forEach((pt) => { pt.draw(ctx); ctx.stroke() })
          }
          drawFace(ctx)
        }
        state(ctx, mode === "none" ? "Flat: shapes melt together" : mode === "ink" ? "Inverted hull: ink + inner lines" : "Gouache dabs, edges kept crisp", mode !== "none")
      },
    }
  },
}

// ------------------------------------------------------------------ 36 subsurface scattering
const sss: DemoSpec = {
  id: "subsurface-scattering",
  controls: [sl("s", "Scatter", 0, 100, 1, 80, "%")],
  create() {
    const BW = 240, BH = 150
    const buf = new Buf(BW, BH)
    return {
      frame({ ctx, t, p }) {
        const S = (p.s as number) / 100
        const lx = 120 + Math.sin(t * 0.55) * 90, ly = 72
        const d = buf.d
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            const dl = hyp(x - lx, y - ly)
            const back = Math.exp(-(dl * dl) / 1350) * 2.4 + 0.08
            // Clean neutral obsidian studio backdrop lit by warm rear key
            let r = 0.015 + back * 0.58, g = 0.017 + back * 0.36, b = 0.025 + back * 0.16
            let thick = -1, cov = 0, spec = 0
            let sc: RGB = [0, 0, 0], front: RGB = [0, 0, 0]
            // 1. Botanical leaf
            {
              const ca = Math.cos(0.32), sa = Math.sin(0.32)
              const u = ((x - 48) * ca + (y - 74) * sa) / 26, v = (-(x - 48) * sa + (y - 74) * ca) / 48
              const s2 = Math.sqrt(u * u + v * v)
              const c = clamp((1 - s2) * 24 + 0.5)
              if (c > 0) {
                const midrib = Math.abs(u) < 0.055 ? 0.95 : 0
                const veins = Math.abs(fract(v * 4.2 + Math.abs(u) * 2.2) - 0.5) < 0.055 ? 0.48 : 0
                thick = 0.16 + midrib + veins; sc = [0.5, 0.98, 0.18]; front = [0.05, 0.12, 0.04]; cov = c
              }
            }
            // 2. Translucent Ruby Slime / Arcane Gel Gem (faceted dome + glossy highlight)
            {
              const gx = (x - 120) / 34, gy = (y - 84) / 30
              const dist = hyp(gx, gy < 0 ? gy * 0.88 : gy * 1.15)
              const c = clamp((1 - dist) * 26 + 0.5)
              if (c > 0) {
                const q = Math.max(0, 1 - dist * dist)
                thick = 1.9 * Math.sqrt(q)
                sc = [1.0, 0.22, 0.1]
                front = [0.1, 0.025, 0.02]
                spec = Math.exp(-((gx + 0.36) ** 2 + (gy + 0.44) ** 2) * 24) * 0.65
                cov = c
              }
            }
            // 3. Beeswax candle with glowing core
            {
              const c = clamp(Math.min(18 - Math.abs(x - 192), y - 62, 134 - y) + 0.5)
              if (c > 0) {
                const u = clamp((x - 192) / 18, -0.999, 0.999)
                thick = 2.0 * Math.sqrt(1 - u * u) * (0.45 + (clamp(y, 62, 134) - 62) / 72 * 1.55)
                sc = [1.0, 0.72, 0.36]; front = [0.16, 0.11, 0.07]; cov = c
              }
            }
            if (cov > 0) {
              const flame = Math.exp(-((x - 192) ** 2 + (y - 54) ** 2) / 180) * 1.8
              const T = Math.exp(-thick * 2.35)
              const L = back + flame
              const or = front[0] + sc[0] * T * L * S * 1.45 + spec
              const og = front[1] + sc[1] * T * L * S * 1.45 + spec * 0.9
              const ob = front[2] + sc[2] * T * L * S * 1.45 + spec * 0.85
              r = lerp(r, or, cov); g = lerp(g, og, cov); b = lerp(b, ob, cov)
            }
            const fl = Math.exp(-((x - 192) ** 2 / 12 + (y - 52) ** 2 / 42)) * (1 + noise1(t * 9) * 0.15)
            r += fl * 1.5; g += fl * 1.05; b += fl * 0.42
            const o = (y * BW + x) * 4
            d[o] = toS(r); d[o + 1] = toS(g); d[o + 2] = toS(b); d[o + 3] = 255
          }
        buf.draw(ctx)
        caption(ctx, "leaf", 96, 268, C.cream, 11, "center")
        caption(ctx, "gel slime", 240, 268, C.cream, 11, "center")
        caption(ctx, "wax", 384, 282, C.cream, 11, "center")
        state(ctx, S < 0.1 ? "No SSS: dead cardboard silhouettes" : "Light bleeds through thin parts", S >= 0.1)
      },
    }
  },
}

// ------------------------------------------------------------------ 37 colour script + halation
type Pal = { top: string; bot: string; hill: string; wall: string; roof: string; win: string; winI: number; sun: string; sunI: number; sunY: number; lant: number; name: string }
const BEATS: Pal[] = [
  { name: "dawn", top: "#f29a86", bot: "#ffe2b6", hill: "#9b7690", wall: "#f3d7bb", roof: "#c0584a", win: "#5a3a48", winI: 0, sun: "#fff0c8", sunI: 0.8, sunY: 112, lant: 0 },
  { name: "market", top: "#5aa8f2", bot: "#e3f2ff", hill: "#5e9a58", wall: "#fff3dc", roof: "#d4442e", win: "#3a3050", winI: 0, sun: "#fffbe8", sunI: 1, sunY: 40, lant: 0 },
  { name: "storm", top: "#343e56", bot: "#7a8296", hill: "#3b4844", wall: "#a7a39a", roof: "#6a3a34", win: "#ffcf8a", winI: 0.35, sun: "#c8d0e0", sunI: 0, sunY: 50, lant: 0.12 },
  { name: "night", top: "#0c0d30", bot: "#2e2a5e", hill: "#1d2140", wall: "#34345a", roof: "#221a30", win: "#ffc46a", winI: 1, sun: "#f3f0ff", sunI: 0.75, sunY: 46, lant: 0.4 },
  { name: "festival", top: "#22103c", bot: "#7c2a5c", hill: "#36173e", wall: "#553a5c", roof: "#33182f", win: "#ffb070", winI: 1, sun: "#ffd1f0", sunI: 0, sunY: 50, lant: 1 },
  { name: "home", top: "#ffb98a", bot: "#fff0d4", hill: "#b3876a", wall: "#fbe2c4", roof: "#d0603a", win: "#ffd68a", winI: 0.5, sun: "#fff4d0", sunI: 0.9, sunY: 100, lant: 0.3 },
]
function lerpPal(a: Pal, b: Pal, k: number): Pal {
  const m = (x: string, y: string) => mixHex(x, y, k)
  return {
    name: k < 0.5 ? a.name : b.name, top: m(a.top, b.top), bot: m(a.bot, b.bot), hill: m(a.hill, b.hill), wall: m(a.wall, b.wall), roof: m(a.roof, b.roof),
    win: m(a.win, b.win), winI: lerp(a.winI, b.winI, k), sun: m(a.sun, b.sun), sunI: lerp(a.sunI, b.sunI, k), sunY: lerp(a.sunY, b.sunY, k), lant: lerp(a.lant, b.lant, k),
  }
}
// harbour skyline: x, width, height, kind (0 gabled, 1 stepped merchant house, 2 clock tower)
const TOWN: [number, number, number, number][] = [[10, 42, 50, 0], [54, 34, 72, 1], [90, 48, 56, 0], [140, 30, 104, 2], [172, 50, 60, 0], [224, 38, 80, 1], [264, 46, 52, 0], [312, 36, 66, 1]]
const QUAY = 170
/** One story beat of the harbour town. em = true paints only what emits light (for the halation pass). */
function drawBeat(c: CanvasRenderingContext2D, P: Pal, t: number, em = false) {
  const K = (col: string) => (em ? "#000000" : col)
  const R = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h) }
  const tri = (col: string, ...p: number[]) => { c.fillStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill() }
  if (!em) {
    const g = c.createLinearGradient(0, 0, 0, QUAY)
    g.addColorStop(0, P.top); g.addColorStop(1, P.bot)
    c.fillStyle = g; c.fillRect(0, 0, 480, 220)
  } else R(0, 0, 480, 220, "#000000")
  // sun / moon
  c.globalAlpha = P.sunI
  c.fillStyle = P.sun
  c.beginPath(); c.arc(388, P.sunY, 18, 0, TAU); c.fill()
  c.globalAlpha = 1
  if (!em) {
    for (let k = 0; k < 4; k++) {
      const x = ((k * 150 + t * (9 + k * 3)) % 640) - 80, y = 30 + k * 15
      cloud(c, x, y, 0.75 + (k % 2) * 0.4, mixHex(P.bot, "#ffffff", 0.4), 0.6, mixHex(P.top, P.hill, 0.5))
    }
    c.strokeStyle = mixHex(P.hill, "#000000", 0.5); c.lineWidth = 1.8
    for (let k = 0; k < 3; k++) {
      const bx = ((t * 34 + k * 46) % 560) - 40, by = 66 + k * 9 + Math.sin(t * 2 + k) * 4, f = Math.sin(t * 12 + k) * 4
      c.beginPath(); c.moveTo(bx - 7, by - f); c.quadraticCurveTo(bx - 3, by - 3, bx, by); c.quadraticCurveTo(bx + 3, by - 3, bx + 7, by - f); c.stroke()
    }
  }
  // far headland with a lighthouse
  c.fillStyle = K(mixHex(P.hill, P.bot, 0.42))
  c.beginPath(); c.moveTo(250, QUAY)
  for (let x = 250; x <= 480; x += 10) c.lineTo(x, 148 - Math.sin((x - 250) * 0.014) * 26 - Math.sin(x * 0.05) * 3)
  c.lineTo(480, QUAY); c.fill()
  const lhx = 446, lhy = 116
  tri(K(mixHex(P.wall, "#ffffff", 0.2)), lhx - 6, lhy + 34, lhx - 4, lhy, lhx + 4, lhy, lhx + 6, lhy + 34)
  R(lhx - 5, lhy + 12, 10, 6, K(P.roof))
  tri(K(P.roof), lhx - 6, lhy - 6, lhx, lhy - 13, lhx + 6, lhy - 6)
  const lampI = Math.max(P.winI, P.lant)
  R(lhx - 4.5, lhy - 6, 9, 6, em ? `rgba(255,236,170,${lampI})` : mixHex("#2a2438", "#ffe9a8", lampI))
  if (lampI > 0.05) {
    // sweeping beam
    const a = t * 0.9, bw = 0.09
    c.fillStyle = `rgba(255,236,170,${lampI * (em ? 0.5 : 0.22) * (0.6 + 0.4 * Math.cos(a))})`
    const dir = Math.cos(a) >= 0 ? -1 : 1, len = 150 * (0.35 + 0.65 * Math.abs(Math.cos(a)))
    tri(c.fillStyle as string, lhx, lhy - 3, lhx + dir * len, lhy - 3 - len * bw - 8, lhx + dir * len, lhy - 3 + len * bw + 8)
  }
  // hill behind the town
  c.fillStyle = K(P.hill)
  c.beginPath(); c.moveTo(0, QUAY)
  for (let x = 0; x <= 380; x += 10) c.lineTo(x, 136 + Math.sin(x * 0.012 + 1) * 14 + Math.sin(x * 0.04) * 4 + Math.max(0, x - 300) * 0.4)
  c.lineTo(380, QUAY); c.fill()
  // buildings
  TOWN.forEach(([hx, hw, hh, kind], bi) => {
    const top = QUAY - hh
    const wall = bi % 3 === 0 ? P.wall : bi % 3 === 1 ? mixHex(P.wall, P.roof, 0.22) : mixHex(P.wall, P.hill, 0.28)
    if (!em) {
      R(hx, top, hw, hh, wall)
      R(hx + hw - 7, top, 7, hh, mixHex(wall, "#000000", 0.22))
      R(hx, top, 2, hh, mixHex(wall, "#ffffff", 0.25))
      if (kind === 0) {
        tri(P.roof, hx - 5, top, hx + hw / 2, top - 22, hx + hw + 5, top)
        tri(mixHex(P.roof, "#000000", 0.3), hx + hw / 2, top - 22, hx + hw + 5, top, hx + hw / 2 + 3, top)
        R(hx + hw - 14, top - 24, 6, 16, mixHex(wall, "#000000", 0.25))
      } else if (kind === 1) {
        for (let s2 = 0; s2 < 3; s2++) R(hx + s2 * (hw / 6), top - 6 * (s2 + 1), hw - s2 * (hw / 3), 6, s2 === 2 ? P.roof : wall)
        R(hx - 2, top - 2, hw + 4, 3, P.roof)
      } else {
        tri(P.roof, hx - 3, top, hx + hw / 2, top - 40, hx + hw + 3, top)
        tri(mixHex(P.roof, "#000000", 0.3), hx + hw / 2, top - 40, hx + hw + 3, top, hx + hw / 2 + 2, top)
        c.strokeStyle = mixHex(P.roof, "#000000", 0.4); c.lineWidth = 1.4
        c.beginPath(); c.moveTo(hx + hw / 2, top - 40); c.lineTo(hx + hw / 2, top - 52); c.stroke()
        R(hx - 2, top + 30, hw + 4, 3, mixHex(wall, "#000000", 0.3))
      }
      // ground-floor door and awning
      R(hx + hw / 2 - 5, QUAY - 15, 10, 15, mixHex(P.roof, "#000000", 0.5))
      if (kind !== 2 && bi % 2 === 0) tri(mixHex(P.roof, P.sun, 0.25), hx + 3, QUAY - 20, hx + hw - 9, QUAY - 20, hx + hw - 5, QUAY - 14, hx - 1, QUAY - 14)
    }
    // windows: a hash-chosen subset is lit, the rest stay glass-dark
    const cols = hw > 40 ? 3 : 2, rows = Math.max(1, Math.floor((hh - 26) / 17))
    for (let ry = 0; ry < rows; ry++)
      for (let cx = 0; cx < cols; cx++) {
        const wx = hx + 6 + cx * ((hw - 20) / Math.max(1, cols - 1)) - (cols === 2 ? 0 : 0), wy = top + (kind === 2 ? 40 : 8) + ry * 17
        if (wy > QUAY - 26) continue
        const lit = hash2(bi * 7 + cx, ry + 3) < 0.25 + P.winI * 0.6
        if (em) { if (lit && P.winI > 0.02) R(wx, wy, 7, 9, `rgba(255,190,110,${P.winI})`) }
        else {
          R(wx - 1, wy - 1, 9, 11, mixHex(wall, "#000000", 0.35))
          R(wx, wy, 7, 9, lit ? P.win : mixHex(P.win, "#1a1a2e", 0.55 + (1 - P.winI) * 0))
          R(wx + 3, wy, 1, 9, mixHex(wall, "#000000", 0.35))
        }
      }
    if (kind === 2) {
      // clock face
      c.fillStyle = em ? `rgba(255,226,160,${P.winI * 0.9})` : mixHex("#f4ead0", P.win, P.winI * 0.5)
      c.beginPath(); c.arc(hx + hw / 2, top + 18, 8, 0, TAU); c.fill()
      if (!em) {
        c.strokeStyle = "#2a2030"; c.lineWidth = 1.3
        c.beginPath(); c.arc(hx + hw / 2, top + 18, 8, 0, TAU)
        c.moveTo(hx + hw / 2, top + 18); c.lineTo(hx + hw / 2, top + 12)
        c.moveTo(hx + hw / 2, top + 18); c.lineTo(hx + hw / 2 + 4, top + 20); c.stroke()
      }
    }
  })
  // quay wall + sea
  R(0, QUAY, 480, 9, K(mixHex(P.hill, "#000000", 0.42)))
  R(0, QUAY, 480, 1.6, K(mixHex(P.wall, P.hill, 0.5)))
  if (!em) {
    const sg = c.createLinearGradient(0, QUAY + 9, 0, 220)
    sg.addColorStop(0, mixHex(P.bot, P.top, 0.55)); sg.addColorStop(1, mixHex(P.top, "#000000", 0.42))
    c.fillStyle = sg; c.fillRect(0, QUAY + 9, 480, 220 - QUAY - 9)
    TOWN.forEach(([hx, hw]) => R(hx + 2, QUAY + 9, hw - 4, 30, "rgba(0,0,10,0.16)"))
    c.strokeStyle = mixHex(P.bot, "#ffffff", 0.3); c.lineWidth = 1.2
    for (let k = 0; k < 16; k++) {
      const wy = QUAY + 14 + (k % 6) * 6.5, wx = ((k * 67 + t * (8 + (k % 3) * 5)) % 540) - 30
      c.globalAlpha = 0.5
      c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 9, wy - 2.4, wx + 18, wy); c.stroke()
    }
    c.globalAlpha = 1
    // moored boats bob on the swell
    for (const [bx, bs, ph] of [[350, 1, 0], [412, 0.75, 2]]) {
      const by = QUAY + 26 + Math.sin(t * 1.6 + ph) * 1.6, tilt = Math.sin(t * 1.3 + ph) * 0.05
      c.save(); c.translate(bx, by); c.rotate(tilt); c.scale(bs, bs)
      tri(mixHex(P.roof, "#000000", 0.35), -20, 0, 20, 0, 14, 9, -15, 9)
      R(-0.8, -36, 1.6, 36, mixHex(P.hill, "#000000", 0.5))
      tri(mixHex(P.wall, "#ffffff", 0.25), 2, -34, 2, -5, 19, -5)
      tri(mixHex(P.wall, P.roof, 0.35), -2, -30, -2, -5, -13, -5)
      c.restore()
    }
  }
  // light on water: sun column and window streaks
  if (P.sunI > 0.02) {
    for (let k = 0; k < 9; k++) {
      const w = 24 - k * 1.6 + Math.sin(t * 3 + k) * 4
      R(388 - w / 2 + Math.sin(t * 2 + k * 1.7) * 3, QUAY + 12 + k * 4.4, w, 1.8, `${alpha(P.sun, P.sunI * (em ? 0.7 : 0.45))}`)
    }
  }
  if (P.winI > 0.05) TOWN.forEach(([hx, hw], bi) => {
    for (let k = 0; k < 5; k++) {
      const w = hw * 0.5 * (1 - k * 0.14) + Math.sin(t * 2.6 + bi + k) * 3
      R(hx + hw / 2 - w / 2 + Math.sin(t * 1.9 + k * 2 + bi) * 2, QUAY + 13 + k * 6, w, 1.6, `rgba(255,190,110,${P.winI * (em ? 0.5 : 0.3)})`)
    }
  })
  // festival: lantern garlands from the clock tower, fireworks over the bay
  if (P.lant > 0.02) {
    const LC = ["#ff7a5a", "#ffd25a", "#78dcc8", "#f48fd0"]
    for (const [x0, y0, x1, y1] of [[155, 82, 40, 118], [155, 82, 300, 108]]) {
      if (!em) {
        c.strokeStyle = "rgba(20,14,30,0.6)"; c.lineWidth = 1
        c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 20, x1, y1); c.stroke()
      }
      for (let i = 1; i < 8; i++) {
        const u = i / 8, iu = 1 - u
        const lx = iu * iu * x0 + 2 * iu * u * ((x0 + x1) / 2) + u * u * x1
        const ly = iu * iu * y0 + 2 * iu * u * (Math.max(y0, y1) + 20) + u * u * y1 + Math.sin(t * 2 + i) * 1.5
        c.fillStyle = alpha(LC[i % 4], P.lant)
        c.beginPath(); c.ellipse(lx, ly + 5, 4.2, 5.6, 0, 0, TAU); c.fill()
        if (!em) R(lx - 2.2, ly - 1.4, 4.4, 1.8, "rgba(20,14,30,0.8)")
      }
    }
    if (P.lant > 0.6) for (let f = 0; f < 2; f++) {
      const cyc = (t * 0.55 + f * 0.5) % 1, seed = Math.floor(t * 0.55 + f * 0.5) * 2 + f
      const fx = 250 + hash2(seed, 1) * 170, fy = 40 + hash2(seed, 2) * 44
      const u = clamp((cyc - 0.15) / 0.7)
      if (cyc > 0.15) for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU, rr2 = easeOut(u) * (26 + (i % 3) * 7)
        c.fillStyle = alpha(LC[(seed + (i % 2)) % 4], (1 - u) * (P.lant - 0.6) * 2.5)
        c.beginPath(); c.arc(fx + Math.cos(a) * rr2, fy + Math.sin(a) * rr2 + u * u * 12, 1.7, 0, TAU); c.fill()
      }
    }
  }
}
const easeOut = (u: number) => 1 - (1 - u) * (1 - u) * (1 - u)
const colourScript: DemoSpec = {
  id: "colour-script-halation",
  controls: [sl("hal", "Halation", 0, 100, 1, 70, "%"), seg("chroma", "Chromatic offset", [["off", "Off"], ["on", "On"]], "on")],
  create() {
    const main = layer(480, 220, 2)
    const tmp = layer(480, 220, 2)
    const emis = layer(480, 220, 0.5)
    const blurS = layer(60, 28, 1)
    const thumbs = BEATS.map((b) => {
      const l = layer(480, 220, 0.32)
      drawBeat(l.c, b, 0)
      return l
    })
    return {
      frame({ ctx, t, p }) {
        const hal = (p.hal as number) / 100
        const pos = (t * 0.22) % BEATS.length
        const i = Math.floor(pos), k = smoothstep(0.55, 1, pos - i)
        const P = lerpPal(BEATS[i], BEATS[(i + 1) % BEATS.length], k)
        drawBeat(main.c, P, t)
        if (p.chroma === "on") {
          // lateral chromatic aberration: split the frame into R, G, B and re-add each at a slightly different magnification
          ctx.save()
          ctx.beginPath(); ctx.rect(0, 0, W, 220); ctx.clip()
          ctx.fillStyle = "#000000"; ctx.fillRect(0, 0, W, 220)
          ctx.globalCompositeOperation = "lighter"
          for (const [col, sx] of [["#ff0000", 1.014], ["#00ff00", 1.007], ["#0000ff", 1.0]] as const) {
            const tc = tmp.c
            tc.globalCompositeOperation = "source-over"; tc.drawImage(main.canvas, 0, 0, 480, 220)
            tc.globalCompositeOperation = "multiply"; tc.fillStyle = col; tc.fillRect(0, 0, 480, 220)
            ctx.drawImage(tmp.canvas, 240 - 240 * sx, 110 - 110 * sx, 480 * sx, 220 * sx)
          }
          ctx.restore()
        } else ctx.drawImage(main.canvas, 0, 0, W, 220)
        if (hal > 0) {
          drawBeat(emis.c, P, t, true)
          blurS.c.globalCompositeOperation = "source-over"
          blurS.c.drawImage(emis.canvas, 0, 0, 60, 28)
          blurS.c.globalCompositeOperation = "multiply"
          blurS.c.fillStyle = "rgb(255,105,60)"
          blurS.c.fillRect(0, 0, 60, 28)
          blurS.c.globalCompositeOperation = "source-over"
          ctx.save()
          ctx.beginPath(); ctx.rect(0, 0, W, 220); ctx.clip()
          ctx.globalCompositeOperation = "lighter"
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = "high"
          ctx.globalAlpha = hal
          ctx.drawImage(blurS.canvas, -8, -4, W + 16, 228)
          ctx.globalAlpha = hal * 0.55
          ctx.drawImage(emis.canvas, 0, 0, W, 220)
          ctx.restore()
        }
        // colour script strip
        ctx.fillStyle = "#090b10"
        ctx.fillRect(0, 220, W, 80)
        line(ctx, 0, 220.5, W, 220.5, "rgba(255,255,255,0.1)", 1)
        const tw = 72, gap = 6, x0 = (W - (tw * 6 + gap * 5)) / 2
        thumbs.forEach((th, j) => {
          const x = x0 + j * (tw + gap)
          ctx.drawImage(th.canvas, x, 236, tw, 33)
          ctx.strokeStyle = j === i ? C.gold : alpha(C.cream, 0.15)
          ctx.lineWidth = j === i ? 2 : 1
          ctx.strokeRect(x, 236, tw, 33)
          caption(ctx, BEATS[j].name, x + tw / 2, 282, j === i ? C.gold : C.dim, 9.5, "center")
        })
        const px = x0 + pos * (tw + gap)
        ctx.fillStyle = C.gold
        ctx.fillRect(px, 230, 2, 45)
        pill(ctx, `beat: ${P.name}`, 12, 12, "warm")
      },
    }
  },
}

export const shaderDemos = [triplanar, matcap, foliage, bayer, notan, filmic, ink, sss, colourScript]
