import { Activity } from 'react'
import { heroBySlug, heroes, MODES, type Mode } from '@/features/heroes'
import { mapArt, MapPicker } from '@/features/maps'
import { Summon, Vortex } from '@/shared/components/nexus'
import { cssVars } from '@/shared/utils/cssVars'
import { useDraft } from '../hooks/useDraft'
import { isOwnPick, stepLabel, stepTone } from '../utils/draftOrder'
import { REQUIRED_ROLE_LABELS } from '../utils/engine'
import { stepTransition } from '../utils/stepTransition'
import DraftDock from './DraftDock'
import HeroPicker from './HeroPicker'
import Initiative from './Initiative'
import RoleSeals from './RoleSeals'
import TeamGraph from './TeamGraph'
import TeamList from './TeamList'
import WaveSeal from './WaveSeal'
import WizardTrail from './WizardTrail'
import './DraftPage.css'
import './stepTransition.css'

export default function DraftPage() {
  const {
    mode,
    setMode,
    map,
    pickMap,
    editMap,
    ranked,
    stage,
    activeMap,
    team,
    taken,
    enemy,
    order,
    step,
    startDrafting,
    play,
    undo,
    target,
    intents,
    bans,
    openSlot,
    previewRef,
    setPreview,
    narrow,
    current,
    slots,
    suggestions,
    put,
    apply,
    closePicker,
  } = useDraft()

  const pickerOpen = stage === 'draft' && (step !== undefined || target !== null)

  // In ranked a confirmed hero is locked: only the next pick and the intents get advice.
  const bubbles = suggestions.map((s, i) => (order.confirmed.includes(team[i]) && ranked ? [] : s))

  const editInitiative = () => stepTransition(() => order.setFirst(null))

  return (
    <div
      className={`app${pickerOpen ? ' picker-open' : ''}${stage === 'initiative' ? ' at-initiative' : ''}`}
      style={activeMap ? cssVars({ '--art': `url(${mapArt(activeMap)})` }) : undefined}
    >
      {/* The chosen map becomes the place: its tile grows into it (stepTransition). */}
      {activeMap && <div className={`scene${stage === 'draft' ? ' dim' : ''}`} data-land="map" />}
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

        {ranked && (
          <WizardTrail
            stage={stage}
            map={map}
            first={order.first}
            now={order.now}
            turns={order.steps}
            onEditMap={() => stepTransition(editMap)}
            onEditInitiative={editInitiative}
          />
        )}

        <div className="stage">
          {stage === 'map' && (
            <MapPicker
              current={map ?? undefined}
              onPick={(slug, tile) => stepTransition(() => pickMap(slug), { picked: tile, land: 'map' })}
            />
          )}
          {stage === 'initiative' && (
            <Initiative
              onChoose={(first, side) =>
                stepTransition(() => order.setFirst(first), { picked: side, land: 'initiative' })
              }
            />
          )}
          {stage === 'draft' && (
            <>
              <div className="board">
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
                    intents={intents}
                    confirming={ranked && isOwnPick(order.steps[order.now])}
                    onConfirm={(slug) => play(slug)}
                    mode={mode}
                    map={activeMap}
                    links={current?.links ?? []}
                    suggestions={bubbles}
                    onApply={apply}
                    onOpen={openSlot}
                    onRemove={(slot) => put(slot, '')}
                  />
                ) : (
                  <TeamGraph
                    ref={previewRef}
                    slots={slots}
                    intents={intents}
                    mode={mode}
                    map={activeMap}
                    score={current?.score ?? null}
                    links={current?.links ?? []}
                    suggestions={bubbles}
                    onApply={apply}
                    onOpen={openSlot}
                    onRemove={(slot) => put(slot, '')}
                  />
                )}
              </div>
              {ranked && (
                <DraftDock
                  steps={order.steps}
                  now={order.now}
                  intent={heroBySlug[intents[0]] ?? null}
                  onPlay={startDrafting}
                  onConfirm={play}
                  onUndo={undo}
                  compact={narrow}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/*
        Kept rendered while closed: React prepares it in the background, and opening it only has to show it.
        shortcut: a click that beats that preparation renders the whole list at once, split it if such clicks prove slow.
      */}
      <Activity mode={pickerOpen ? 'visible' : 'hidden'}>
        <HeroPicker
          turn={
            step && {
              label: `${stepLabel(step)} · ${order.now + 1}/${order.steps.length}`,
              tone: stepTone(step),
            }
          }
          team={team}
          enemy={enemy}
          intents={step ? intents : []}
          replacing={target === null ? null : slots[target]}
          mode={mode}
          map={activeMap}
          heroes={heroes.filter((h) => !taken.includes(h.slug))}
          recommended={target === null ? [] : suggestions[target]}
          bans={bans}
          onPreview={(c) => setPreview(c && target !== null ? { slot: target, candidate: c } : null)}
          onPick={(slug) => (step ? play(slug) : target !== null && put(target, slug))}
          onClose={closePicker}
        />
      </Activity>
    </div>
  )
}
