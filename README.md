# Nexus Draft

Team helper: pick a game mode and up to 5 heroes, get swaps that raise the team's synergy score.

> **Personal, non-commercial project.** Nexus Draft is an independent personal project and is not affiliated with or endorsed by Blizzard Entertainment or Icy Veins. Third-party assets and data remain the property of their respective rights holders and are **not covered by the project's license**. Their inclusion grants no reuse rights; commercial use requires the relevant rights holder's permission. See [NOTICE](NOTICE).

Live: https://nexus-draft.jergauth.fr/ (deployed by `.github/workflows/pages.yml` on every push to `master`).

## Link to a draft

The address follows the draft, so reloading, bookmarking or sharing it brings it back:

`/?mode=ranked&map=cursed-hollow&first=us&draft=yrel.mei.hogger.chen.johanna.illidan`

- `mode=ranked`: Ranked; Quick Match otherwise.
- `map`: map slug (`frontend/src/features/maps/api/maps.ts`).
- `first`: who has the initiative, `us` or `them`. Needed by `draft`.
- `draft`: the bans and picks of both teams, in the order of the 16 turns; nothing between two dots for a skipped turn.
- `team`: your 5 slots, intents included; only needed when the picks don't tell it.

Heroes are slugs (file names of `data/heroes/`). Unknown or repeated values are ignored.

## Scoring

- Team score = synergy points + tier points + role points + map points + matchup points, for the chosen mode (Quick Match by default). Every mode runs the same rules; only the map, picked first in Ranked, and the enemy picks change the result.
- Synergy: 1 point per direction a hero's guide lists a teammate as a synergy (mutual pair = 2).
- Tier: best tier in the chosen mode across the hero's roles, S=+2, A=+1, B=0, C=-1, D=-2 (unranked = 0).
- Map: +2 for a hero its guide rates stronger on the chosen map, -2 weaker, 0 otherwise or when the map is unknown (Quick Match).
- Swap gain: team score with the candidate minus with the replaced hero; shown only if > 0, top 3 per slot. In Ranked, heroes banned or picked by the enemy are never suggested. A hero placed before its turn is an intent: it counts in the score, and leaves the team if it gets banned or picked.
- Matchup (Ranked): +2 per enemy pick a hero counters, -2 per enemy pick that counters it, from the guides' counter lists. Bans don't count, only picks.
- Ban score (your own ban turns): tier + map points, +2 per confirmed hero of yours it counters, +1 per intent, +1 per direction of synergy with an enemy pick. Top 3 shown with their reason, leaving out your intents and heroes that no longer fit the enemy team. Ties: how many guides list it as a counter.
- Suggestion order: heroes filling a missing role first, aiming for 3 different roles; then strong on the map with a synergy, strong on the map, a synergy on a neutral map, the rest; then by gain.
- Ties: `map_score` (stronger maps − weaker maps), a map-agnostic hint.
- Roles: Icy Veins' well-rounded team = 1 Tank, 1 Offlaner/Bruiser, 1 Ranged Assassin, 1 Healer + 1 flex. Each required role covered (a multi-role hero fills one) is worth 1 point.

## License

Original code, documentation, and content are licensed under [PolyForm Noncommercial License 1.0.0](LICENSE), which permits non-commercial use only. Third-party assets and data are excluded from this license; see [NOTICE](NOTICE) for their respective rights and restrictions.
