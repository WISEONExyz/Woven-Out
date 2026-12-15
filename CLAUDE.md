# Woven Out

Read and follow @AGENTS.md: project map, level grammar, tests, performance and content rules, the handheld shell, and the OpenGame deploy rules.

## Start of every session
1. `npm install` (first time), then `npm test`. Everything should pass before you change anything.
2. Read "Status and what's left" in AGENTS.md: it lists what remains and the jam deadline.
3. The creator is AOWISEONE. **Never run `opengame deploy`, `opengame publish` or any jam submission without his clear yes** on the build and the title. Never print, commit or paste API keys or tokens; they live in `.env` (git-ignored).

## Ground rules
- 60 fps on an average laptop and phone beats visuals. Run `npm run test:perf` after rendering changes.
- After any level edit: `npm run test:reach` (with and without `NODASH=1`).
- Keep saves compatible (`localStorage` key `trenches-save`; new fields need defaults in `main.js`).
- In-game wording: "lost artworks", "Gallery", "coins". No crypto words at all in anything players see or hear (wording map in AGENTS.md, Content rules). Title: "Woven Out".
- Colours come from the palette variables at the top of `index.html`; menus use container units (`cqw/cqh`, `@container`), not `vw/vh`.
- When you add a feature, add or update a test in `tests/` and document it in AGENTS.md.
