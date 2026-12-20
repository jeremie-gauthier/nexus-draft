# Nexus Draft

Team helper: pick a game mode and up to 5 heroes, get swaps that raise the team's synergy score.

> **Personal, non-commercial project.** Nexus Draft is an independent personal project and is not affiliated with or endorsed by Blizzard Entertainment or Icy Veins. Third-party assets and data remain the property of their respective rights holders and are **not covered by the project's license**. Their inclusion grants no reuse rights; commercial use requires the relevant rights holder's permission. See [NOTICE](NOTICE).

- `data/heroes/*.json`: one file per hero, scraped from icy-veins.
- `data/tier-lists.json`: icy-veins tier lists (general, master, aram, quick-match), one row per hero/mode/role.
- `frontend/`: the whole app, static (React + Vite, no server). The team is a graph: click a slot to open the hero picker, hover a suggestion bubble or a hero to preview it, click to apply.
  - `src/data/hots.json`: heroes, tier ranks and synergies, generated from `data/` by `scripts/build-data.ts`.
  - `src/engine.ts`: scoring and recommendations, runs in the browser (tests: `src/engine.test.ts`).
- `frontend/public/heroes/`, `frontend/public/roles/`: hero portraits (Icy Veins) and in-game role icons (Blizzard). All rights remain with their respective owners; see [NOTICE](NOTICE).

Live: https://jeremie-gauthier.github.io/nexus-draft/ (deployed by `.github/workflows/pages.yml` on every push to `master`).

## Run

```sh
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## Code hygiene (OX stack)

```sh
npm run check    # typecheck + oxlint (warnings fail) + oxfmt --check + tests
npm run fmt      # format with oxfmt (.oxfmtrc.json)
npm run lint     # oxlint (.oxlintrc.json)
npm test         # vitest
```

## Update the data

After a new scrape into `data/heroes/` and `data/tier-lists.json`:

```sh
cd frontend
npm run build-data
```

## Scoring

- Team score = synergy points + tier points + role points, for the chosen mode (Quick Match by default).
- Synergy: 1 point per direction a hero's guide lists a teammate as a synergy (mutual pair = 2).
- Tier: best tier in the chosen mode across the hero's roles, S=+2, A=+1, B=0, C=-1, D=-2 (unranked = 0).
- Swap gain: team score with the candidate minus with the replaced hero; shown only if > 0 and the candidate has a synergy with a teammate, top 3 per slot.
- Ties: `map_score` (stronger maps − weaker maps), since the map is unknown in Quick Match.
- Roles: Icy Veins' well-rounded team = 1 Tank, 1 Offlaner/Bruiser, 1 Ranged Assassin, 1 Healer + 1 flex. Each required role covered (a multi-role hero fills one) is worth 3 points in Master, 0 in ARAM (heroes are imposed), 1 in other modes.

## License

Original code, documentation, and content are licensed under [PolyForm Noncommercial License 1.0.0](LICENSE), which permits non-commercial use only. Third-party assets and data are excluded from this license; see [NOTICE](NOTICE) for their respective rights and restrictions.
