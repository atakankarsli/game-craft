export type CatId = "anim" | "feel" | "light" | "shader" | "camera" | "vfx" | "proc" | "render"

export interface Category {
  id: CatId
  name: string
  short: string
  color: string
  blurb: string
}

export const CATEGORIES: Category[] = [
  { id: "anim", name: "Animation & Rigging", short: "Animation", color: "#f2694b", blurb: "How bodies move, plant, overlap and hold poses." },
  { id: "feel", name: "Game Feel & Juice", short: "Game Feel", color: "#f2a12e", blurb: "Timing tricks that make inputs, hits and rewards land." },
  { id: "light", name: "Lighting & Atmosphere", short: "Lighting", color: "#d9b632", blurb: "Where light comes from, what colour it is, how air carries it." },
  { id: "shader", name: "Shaders & Surfaces", short: "Shaders", color: "#9a7bff", blurb: "Surface looks, colour discipline and stylised rendering." },
  { id: "camera", name: "Camera & Staging", short: "Camera", color: "#4b9dff", blurb: "Lenses, framing and keeping the hero readable." },
  { id: "vfx", name: "VFX & Living Worlds", short: "VFX", color: "#22b89c", blurb: "Effects, water and the small life that sells a world." },
  { id: "proc", name: "Procedural Craft", short: "Procedural", color: "#6fb347", blurb: "Algorithms that grow terrain, scatter, layouts and crowds." },
  { id: "render", name: "Rendering Tricks", short: "Rendering", color: "#ec5f8a", blurb: "Engine-level geometry, filtering, culling and fixed-step wins." },
]

export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CatId, Category>
