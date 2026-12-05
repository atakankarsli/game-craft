import { useMemo, useState } from "react"
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@ui-sdk/react/accordion"
import { Button } from "@ui-sdk/react/button"
import {
  Command, CommandEmpty, CommandGroup, CommandGroupLabel, CommandInput, CommandItem, CommandItemIcon, CommandList, CommandSeparator,
} from "@ui-sdk/react/command"
import {
  Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogShortcut, DialogTitle, DialogTrigger, createDialogController,
} from "@ui-sdk/react/dialog"
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@ui-sdk/react/popover"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"
import {
  ArrowLeft, ArrowRight, BookOpen, Boxes, ChevronDown, ClipboardCopy, Gauge, Layers, Link2, MoonStar, Pin, Search, Sparkles, Trash2, X,
} from "lucide-react"
import { CATEGORIES, CAT } from "../content/categories"
import { PERF_GROUPS } from "../content/perf"
import { RECIPES, type EngineRecipe } from "../content/recipes"
import { TERM, TERMS, type Term } from "../content/terms"
import { buildBrief, copyText, termPrompt } from "../lib"
import { DemoStage } from "./DemoStage"
import { CatPill, PinToggle, ReadsFails } from "./TermViews"

export type Ctl = ReturnType<typeof createDialogController<unknown, unknown>>
export type LabController = Ctl
export const makeCtl = (): Ctl => createDialogController<unknown, unknown>()

// ------------------------------------------------------------------ Expanded lab
export function LabDialog({ lab, pinned, onPin }: { lab: LabController; pinned: Set<string>; onPin: (id: string, v: boolean) => void }) {
  return (
    <Dialog controller={lab}>
      <DialogBackdrop />
      <DialogContent className="lab" initialFocus="content">
        {(state) => {
          const t = typeof state.payload === "string" ? TERM[state.payload] : undefined
          if (!t) return null
          return <LabBody key={t.id} t={t} lab={lab} pinned={pinned.has(t.id)} onPin={onPin} />
        }}
      </DialogContent>
    </Dialog>
  )
}

function EngineRecipePanel({ recipe, fallback, label }: { recipe?: EngineRecipe; fallback: string; label: string }) {
  if (!recipe) return <div className="acc-body">{fallback}</div>
  const badges = recipe.packages ?? recipe.apis ?? []
  return (
    <div className="acc-body flex flex-col gap-2.5">
      {badges.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {badges.map((b) => (
            <span key={b} className="kbd">{b}</span>
          ))}
        </div>
      )}
      <ol className="m-0 pl-4 flex flex-col gap-1 text-[13px] leading-[1.45]">
        {recipe.steps.map((s, idx) => <li key={idx}>{s}</li>)}
      </ol>
      {recipe.code && (
        <div className="relative">
          <div className="flex items-center justify-between px-2.5 py-1 rounded-t-[9px] border border-b-0 border-[color:var(--border)] bg-[color:var(--muted)]">
            <span className="font-mono text-[10.5px] font-[650] uppercase tracking-wider text-[color:var(--muted-foreground)]">{recipe.lang}</span>
            <Button
              className="btn btn-ghost text-[11.5px] h-6 px-2 rounded-[6px]"
              onClick={() => copyText(recipe.code, "Code copied", `${label} (${recipe.lang})`)}
            >
              <ClipboardCopy size={12} aria-hidden="true" /> Copy
            </Button>
          </div>
          <pre className="recipe-code"><code>{recipe.code}</code></pre>
        </div>
      )}
      {recipe.gotcha && (
        <div className="gotcha-box">
          <span className="k">Gotcha</span>
          {recipe.gotcha}
        </div>
      )}
    </div>
  )
}

function LabBody({ t, lab, pinned, onPin }: { t: Term; lab: LabController; pinned: boolean; onPin: (id: string, v: boolean) => void }) {
  const cat = CAT[t.cat]
  const rec = RECIPES[t.id]
  const siblings = TERMS.filter((x) => x.cat === t.cat)
  const i = siblings.findIndex((x) => x.id === t.id)
  const prev = siblings[(i - 1 + siblings.length) % siblings.length]
  const next = siblings[(i + 1) % siblings.length]
  return (
    <div className="flex flex-col max-h-[800px]">
      <div className="flex items-start gap-3 px-5 pt-4 pb-3 border-b border-[color:var(--border)]">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="term-num">{String(t.n).padStart(2, "0")} / 65</span>
            <CatPill cat={cat} />
            <span className="eyebrow hidden sm:inline">Interactive lab</span>
          </div>
          <DialogTitle className="term-title mt-1.5 text-[22px]">{t.name}</DialogTitle>
          <p className="alias">{t.alias}</p>
        </div>
        <PinToggle pinned={pinned} onPin={(v) => onPin(t.id, v)} name={t.name} />
        <DialogClose className="btn btn-icon btn-ghost" aria-label="Close lab">
          <X aria-hidden="true" />
        </DialogClose>
      </div>
      <div className="scroll-y px-5 py-4">
        <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start">
          <div className="flex flex-col gap-3 min-w-0 lg:sticky lg:top-0 lg:self-start">
            <DemoStage id={t.id} big title={t.name} />
            <p className="watch"><Sparkles aria-hidden="true" /><span><b className="font-semibold text-[color:var(--foreground)]">Watch: </b>{t.watch}</span></p>
          </div>
          <div className="flex flex-col gap-3.5 min-w-0">
            <DialogDescription className="hook m-0">{t.hook}</DialogDescription>
            <ReadsFails t={t} />
            <div className="flex flex-wrap gap-1.5" aria-label="Symptoms this fixes">
              {t.symptoms.slice(0, 6).map((s) => (
                <span key={s} className="kbd">{s}</span>
              ))}
            </div>
            <Accordion defaultValue={["unity"]}>
              <AccordionItem value="unity">
                <AccordionHeader>
                  <AccordionTrigger>
                    Unity URP 6 recipe
                    <ChevronDown className="chev" size={17} aria-hidden="true" />
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel>
                  <EngineRecipePanel recipe={rec?.unity} fallback={t.unity} label={`${t.name} · Unity`} />
                </AccordionPanel>
              </AccordionItem>
              <AccordionItem value="three">
                <AccordionHeader>
                  <AccordionTrigger>
                    Three.js recipe
                    <ChevronDown className="chev" size={17} aria-hidden="true" />
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel>
                  <EngineRecipePanel recipe={rec?.three} fallback={t.three} label={`${t.name} · Three.js`} />
                </AccordionPanel>
              </AccordionItem>
              <AccordionItem value="check">
                <AccordionHeader>
                  <AccordionTrigger>
                    How to check it
                    <ChevronDown className="chev" size={17} aria-hidden="true" />
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionPanel>
                  <div className="acc-body flex flex-col gap-2">
                    <p className="m-0">{t.check}</p>
                    {rec?.visualCheck && (
                      <p className="m-0 text-[12.5px] text-[color:var(--muted-foreground)]">
                        <b className="text-[color:var(--foreground)]">12-frame sheet cue: </b>{rec.visualCheck}
                      </p>
                    )}
                    {rec?.params && rec.params.length > 0 && (
                      <div className="param-grid">
                        {rec.params.map(([k, v, why]) => (
                          <div key={k} className="param-row">
                            <span className="font-mono text-[11.5px] font-[650] text-[color:var(--foreground)]">{k}</span>
                            <span className="font-mono text-[11.5px] text-[color:var(--brand)]">{v}</span>
                            <span className="text-[12px] text-[color:var(--muted-foreground)]">{why}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </AccordionPanel>
              </AccordionItem>
            </Accordion>
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                <span className="eyebrow">Agent prompt</span>
                <div className="flex items-center gap-1.5">
                  <Button
                    className="btn btn-sm btn-ghost"
                    onClick={() => {
                      const base = window.location.protocol.startsWith("http")
                        ? `${window.location.origin}${window.location.pathname}`
                        : "https://atakankarsli.github.io/game-craft/"
                      copyText(`${base}?term=${t.id}`, "Link copied", `?term=${t.id}`)
                    }}
                  >
                    <Link2 aria-hidden="true" /> Copy link
                  </Button>
                  <Button className="btn btn-sm btn-primary" onClick={() => copyText(termPrompt(t), "Prompt copied", t.name)}>
                    <ClipboardCopy aria-hidden="true" /> Copy prompt
                  </Button>
                </div>
              </div>
              <div className="prose-block">{t.prompt}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-[color:var(--border)]">
        <Button className="btn btn-sm btn-ghost" onClick={() => lab.open({ payload: prev.id })}>
          <ArrowLeft aria-hidden="true" /> <span className="truncate max-w-[34vw]">{prev.name}</span>
        </Button>
        <Button className="btn btn-sm btn-ghost" onClick={() => lab.open({ payload: next.id })}>
          <span className="truncate max-w-[34vw]">{next.name}</span> <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Command palette
export function CommandPalette({
  onJump, onAction,
}: { onJump: (id: string) => void; onAction: (a: string) => void }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const needle = q.trim().toLowerCase()
  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQ("") }}>
      <DialogTrigger shortcut="mod+k" className="btn search-btn" aria-label="Search terms">
        <Search aria-hidden="true" />
        <span className="search-label">Search terms &amp; symptoms</span>
        <DialogShortcut className="kbd search-kbd" />
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent className="palette">
        <DialogTitle className="sr-only">Search terms, aliases and symptoms</DialogTitle>
        <Command
          query={q}
          onQueryChange={setQ}
          onAction={(value) => {
            setOpen(false)
            setQ("")
            if (value.startsWith("action:")) onAction(value.slice(7))
            else onJump(value)
          }}
        >
          <div className="flex items-center gap-2.5 px-4 border-b border-[color:var(--border)]">
            <Search size={18} className="text-[color:var(--muted-foreground)] flex-none" aria-hidden="true" />
            <CommandInput aria-label="Search terms" placeholder="Try “floating”, “muddy”, “shimmer”, “whiff”…" />
            <span className="kbd">esc</span>
          </div>
          <CommandEmpty>No match. Try a symptom like “skating”, “washed out” or “clipping”.</CommandEmpty>
          <CommandList>
            <CommandGroup>
              <CommandGroupLabel>Actions</CommandGroupLabel>
              <CommandItem value="action:brief" label="Open brief builder" keywords={["pin", "pinboard", "brief", "copy"]}>
                <CommandItemIcon><Pin size={16} /></CommandItemIcon>Open brief builder
              </CommandItem>
              <CommandItem value="action:sheet" label="Show cheat sheet" keywords={["matrix", "table", "list", "overview"]}>
                <CommandItemIcon><Layers size={16} /></CommandItemIcon>Show cheat sheet
              </CommandItem>
              <CommandItem value="action:perf" label="Mobile Perf index (26 checks)" keywords={["performance", "perf", "mobile", "checklist"]}>
                <CommandItemIcon><Gauge size={16} /></CommandItemIcon>Mobile Perf index (26 checks)
              </CommandItem>
              <CommandItem value="action:theme" label="Toggle dark / light" keywords={["theme", "dark", "light", "mode"]}>
                <CommandItemIcon><MoonStar size={16} /></CommandItemIcon>Toggle dark / light
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            {CATEGORIES.map((c) => (
              <CommandGroup key={c.id}>
                <CommandGroupLabel>{c.name}</CommandGroupLabel>
                {TERMS.filter((t) => t.cat === c.id).map((t) => {
                  const hit = needle.length >= 3 ? t.symptoms.find((s) => s.includes(needle)) : undefined
                  return (
                    <CommandItem key={t.id} value={t.id} label={t.name} keywords={[t.alias, c.name, c.short, ...t.symptoms]}>
                      <span className="dot" style={{ background: c.color }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-[580]">{t.name}</span>
                        <span className="block truncate text-[12px] text-[color:var(--muted-foreground)] font-mono">{t.alias}</span>
                      </span>
                      {hit ? (
                        <span className="kbd whitespace-nowrap" style={{ color: "var(--good)" }}>fixes “{hit}”</span>
                      ) : (
                        <span className="term-num">{String(t.n).padStart(2, "0")}</span>
                      )}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

// ------------------------------------------------------------------ Brief builder (pinboard)
export function Pinboard({
  ctl, pinned, onPin, onClear, onStarter,
}: { ctl: Ctl; pinned: string[]; onPin: (id: string, v: boolean) => void; onClear: () => void; onStarter: () => void }) {
  const terms = pinned.map((id) => TERM[id]).filter(Boolean)
  const brief = useMemo(() => buildBrief(terms), [pinned.join("|")]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Dialog controller={ctl}>
      <DialogTrigger controller={ctl} className="btn brief-btn" aria-label={`Brief builder, ${terms.length} pinned`}>
        <Pin aria-hidden="true" />
        <span className="brief-label">Brief</span>
        <span className="count-badge" data-zero={terms.length === 0 || undefined}>{terms.length}</span>
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent className="sheet">
        <div className="flex flex-col h-full">
          <div className="flex items-start gap-3 px-5 pt-5 pb-4 border-b border-[color:var(--border)]">
            <div className="flex-1 min-w-0">
              <span className="eyebrow">Pinboard</span>
              <DialogTitle className="text-[22px] font-[700] tracking-tight mt-1">Brief builder</DialogTitle>
              <DialogDescription className="m-0 mt-1 text-[14px] text-[color:var(--muted-foreground)]">
                Pin terms from any card. One copy gives an agent the prompt, the target read, the failure to avoid, both engine recipes and the check.
              </DialogDescription>
            </div>
            <DialogClose className="btn btn-icon btn-ghost" aria-label="Close brief builder"><X aria-hidden="true" /></DialogClose>
          </div>
          <div className="scroll-y flex-1 px-5 py-4 flex flex-col gap-4">
            {terms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[color:var(--border)] p-5 text-center">
                <Pin className="mx-auto mb-2 text-[color:var(--muted-foreground)]" size={22} aria-hidden="true" />
                <p className="m-0 font-[620]">Nothing pinned yet</p>
                <p className="m-0 mt-1 text-[14px] text-[color:var(--muted-foreground)]">Use the pin on any card or lab, or start from a combat-feel set.</p>
                <Button className="btn btn-sm mt-3" onClick={onStarter}><Sparkles aria-hidden="true" /> Pin a starter set</Button>
              </div>
            ) : (
              <ul className="m-0 p-0 list-none flex flex-col gap-1.5" data-name="pinned-list">
                {terms.map((t, i) => (
                  <li key={t.id} className="flex items-center gap-2.5 rounded-xl border border-[color:var(--border)] bg-[color:var(--card)] px-3 py-2">
                    <span className="term-num w-5">{i + 1}</span>
                    <span className="dot" style={{ background: CAT[t.cat].color }} />
                    <span className="flex-1 min-w-0">
                      <span className="block truncate font-[600] text-[14.5px]">{t.name}</span>
                      <span className="block truncate text-[12px] text-[color:var(--muted-foreground)]">{CAT[t.cat].name}</span>
                    </span>
                    <Button className="btn btn-icon btn-ghost btn-sm" aria-label={`Unpin ${t.name}`} onClick={() => onPin(t.id, false)}>
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            {terms.length > 0 && (
              <div>
                <span className="eyebrow">Generated agent brief</span>
                <div className="prose-block mt-1.5 max-h-[380px] overflow-auto" data-name="brief-text">{brief}</div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 px-5 py-4 border-t border-[color:var(--border)]">
            <Button className="btn btn-ghost btn-sm" disabled={!terms.length} onClick={onClear}>Clear all</Button>
            <span className="flex-1" />
            <Button className="btn btn-primary" disabled={!terms.length} onClick={() => copyText(brief, "Brief copied", `${terms.length} techniques, ready to paste`)}>
              <ClipboardCopy aria-hidden="true" /> Copy brief
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ------------------------------------------------------------------ Perf Guide index
export function PerfIndex({ ctl }: { ctl: Ctl }) {
  return (
    <Dialog controller={ctl}>
      <DialogBackdrop />
      <DialogContent className="narrow">
        <div className="flex flex-col max-h-[760px]">
          <div className="flex items-start gap-3 px-5 pt-5 pb-4 border-b border-[color:var(--border)]">
            <div className="flex-1">
              <span className="eyebrow">Companion checklist</span>
              <DialogTitle className="text-[22px] font-[700] tracking-tight mt-1">Mobile Perf Index · 26 techniques</DialogTitle>
              <DialogDescription className="m-0 mt-1 text-[14px] text-[color:var(--muted-foreground)]">
                Core mobile GPU, batching and runtime budgets that pair with these 65 visual &amp; feel craft techniques with zero overlap.
              </DialogDescription>
            </div>
            <DialogClose className="btn btn-icon btn-ghost" aria-label="Close"><X aria-hidden="true" /></DialogClose>
          </div>
          <div className="scroll-y px-5 py-4">
            <Accordion multiple defaultValue={[PERF_GROUPS[0].name]}>
              {PERF_GROUPS.map((g) => (
                <AccordionItem key={g.name} value={g.name}>
                  <AccordionHeader>
                    <AccordionTrigger>
                      <span className="flex items-center gap-2">{g.name}<span className="term-num">{g.items.length}</span></span>
                      <ChevronDown className="chev" size={17} aria-hidden="true" />
                    </AccordionTrigger>
                  </AccordionHeader>
                  <AccordionPanel>
                    <ul className="acc-body m-0 list-none flex flex-col gap-1.5">
                      {g.items.map(([n, d]) => (
                        <li key={n}><b className="font-[620]">{n}</b> <span className="text-[color:var(--muted-foreground)]">— {d}</span></li>
                      ))}
                    </ul>
                  </AccordionPanel>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ------------------------------------------------------------------ "Built with" inspector
const PRIMS: [string, string, string][] = [
  ["Tabs", "tabs", "Category bar · ←/→ roving focus, sliding indicator"],
  ["Command", "command", "⌘K palette · fuzzy search, ↑/↓, Enter"],
  ["Dialog", "dialog", "Lab, brief builder, palette · focus trap, Esc"],
  ["Slider", "slider", "Demo parameters · arrows, Page Up/Down"],
  ["SegmentedControl", "segmented-control", "OFF / ON compares · radio arrows"],
  ["ToggleGroup", "toggle", "Theme & view switch · arrow keys"],
  ["Toggle", "toggle", "Pin to brief · aria-pressed"],
  ["Switch", "switch", "Animate on/off · Space"],
  ["Accordion", "accordion", "Engine recipes · Enter/Space"],
  ["Popover", "popover", "This panel · Esc closes"],
  ["Tooltip", "tooltip", "Pin hints · hover or focus"],
  ["Toast", "toast", "Copy confirmations · F6 to reach"],
  ["Button", "button", "Actions · pending state"],
]
export function StackChip({ playing, setPlaying }: { playing: boolean; setPlaying: (v: boolean) => void }) {
  return (
    <Popover>
      <PopoverTrigger className="btn btn-sm btn-ghost stack-chip">
        <Boxes aria-hidden="true" />
        <span>Built with UI SDK + shadcn</span>
      </PopoverTrigger>
      <PopoverContent sideOffset={8} align="end" collisionPadding={12}>
        <div className="px-4 pt-4 pb-3 border-b border-[color:var(--border)]">
          <PopoverTitle className="m-0 text-[16px] font-[700]">Vercel UI SDK primitives on this page</PopoverTitle>
          <PopoverDescription className="m-0 mt-1 text-[13px] text-[color:var(--muted-foreground)]">
            <code className="font-mono">@ui-sdk/react 0.1.0-beta.24</code> behaviour, shadcn-style tokens. Every control here is a real accessible primitive.
          </PopoverDescription>
        </div>
        <ul className="m-0 p-2 list-none grid sm:grid-cols-2 gap-x-1">
          {PRIMS.map(([n, entry, how]) => (
            <li key={n} className="flex items-start gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[color:var(--accent)]">
              <span className="dot mt-[7px]" style={{ background: "var(--good)" }} />
              <span className="min-w-0">
                <span className="block text-[14px] font-[620]">{n} <code className="font-mono text-[11.5px] font-[500] text-[color:var(--muted-foreground)]">@ui-sdk/react/{entry}</code></span>
                <span className="block text-[12.5px] text-[color:var(--muted-foreground)]">{how}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3 px-4 py-3 border-t border-[color:var(--border)]">
          <label className="flex items-center gap-2.5 text-[14px] font-[560] cursor-pointer">
            <Switch checked={playing} onCheckedChange={(v) => setPlaying(v)}>
              <SwitchThumb />
            </Switch>
            Try it: animate demos
          </label>
          <span className="flex-1" />
          <PopoverClose className="btn btn-sm">Done</PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function PerfButton({ ctl }: { ctl: Ctl }) {
  return (
    <DialogTrigger controller={ctl} className="btn btn-ghost btn-sm perf-btn">
      <BookOpen aria-hidden="true" />
      <span>Mobile Perf · 26</span>
    </DialogTrigger>
  )
}
