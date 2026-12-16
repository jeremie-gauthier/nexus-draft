import { useMemo, useState } from 'react'
import { engine, heroes } from './data'
import { MODES, TEAM_SIZE, type Mode } from './model'
import { roleIcon } from './heroAssets'
import HeroPicker from './HeroPicker'
import TeamGraph, { type Preview } from './TeamGraph'

export default function App() {
  const [mode, setMode] = useState<Mode>('quick_match')
  const [team, setTeam] = useState<string[]>(Array(TEAM_SIZE).fill(''))
  const [pickerSlot, setPickerSlot] = useState<number | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)

  const teamKey = team.filter(Boolean).join(',')
  // Memoized: hovering re-renders often, the team rarely changes.
  const current = useMemo(() => (teamKey ? engine.recommend(teamKey.split(','), mode) : null), [teamKey, mode])
  const heroBySlug = Object.fromEntries(heroes.map((h) => [h.slug, h]))
  const slots = team.map((slug) => heroBySlug[slug] ?? null)
  // Bubbles: the engine suggests one empty slot (the first one) plus each picked hero.
  const firstEmpty = team.indexOf('')
  const suggestions = team.map(
    (slug, i) =>
      current?.swaps.find((s) => (slug ? s.replace === slug : i === firstEmpty && s.replace === null))?.candidates ??
      [],
  )

  const put = (slot: number, slug: string) => {
    setTeam((t) => t.map((s, j) => (j === slot ? slug : s)))
    setPreview(null)
    setPickerSlot(null)
  }
  const closePicker = () => {
    setPickerSlot(null)
    setPreview(null)
  }

  return (
    <div className={pickerSlot === null ? 'app' : 'app picker-open'}>
      <main>
        <header>
          <h1>Nexus Draft</h1>
          <div className="modes" role="group" aria-label="Mode de jeu">
            {Object.entries(MODES).map(([m, label]) => (
              <button key={m} aria-pressed={m === mode} onClick={() => setMode(m as Mode)}>
                {label}
              </button>
            ))}
          </div>
        </header>

        <p className="status">
          {current && current.missing_roles.length > 0 && (
            <span className="missing" role="group" aria-label="Rôles manquants">
              {current.missing_roles.map((r) => (
                // The PNG is used as a mask so the icon takes the danger colour.
                <span
                  key={r}
                  className="role-mask"
                  role="img"
                  aria-label={r}
                  title={r}
                  style={{ maskImage: `url(${roleIcon(r)})` }}
                />
              ))}
            </span>
          )}
        </p>

        <TeamGraph
          slots={slots}
          mode={mode}
          score={current?.score ?? null}
          links={current?.links ?? []}
          suggestions={suggestions}
          preview={preview}
          heroBySlug={heroBySlug}
          onPreview={setPreview}
          onApply={put}
          onOpen={setPickerSlot}
          onRemove={(slot) => put(slot, '')}
        />
      </main>

      {pickerSlot !== null && (
        <HeroPicker
          team={team}
          replacing={slots[pickerSlot]}
          mode={mode}
          heroes={heroes}
          recommended={suggestions[pickerSlot]}
          onPreview={(c) => setPreview(c && { slot: pickerSlot, candidate: c })}
          onPick={(slug) => put(pickerSlot, slug)}
          onRemove={() => put(pickerSlot, '')}
          onClose={closePicker}
        />
      )}
    </div>
  )
}
