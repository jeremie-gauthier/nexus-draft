import { heroes, MODES, type Mode } from '@/features/heroes'
import { MapBanner, MapPicker } from '@/features/maps'
import { Summon, Vortex } from '@/shared/components/nexus'
import { useDraft } from '../hooks/useDraft'
import { REQUIRED_ROLE_LABELS } from '../utils/engine'
import HeroPicker from './HeroPicker'
import RoleSeals from './RoleSeals'
import TeamGraph from './TeamGraph'
import TeamList from './TeamList'
import WaveSeal from './WaveSeal'
import './DraftPage.css'

export default function DraftPage() {
  const {
    mode,
    setMode,
    map,
    setMap,
    ranked,
    choosingMap,
    activeMap,
    team,
    pickerSlot,
    setPickerSlot,
    preview,
    setPreview,
    narrow,
    current,
    heroBySlug,
    slots,
    suggestions,
    put,
    closePicker,
  } = useDraft()

  return (
    <div className={pickerSlot === null || choosingMap ? 'app' : 'app picker-open'}>
      <main>
        <header>
          <h1>Nexus Draft</h1>
          <div className="modes" role="group" aria-label="Mode de jeu">
            {Object.entries(MODES).map(([m, label]) => (
              <button key={m} aria-pressed={m === mode} onClick={() => setMode(m as Mode)}>
                {/* The chosen mode holds a Nexus vortex; gradients come from the team view's NexusDefs. */}
                <svg className="vx" viewBox="-60 -60 120 120" aria-hidden="true">
                  <Vortex at={[0, 0]} r={60} />
                  {m === mode && <Summon at={[0, 0]} r={20} />}
                </svg>
                {label}
              </button>
            ))}
          </div>
        </header>

        {choosingMap ? (
          <MapPicker onPick={setMap} />
        ) : (
          <>
            {ranked && map && <MapBanner slug={map} onPick={setMap} />}
            <p className="status">
              <RoleSeals missing={current?.missing_roles ?? REQUIRED_ROLE_LABELS} />
              <span className="divider" aria-hidden="true" />
              <WaveSeal count={current?.waveclear ?? 0} />
              {/* On a phone the score joins the sticky status bar; the graph shows it at its centre. */}
              {narrow && current && (
                <span className="score">
                  <span aria-hidden="true">score</span>
                  <span className="sr-only">score d'équipe</span>
                  <strong>{current.score}</strong>
                </span>
              )}
            </p>

            {narrow ? (
              <TeamList
                slots={slots}
                mode={mode}
                map={activeMap}
                links={current?.links ?? []}
                suggestions={suggestions}
                heroBySlug={heroBySlug}
                onApply={put}
                onOpen={setPickerSlot}
                onRemove={(slot) => put(slot, '')}
              />
            ) : (
              <TeamGraph
                slots={slots}
                mode={mode}
                map={activeMap}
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
            )}
          </>
        )}
      </main>

      {pickerSlot !== null && !choosingMap && (
        <HeroPicker
          team={team}
          replacing={slots[pickerSlot]}
          mode={mode}
          map={activeMap}
          heroes={heroes}
          recommended={suggestions[pickerSlot]}
          onPreview={(c) => setPreview(c && { slot: pickerSlot, candidate: c })}
          onPick={(slug) => put(pickerSlot, slug)}
          onClose={closePicker}
        />
      )}
    </div>
  )
}
