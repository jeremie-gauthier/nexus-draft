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

- Team score = synergy points + tier points + role points + map points + waveclear points + double Healer penalty + matchup points, for the chosen mode (Quick Match by default). Every mode runs the same rules; the mode sets the tier list and the role points, and only Ranked has a map, picked first, and enemy picks.
- Synergy: 1 point per direction a hero's guide lists a teammate as a synergy (mutual pair = 2).
- Tier: best tier in the chosen mode across the hero's roles, S=+2, A=+1, B=0, C=-1, D=-2 (unranked = 0).
- Map: +1 for a hero its guide rates stronger on the chosen map, -1 weaker, 0 otherwise or when the map is unknown (Quick Match).
- Waveclear: 1 point per hero its guide rates good at clearing waves, up to 2.
- Double Healer: -3 for two or more heroes whose main role is Healer on a 3-lane map, 0 otherwise or when the map is unknown (Quick Match).
- Swap gain: team score with the candidate minus with the replaced hero (or the empty slot); shown only if > 0 and the team keeps within the role caps, top 3 per slot. In Ranked, heroes banned or picked by the enemy are never suggested. A hero placed before its turn is an intent: it counts in the score, and leaves the team if it gets banned or picked.
- Matchup (Ranked): +2 per enemy pick a hero counters, -2 per enemy pick that counters it, from the guides' counter lists. Bans don't count, only picks.
- Ban score (your own ban turns): tier + map points, +2 per confirmed hero of yours it counters, +1 per intent, +1 per direction of synergy with an enemy pick. Top 3 shown with their reason, leaving out your intents and heroes that no longer fit the enemy team's role caps, and never both halves of Cho'gall. Ties: how many guides list it as a counter, then `map_score`, then name.
- Suggestion order: heroes adding role points first, one per main role; then the best of other main roles, one each; then the best left. Each step goes by gain.
- Ties: synergy gain, then `map_score` (stronger maps − weaker maps), a map-agnostic hint, then name.
- Roles: Icy Veins' well-rounded team = 1 Tank, 1 Offlaner/Bruiser, 1 Ranged Assassin, 1 Healer + 1 flex. Each required role covered (a multi-role hero fills one) is worth 2 points in Ranked, 3 for the Healer; 1 in Quick Match, 2 for the Healer.
- Role caps, by main role: at most 1 Tank, 1 Melee Assassin and 1 Support, 2 of any other role, and only one role doubled. Offlaner and Bruiser count as one role.

## License

Original code, documentation, and content are licensed under [PolyForm Noncommercial License 1.0.0](LICENSE), which permits non-commercial use only. Third-party assets and data are excluded from this license; see [NOTICE](NOTICE) for their respective rights and restrictions.
