import { toast } from "@ui-sdk/react/toast"
import { CAT } from "./content/categories"
import type { Term } from "./content/terms"

export async function copyText(text: string, title: string, description?: string) {
  let ok = false
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      ok = true
    }
  } catch {
    ok = false
  }
  if (!ok) {
    try {
      const ta = document.createElement("textarea")
      ta.value = text
      ta.setAttribute("readonly", "")
      ta.style.position = "fixed"
      ta.style.opacity = "0"
      document.body.appendChild(ta)
      ta.select()
      ok = document.execCommand("copy")
      ta.remove()
    } catch {
      ok = false
    }
  }
  if (ok) toast.success(title, { description })
  else toast.error("Copy blocked by the browser", { description: "Select the text and copy it manually." })
}

export function termPrompt(t: Term) {
  return `${t.name} (${CAT[t.cat].name})\n${t.prompt}\nReads as: ${t.reads}. Never: ${t.fails}.\nCheck: ${t.check}`
}

export function buildBrief(terms: Term[]) {
  if (!terms.length) return ""
  const lines: string[] = []
  lines.push(`# Craft brief · ${terms.length} technique${terms.length > 1 ? "s" : ""}`)
  lines.push("")
  lines.push("Apply these in order. Prove each one with its check (a number, a capture or a frame time), not a description.")
  lines.push("")
  terms.forEach((t, i) => {
    lines.push(`${i + 1}. ${t.name} — ${CAT[t.cat].name}`)
    lines.push(`   Do: ${t.prompt}`)
    lines.push(`   Reads as: ${t.reads}`)
    lines.push(`   Never: ${t.fails}`)
    lines.push(`   Unity: ${t.unity}`)
    lines.push(`   Three.js: ${t.three}`)
    lines.push(`   Check: ${t.check}`)
    lines.push("")
  })
  lines.push("Taste: matte, warm, saturated, painted not flat; weighted motion (anticipation, ease, overshoot, settle); one wanted effect beats five.")
  lines.push("Hand-in: capture beside the target, the measured number for every check above, and what you could not verify.")
  return lines.join("\n")
}
