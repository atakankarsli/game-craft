import { useEffect, useRef, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@ui-sdk/react/segmented-control"
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from "@ui-sdk/react/slider"
import { Crosshair, Play, RefreshCw, SkipForward, Sparkles, Zap } from "lucide-react"
import { DEMOS } from "../demos"
import type { Control, Params } from "../demos/kit"
import { mountDemo, type Mounted } from "../demos/runner"

const ICONS = { zap: Zap, play: Play, refresh: RefreshCw, sparkles: Sparkles, step: SkipForward, target: Crosshair }

function fmt(c: Extract<Control, { kind: "slider" }>, v: number) {
  if (c.fmt) return c.fmt(v)
  const dec = c.step < 0.1 ? 2 : c.step < 1 ? 1 : 0
  if (c.key === "r" && c.max === 4) return `${Math.pow(2, v).toFixed(1)} : 1`
  return `${v.toFixed(dec)}${c.unit ?? ""}`
}

export function DemoStage({ id, big = false, title }: { id: string; big?: boolean; title: string }) {
  const spec = DEMOS[id]
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const paramsRef = useRef<Params>(
    Object.fromEntries(spec.controls.filter((c) => c.kind !== "action").map((c) => [(c as { key: string }).key, (c as { default: number | string }).default])),
  )
  const [params, setParams] = useState<Params>(() => ({ ...paramsRef.current }))
  const mounted = useRef<Mounted | null>(null)

  useEffect(() => {
    const m = mountDemo(canvasRef.current!, spec, paramsRef.current)
    mounted.current = m
    return () => m.dispose()
  }, [spec])

  const set = (k: string, v: number | string) => {
    paramsRef.current[k] = v
    setParams({ ...paramsRef.current })
    mounted.current?.poke()
  }

  const segs = spec.controls.filter((c) => c.kind === "segment") as Extract<Control, { kind: "segment" }>[]
  const sliders = spec.controls.filter((c) => c.kind === "slider") as Extract<Control, { kind: "slider" }>[]
  const actions = spec.controls.filter((c) => c.kind === "action") as Extract<Control, { kind: "action" }>[]

  return (
    <div className="flex flex-col gap-3 min-w-0">
      <figure className={`stage ${big ? "stage-big" : ""}`}>
        <canvas ref={canvasRef} data-demo={id} role="img" aria-label={`Live demo: ${title}`} />
      </figure>
      {(segs.length > 0 || sliders.length > 0 || actions.length > 0) && (
        <div className="controls" data-name="demo-controls">
          {(segs.length > 0 || actions.length > 0) && (
            <div className="row-wrap">
              {segs.map((c) => (
                <SegmentedControl
                  key={c.key}
                  aria-label={c.label}
                  value={String(params[c.key])}
                  onValueChange={(v) => v != null && set(c.key, v)}
                  className="seg-ctl"
                >
                  <SegmentedControlIndicator />
                  {c.options.map((o) => (
                    <SegmentedControlItem key={o.value} value={o.value}>
                      {o.label}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              ))}
              {actions.map((a) => {
                const Icon = ICONS[a.icon ?? "play"]
                return (
                  <Button key={a.action} className="btn btn-sm" onClick={() => mounted.current?.action(a.action)}>
                    <Icon aria-hidden="true" />
                    {a.label}
                  </Button>
                )
              })}
            </div>
          )}
          {sliders.map((c) => (
            <div className="slider-row" key={c.key}>
              <span className="lbl" id={`${id}-${c.key}-${big ? "b" : "s"}`}>{c.label}</span>
              <Slider
                value={params[c.key] as number}
                min={c.min}
                max={c.max}
                step={c.step}
                onValueChange={(v) => set(c.key, Array.isArray(v) ? v[0] : v)}
              >
                <SliderControl>
                  <SliderTrack>
                    <SliderIndicator />
                    <SliderThumb aria-label={c.label} />
                  </SliderTrack>
                </SliderControl>
              </Slider>
              <span className="val">{fmt(c, params[c.key] as number)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
