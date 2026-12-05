import { memo } from "react"
import { Button } from "@ui-sdk/react/button"
import { DialogTrigger } from "@ui-sdk/react/dialog"
import { Toggle } from "@ui-sdk/react/toggle"
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip"
import { ChevronRight, ClipboardCopy, Eye, Maximize2, Pin } from "lucide-react"
import { CAT, type Category } from "../content/categories"
import type { Term } from "../content/terms"
import { copyText, termPrompt } from "../lib"
import { DemoStage } from "./DemoStage"

type LabCtl = Parameters<typeof DialogTrigger>[0]["controller"]

export function CatPill({ cat }: { cat: Category }) {
  return (
    <span className="cat-pill">
      <span className="dot" style={{ background: cat.color }} />
      {cat.short}
    </span>
  )
}

export function PinToggle({ pinned, onPin, name }: { pinned: boolean; onPin: (v: boolean) => void; name: string }) {
  return (
    <Tooltip delay={350}>
      <TooltipTrigger
        render={<Toggle className="pin" pressed={pinned} onPressedChange={onPin} aria-label={`Pin ${name} to brief`} />}
      >
        <Pin aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {pinned ? "Pinned to your brief" : "Pin to brief"}
      </TooltipContent>
    </Tooltip>
  )
}

export function ReadsFails({ t }: { t: Term }) {
  return (
    <div className="rf">
      <div className="reads">
        <span className="k">Reads as</span>
        {t.reads}
      </div>
      <div className="fails">
        <span className="k">Fails as</span>
        {t.fails}
      </div>
    </div>
  )
}

export const TermCard = memo(function TermCard({
  t, pinned, onPin, lab,
}: { t: Term; pinned: boolean; onPin: (id: string, v: boolean) => void; lab: LabCtl }) {
  const cat = CAT[t.cat]
  return (
    <article className="term-card" id={`term-${t.id}`} data-term={t.id} style={{ ["--tab-color" as string]: cat.color }}>
      <div className="flex items-center gap-2.5">
        <span className="term-num">{String(t.n).padStart(2, "0")}</span>
        <CatPill cat={cat} />
        <span className="flex-1" />
        <PinToggle pinned={pinned} onPin={(v) => onPin(t.id, v)} name={t.name} />
      </div>
      <div>
        <h3 className="term-title">{t.name}</h3>
        <p className="alias">{t.alias}</p>
      </div>
      <p className="hook">{t.hook}</p>
      <DemoStage id={t.id} title={t.name} />
      <p className="watch">
        <Eye aria-hidden="true" />
        <span>
          <b className="font-semibold text-[color:var(--foreground)]">Watch: </b>
          {t.watch}
        </span>
      </p>
      <ReadsFails t={t} />
      <div className="card-foot">
        <DialogTrigger controller={lab} payload={t.id} className="btn btn-sm">
          <Maximize2 aria-hidden="true" />
          Expand lab
        </DialogTrigger>
        <Button className="btn btn-sm btn-ghost" onClick={() => copyText(termPrompt(t), "Prompt copied", t.name)}>
          <ClipboardCopy aria-hidden="true" />
          Copy prompt
        </Button>
      </div>
    </article>
  )
})

export function CheatSheet({ groups, lab }: { groups: { cat: Category; terms: Term[] }[]; lab: LabCtl }) {
  return (
    <div className="flex flex-col gap-5">
      {groups.map(({ cat, terms }) => (
        <section key={cat.id} className="sheet-group" aria-labelledby={`sheet-${cat.id}`}>
          <div className="sheet-head">
            <span className="dot" style={{ background: cat.color }} />
            <h3 id={`sheet-${cat.id}`} className="m-0 text-[15px] font-[680]">{cat.name}</h3>
            <span className="term-num">{terms.length}</span>
            <span className="flex-1" />
            <span className="hidden sm:inline text-[13px] text-[color:var(--muted-foreground)]">{cat.blurb}</span>
          </div>
          <div className="sheet-cols" aria-hidden="true">
            <span>#</span><span>Term</span><span>In plain words</span><span>Reads as</span><span>Fails as</span><span />
          </div>
          {terms.map((t) => (
            <DialogTrigger key={t.id} controller={lab} payload={t.id} className="sheet-row" data-term-row={t.id}>
              <span className="term-num pt-0.5">{String(t.n).padStart(2, "0")}</span>
              <span>
                <span className="nm">{t.name}</span>
                <span className="al">{t.alias}</span>
              </span>
              <span className="hk">{t.hook.split(". ")[0].replace(/\.$/, "")}.</span>
              <span className="rd">{t.reads}</span>
              <span className="fl">{t.fails}</span>
              <ChevronRight className="go" size={18} aria-hidden="true" />
            </DialogTrigger>
          ))}
        </section>
      ))}
    </div>
  )
}
