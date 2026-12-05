import { useCallback, useEffect, useMemo, useState } from "react"
import { Button } from "@ui-sdk/react/button"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"
import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs"
import { Toast, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast"
import { Toggle, ToggleGroup, ToggleIcon } from "@ui-sdk/react/toggle"
import { CircleCheck, Copy, LayoutGrid, Monitor, Moon, Rows3, Sun, Terminal, TriangleAlert } from "lucide-react"
import { CATEGORIES, CAT, type CatId } from "./content/categories"
import { TERM, TERMS } from "./content/terms"
import { DEMO_COUNT } from "./demos"
import { onPlayChange, setGlobalPlay } from "./demos/runner"
import { copyText } from "./lib"
import { CommandPalette, LabDialog, PerfButton, PerfIndex, Pinboard, StackChip, makeCtl, type LabController } from "./components/Overlays"
import { CheatSheet, TermCard } from "./components/TermViews"

const INSTALL_CMD = "npx skills add atakankarsli/game-craft"

type Theme = "light" | "dark" | "system"
type Tab = "all" | CatId
type View = "cards" | "sheet"

const store = {
  get(k: string) { try { return localStorage.getItem(k) } catch { return null } },
  set(k: string, v: string) { try { localStorage.setItem(k, v) } catch { /* private mode */ } },
}

function useTheme(): [Theme, (t: Theme) => void, boolean] {
  const [theme, setTheme] = useState<Theme>(() => (store.get("gca-theme") as Theme) || "system")
  const [sysDark, setSysDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches)
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)")
    const fn = () => setSysDark(mq.matches)
    mq.addEventListener("change", fn)
    return () => mq.removeEventListener("change", fn)
  }, [])
  const dark = theme === "dark" || (theme === "system" && sysDark)
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
    store.set("gca-theme", theme)
  }, [dark, theme])
  return [theme, setTheme, dark]
}

export function App() {
  const [theme, setTheme, dark] = useTheme()
  const [tab, setTab] = useState<Tab>(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("term")
      const h = window.location.hash.replace(/^#(?:term-)?/, "")
      const hit = (q && TERM[q]) || (h && TERM[h])
      if (hit) return hit.cat
    } catch { /* ignore */ }
    return (store.get("gca-tab") as Tab) || "anim"
  })
  const [view, setView] = useState<View>("cards")
  const [pinned, setPinned] = useState<string[]>(() => {
    try { return JSON.parse(store.get("gca-pins") || "[]") } catch { return [] }
  })
  const [playing, setPlaying] = useState(true)
  const [lab] = useState<LabController>(makeCtl)
  const [briefCtl] = useState(makeCtl)
  const [perfCtl] = useState(makeCtl)

  // Deep-link support: ?term=dissolve-ember or #term-dissolve-ember opens the interactive Lab directly
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("term")
      const h = window.location.hash.replace(/^#(?:term-)?/, "")
      const id = (q && TERM[q]?.id) || (h && TERM[h]?.id)
      if (!id) return
      setTab(TERM[id].cat)
      window.setTimeout(() => lab.open({ payload: id }), 60)
    } catch { /* ignore */ }
  }, [lab])

  useEffect(() => store.set("gca-pins", JSON.stringify(pinned)), [pinned])
  useEffect(() => store.set("gca-tab", tab), [tab])
  useEffect(() => {
    const off = onPlayChange(setPlaying)
    return () => { off() }
  }, [])

  const pinnedSet = useMemo(() => new Set(pinned), [pinned])
  const onPin = useCallback((id: string, v: boolean) => {
    setPinned((p) => (v ? (p.includes(id) ? p : [...p, id]) : p.filter((x) => x !== id)))
  }, [])

  const groups = useMemo(
    () => CATEGORIES.filter((c) => tab === "all" || c.id === tab).map((cat) => ({ cat, terms: TERMS.filter((t) => t.cat === cat.id) })),
    [tab],
  )

  const jump = useCallback((id: string) => {
    const t = TERMS.find((x) => x.id === id)
    if (!t) return
    setView("cards")
    setTab((cur) => (cur === "all" ? "all" : t.cat))
    window.setTimeout(() => {
      const el = document.getElementById(`term-${id}`)
      if (!el) return
      el.scrollIntoView({ behavior: "smooth", block: "center" })
      el.classList.remove("flash")
      void el.offsetWidth
      el.classList.add("flash")
      window.setTimeout(() => el.classList.remove("flash"), 1700)
    }, 90)
  }, [])

  const onAction = useCallback((a: string) => {
    if (a === "brief") briefCtl.open()
    if (a === "sheet") setView("sheet")
    if (a === "perf") perfCtl.open()
    if (a === "theme") setTheme(dark ? "light" : "dark")
  }, [briefCtl, perfCtl, dark, setTheme])

  const setPlay = (v: boolean) => { setGlobalPlay(v); setPlaying(v) }

  const tabs: { id: Tab; label: string; color: string; n: number }[] = [
    { id: "all", label: "All 65", color: "var(--foreground)", n: TERMS.length },
    ...CATEGORIES.map((c) => ({ id: c.id as Tab, label: c.short, color: c.color, n: TERMS.filter((t) => t.cat === c.id).length })),
  ]

  return (
    <div className="paper-grain">
      {/* ------------------------------------------------------------ top bar */}
      <header className="mx-auto max-w-[1240px] px-4 sm:px-6 pt-4">
        <div className="flex items-center gap-2">
          <a href="#top" className="flex items-center gap-2.5 no-underline text-[color:var(--foreground)] min-w-0 mr-auto" id="top">
            <span className="logo" aria-hidden="true"><span /><span /><span /></span>
            <span className="brand-name font-[700] tracking-tight text-[15.5px] truncate">Game Craft</span>
          </a>
          <span className="hidden lg:inline-flex"><StackChip playing={playing} setPlaying={setPlay} /></span>
          <span className="hidden md:inline-flex"><PerfButton ctl={perfCtl} /></span>
          <CommandPalette onJump={jump} onAction={onAction} />
          <Pinboard
            ctl={briefCtl}
            pinned={pinned}
            onPin={onPin}
            onClear={() => setPinned([])}
            onStarter={() => setPinned(["hitstop", "trauma-shake", "magnet-loot"])}
          />
          <ToggleGroup
            className="seg icon-only theme-toggle"
            aria-label="Theme"
            value={[theme]}
            deselectable={false}
            onValueChange={(v) => v[0] && setTheme(v[0] as Theme)}
          >
            <Toggle value="light" aria-label="Light theme"><ToggleIcon><Sun /></ToggleIcon></Toggle>
            <Toggle value="dark" aria-label="Dark theme"><ToggleIcon><Moon /></ToggleIcon></Toggle>
            <Toggle value="system" aria-label="System theme" className="hidden sm:inline-flex"><ToggleIcon><Monitor /></ToggleIcon></Toggle>
          </ToggleGroup>
        </div>

        {/* ------------------------------------------------------------ hero */}
        <section className="pt-10 pb-8 sm:pt-14 sm:pb-10 grid gap-7 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow m-0">Open-Source Agent Skill · 65 Live Demos</p>
            <h1 className="hero-title">
              Sixty-five craft terms you can <em>see</em>, <em>touch</em> and <em>brief</em>.
            </h1>
            <p className="hero-sub">
              Every technique ships with a live playable demo, Unity &amp; Three.js recipes, and measurable checks.
              Install it as an agent skill so Claude Code, Codex, Cursor or Antigravity builds, tests and polishes games that feel studio-made.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                className="btn btn-sm font-mono text-[12.5px] gap-2"
                onClick={() => copyText(INSTALL_CMD, "Install command copied", INSTALL_CMD)}
              >
                <Terminal size={14} aria-hidden="true" style={{ color: "var(--brand)" }} />
                <span>{INSTALL_CMD}</span>
                <Copy size={13} aria-hidden="true" className="opacity-65" />
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-4 lg:items-end">
            <div className="flex flex-wrap gap-x-6 gap-y-3" data-name="stats">
              <span className="stat"><b>{TERMS.length}</b><span>techniques</span></span>
              <span className="stat"><b>{CATEGORIES.length}</b><span>categories</span></span>
              <span className="stat"><b>{DEMO_COUNT}</b><span>live demos</span></span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2.5 text-[14px] font-[560] cursor-pointer select-none">
                <Switch checked={playing} onCheckedChange={(v) => setPlay(v)} aria-label="Animate demos">
                  <SwitchThumb />
                </Switch>
                {playing ? "Demos playing" : "Demos paused"}
              </label>
              <span className="md:hidden"><PerfButton ctl={perfCtl} /></span>
              <span className="lg:hidden"><StackChip playing={playing} setPlaying={setPlay} /></span>
            </div>
          </div>
        </section>
      </header>

      {/* ------------------------------------------------------------ category tabs */}
      <Tabs value={tab} onValueChange={(v) => v && setTab(v as Tab)}>
        <div className="tabs-shell">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-2.5 flex items-center gap-3">
            <div className="min-w-0 flex-1 overflow-hidden tabs-fade">
              <TabsList className="cat-tabs" aria-label="Categories">
                <TabsIndicator />
                {tabs.map((t) => (
                  <TabsTab key={t.id} value={t.id} style={{ ["--tab-color" as string]: t.color }}>
                    {t.id !== "all" && <span className="dot" style={{ background: t.color }} />}
                    {t.label}
                    {t.id !== "all" && <span className="n">{t.n}</span>}
                  </TabsTab>
                ))}
              </TabsList>
            </div>
            <ToggleGroup
              className="seg view-toggle"
              aria-label="View"
              value={[view]}
              deselectable={false}
              onValueChange={(v) => v[0] && setView(v[0] as View)}
            >
              <Toggle value="cards" aria-label="Interactive cards"><ToggleIcon><LayoutGrid /></ToggleIcon><span className="vt-label">Cards</span></Toggle>
              <Toggle value="sheet" aria-label="Cheat sheet"><ToggleIcon><Rows3 /></ToggleIcon><span className="vt-label">Sheet</span></Toggle>
            </ToggleGroup>
          </div>
        </div>

        {tabs.map((tb) => (
          <TabsPanel key={tb.id} value={tb.id} className="mx-auto max-w-[1240px] px-4 sm:px-6 pt-7 pb-16 outline-none">
            <div className="panel-anim">
              {view === "sheet" ? (
                <>
                  <SectionHead tab={tb.id} />
                  <CheatSheet groups={groups} lab={lab} />
                </>
              ) : (
                groups.map(({ cat, terms }) => (
                  <section key={cat.id} className="mb-12" aria-labelledby={`sec-${cat.id}`}>
                    <div className="flex items-end gap-3 mb-4 flex-wrap">
                      <span className="dot mb-[9px]" style={{ background: cat.color, width: 12, height: 12 }} />
                      <h2 id={`sec-${cat.id}`} className="section-title">{cat.name}</h2>
                      <span className="term-num mb-[6px]">{terms.length} terms</span>
                      <p className="basis-full m-0 text-[15px] text-[color:var(--muted-foreground)]">{cat.blurb}</p>
                    </div>
                    <div className="grid gap-5 md:grid-cols-2">
                      {terms.map((t) => (
                        <TermCard key={t.id} t={t} pinned={pinnedSet.has(t.id)} onPin={onPin} lab={lab} />
                      ))}
                    </div>
                  </section>
                ))
              )}
            </div>
          </TabsPanel>
        ))}
      </Tabs>

      <footer className="border-t border-[color:var(--border)]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-8 grid gap-4 md:grid-cols-[1fr_auto] text-[13.5px] text-[color:var(--muted-foreground)]">
          <p className="m-0 max-w-[720px]">
            Every demo is hand-written canvas: real IK, springs, raymarched SDFs, radial light scattering, WFC, Bridson, Hi-Z pyramids. No images, no video.
            Visual explainers that set the bar: easings.net, Red Blob Games, Bartosz Ciechanowski, The Book of Shaders, Inigo Quilez.
          </p>
          <p className="m-0 font-mono text-[12px]">@ui-sdk/react 0.1.0-beta.24 · shadcn tokens · {DEMO_COUNT}/{TERMS.length} live</p>
        </div>
      </footer>

      <LabDialog lab={lab} pinned={pinnedSet} onPin={onPin} />
      <PerfIndex ctl={perfCtl} />
      <ToastRegion side="bottom" align="center">
        {() => (
          <Toast>
            <CircleCheck data-show="success" aria-hidden="true" />
            <TriangleAlert data-show="error" aria-hidden="true" style={{ color: "#ff8a73" }} />
            <div className="min-w-0">
              <ToastTitle />
              <ToastDescription />
            </div>
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}

function SectionHead({ tab }: { tab: Tab }) {
  const c = tab === "all" ? null : CAT[tab]
  return (
    <div className="flex items-end gap-3 mb-5 flex-wrap">
      <h2 className="section-title">{c ? `${c.name} · cheat sheet` : "All 65 · cheat sheet"}</h2>
      <p className="basis-full m-0 text-[15px] text-[color:var(--muted-foreground)]">One row per term. Click any row to open its interactive lab.</p>
    </div>
  )
}
