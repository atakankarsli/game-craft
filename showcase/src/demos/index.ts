import type { DemoSpec } from "./kit"
import { animDemos } from "./anim"
import { feelDemos } from "./feel"
import { lightDemos } from "./light"
import { shaderDemos } from "./shader"
import { cameraDemos } from "./camera"
import { vfxDemos } from "./vfx"
import { procDemos } from "./proc"
import { renderDemos } from "./render"

const ALL: DemoSpec[] = [...animDemos, ...feelDemos, ...lightDemos, ...shaderDemos, ...cameraDemos, ...vfxDemos, ...procDemos, ...renderDemos]
export const DEMOS: Record<string, DemoSpec> = Object.fromEntries(ALL.map((d) => [d.id, d]))
export const DEMO_COUNT = ALL.length
