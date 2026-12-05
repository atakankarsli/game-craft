# Game Craft Atlas

65 high-craft game-dev terms in 8 categories, each with its own live canvas demo, built with
`@ui-sdk/react` (Vercel UI SDK) primitives styled with shadcn-style tokens. Ships as one self-contained HTML file.

```bash
npm install
npm run typecheck        # tsc --noEmit
npm run build            # tsc + vite build → dist/index.html (single file, fonts inlined)
cp dist/index.html ../Logs/agent/game-craft-showcase/index.html
node scripts/verify.mjs  # headless Chrome: 65 demos, interactions, themes, 1280/728/390, file:// + HTTP
```

- `src/content/terms.ts` – the 65 terms (hook, reads/fails, symptoms, Unity + Three.js recipes, agent prompt, check)
- `src/demos/*.ts` – one hand-written canvas demo per term, 480×300 virtual stage; `runner.ts` drives all of them from one RAF loop and pauses off-screen canvases
- `src/components/` – cards, cheat sheet, lab dialog, ⌘K palette, brief builder, UI SDK inspector
