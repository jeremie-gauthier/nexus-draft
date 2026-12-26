# Nexus Draft

## Commands

Run npm commands from `frontend/` with Node 22 (the CI version).

```sh
npm ci
npm run dev        # http://localhost:5173
npm run check      # tsc -b -> oxlint --deny-warnings -> oxfmt --check -> vitest run
npx vitest run src/features/draft/utils/engine.test.ts  # focused test file
npm run build      # tsc -b && vite build -> dist/
npm run fmt        # format frontend; dist/ and the generated heroes/api/hots.json are ignored
```

The pre-commit hook runs `npm run check` when frontend files are staged. `npm ci` / `npm install` activates `.githooks/pre-commit` through `prepare`.

## Architecture and data

- `src/app/main.tsx` mounts `app/App.tsx` in `StrictMode`; clean up audio and animation effects. `App` composes `DraftPage`; `features/draft/hooks/useDraft.ts` owns team/mode/picker state and switches between SVG `TeamGraph` and mobile `TeamList` at 640px.
- Keep scoring and recommendations in `src/features/draft/utils/engine.ts`; `features/draft/api/recommendations.ts` creates the engine from `features/heroes/api/hots.ts`.
- Never hand-edit `src/features/heroes/api/hots.json`. After changes to root `data/heroes/`, `data/tier-lists.json`, or `frontend/public/voices/`, run `npm run build-data`. `scripts/build-data.ts` regenerates it and derives `Hero.audio` from MP3 presence: the voices are gitignored, so the committed file must be generated without them, as CI does.
- Features expose their public API through `features/<name>/index.ts`. Cross-feature imports must use that entry point; `shared/` and features must never import `app/`.
- Use `src/features/heroes/utils/assets.ts` for portrait, role, and voice URLs, and `src/features/maps/utils/assets.ts` for map art (`public/maps/`). The site is served at the root of nexus-draft.jergauth.fr (GitHub Pages custom domain); `roleKey()` also maps Offlaner to `bruiser`.

## Test and repository quirks

- Vitest uses Node, with no jsdom or Testing Library installed. Existing component tests use `react-dom/server`; DOM and audio interaction tests need explicit mocks/setup.
- Pushes to `master` deploy through `.github/workflows/pages.yml`: `npm ci` -> `npm run check` -> `npm run build` -> GitHub Pages. `dist/` is ignored.
- `.env`, `data/quotes/`, `frontend/public/voices/`, and `scripts/clone_voices.py` are intentionally gitignored local secrets/scrapes; do not commit them or rely on them in CI.
