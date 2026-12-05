#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   bash scripts/check.sh            # full validate + build + Playwright 65-demo verify
#   bash scripts/check.sh --validate # non-mutating validation only (manifests, skills, sheets, CLI, docs/index.html)
#   bash scripts/check.sh --fast     # validate + build without Playwright run

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
MODE="${1:-full}"

echo "==> 1. Validate root plugin, marketplace resolution, and SKILL.md frontmatter"
node -e '
import fs from "node:fs";
import path from "node:path";

const mp = JSON.parse(fs.readFileSync(".claude-plugin/marketplace.json", "utf8"));
const pl = JSON.parse(fs.readFileSync(".claude-plugin/plugin.json", "utf8"));
if (!Array.isArray(mp.plugins) || mp.plugins.length < 1) throw new Error("marketplace.json missing plugins");
for (const p of mp.plugins) {
  const src = p.source;
  const resolved = src.startsWith("./") ? path.resolve(".", src) : path.resolve(".", mp.metadata?.pluginRoot || ".", src);
  if (!fs.existsSync(resolved)) throw new Error("Marketplace plugin source missing: " + src + " -> " + resolved);
}
if (!Array.isArray(pl.skills) || pl.skills.length < 2) throw new Error("plugin.json must declare both skills");
for (const s of pl.skills) {
  const sm = path.join(s, "SKILL.md");
  if (!fs.existsSync(sm)) throw new Error("Missing " + sm);
  const txt = fs.readFileSync(sm, "utf8");
  const fm = txt.match(/^---\n([\s\S]*?)\n---/);
  if (!fm) throw new Error("Missing YAML frontmatter in " + sm);
  const nameM = fm[1].match(/^name:\s*([a-z0-9-]+)$/m);
  const descM = fm[1].match(/^description:\s*(.+)$/m);
  const expectedName = path.basename(s);
  if (!nameM || nameM[1] !== expectedName) throw new Error(`Frontmatter name mismatch in ${sm}: expected ${expectedName}`);
  if (!descM || descM[1].length > 1024) throw new Error(`Invalid description length in ${sm}`);
  for (const m of txt.matchAll(/references\/[a-zA-Z0-9._-]+/g)) {
    const refPath = path.join(s, m[0]);
    if (!fs.existsSync(refPath)) throw new Error("Broken skill reference: " + refPath);
  }
  for (const m of txt.matchAll(/scripts\/([a-zA-Z0-9._-]+\.mjs)/g)) {
    const scriptPath = path.join(s, "scripts", m[1]);
    if (!fs.existsSync(scriptPath)) throw new Error("Broken skill script: " + scriptPath);
  }
}
if (!fs.existsSync("LICENSE")) throw new Error("Missing LICENSE");
if (!fs.existsSync("README.md")) throw new Error("Missing README.md");
console.log("PASS  marketplace root plugin, plugin.json, LICENSE, README & " + pl.skills.length + " SKILL.md files valid");
'

if command -v claude >/dev/null 2>&1; then
  claude plugin validate . >/dev/null && echo "PASS  claude plugin validate ."
fi

echo "==> 2. Verify skill references match showcase/src/content/terms.ts"
node scripts/sync-skills.mjs --check

echo "==> 3. Smoke-test craft-lookup CLI (text, JSON, error path)"
node skills/game-craft/scripts/craft-lookup.mjs --list | grep -q "dissolve-ember"
node skills/game-craft/scripts/craft-lookup.mjs --symptom "floating" | grep -q "ik-foot-locking"
node skills/game-craft/scripts/craft-lookup.mjs --id hitstop --json | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")); if(!d.sheet || !d.demo) process.exit(1);'
node skills/game-craft/scripts/craft-lookup.mjs --brief hitstop,trauma-shake,magnet-loot | grep -q "Craft Brief (3 techniques)"
if node skills/game-craft/scripts/craft-lookup.mjs --id nonexistent-term >/dev/null 2>&1; then
  echo "FAIL  craft-lookup accepted unknown id"; exit 1
fi
echo "PASS  craft-lookup CLI smoke & error checks"

echo "==> 4. Check 12-frame contact sheet coverage (65/65)"
node -e '
import fs from "node:fs";
import path from "node:path";
const cat = JSON.parse(fs.readFileSync("skills/game-craft/scripts/catalog.json", "utf8"));
const missing = cat.terms.filter((t) => !fs.existsSync(path.join("skills/game-craft/assets/sheets", t.id + ".png")));
if (missing.length) {
  console.error("FAIL  missing " + missing.length + "/65 12-frame contact sheets (e.g. " + missing.slice(0, 5).map((t) => t.id).join(", ") + ")");
  process.exit(1);
}
const totalBytes = cat.terms.reduce((a, t) => a + fs.statSync(path.join("skills/game-craft/assets/sheets", t.id + ".png")).size, 0);
console.log("PASS  65/65 12-frame contact sheets present (" + (totalBytes / 1048576).toFixed(1) + " MB total)");
'

if [[ "$MODE" != "--validate" ]]; then
  echo "==> 5. Build single-file showcase & sync docs/index.html"
  (
    cd showcase
    npx tsc --noEmit
    rm -rf dist
    npm run build
    cp dist/index.html ../docs/index.html
  )
fi

echo "==> 6. Assert zero CSS vh/dvh units in docs/index.html"
node -e '
import fs from "node:fs";
const h = fs.readFileSync("docs/index.html", "utf8");
const styles = [...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n").replace(/url\([^)]*\)/g, "");
const hits = [...styles.matchAll(/\d+(?:\.\d+)?(?:d|s|l)?vh\b/g)].map((m) => m[0]);
if (hits.length) { console.error("FAIL  CSS vh hits:", hits); process.exit(1); }
console.log("PASS  0 CSS vh/dvh units · docs/index.html (" + Math.round(h.length / 1024) + " KB)");
'

if [[ "$MODE" == "full" ]]; then
  echo "==> 7. Run Playwright verification across all 65 live demos + deep-link"
  node showcase/scripts/verify.mjs docs/index.html /tmp/game-craft-verify
fi

echo "==> ALL CHECKS PASSED"
