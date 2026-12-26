import { useRef } from 'react'
import { heroBySlug, heroes, MODES, type Mode } from '@/features/heroes'
import { mapScene, MapPicker } from '@/features/maps'
import { Summon, Vortex } from '@/shared/components/nexus'
import { cssVars } from '@/shared/utils/cssVars'
import { useDraft } from '../hooks/useDraft'
import { useDropPanel } from '../hooks/useDropPanel'
import { useFocusReturn } from '../hooks/useFocusReturn'
import { useSearchShortcut } from '../hooks/useSearchShortcut'
import { isOwnPick, stepLabel, stepTone } from '../utils/draftOrder'
import { REQUIRED_ROLE_LABELS } from '../utils/engine'
import { stepTransition } from '../utils/stepTransition'
import DraftDock from './DraftDock'
import HeroPicker from './HeroPicker'
import Initiative from './Initiative'
import Legend from './Legend'
import NewDraftButton from './NewDraftButton'
import RoleSeals from './RoleSeals'
import ScoreDetail from './ScoreDetail'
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
    started,
    restart,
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
    preview,
    setPreview,
    narrow,
    current,
    brought,
    slots,
    suggestions,
    put,
    apply,
    closePicker,
  } = useDraft()

  const pickerOpen = stage === 'draft' && (step !== undefined || target !== null)
  /** On a phone the picker covers the page. */
  const covered = narrow && pickerOpen
  const title = useRef<HTMLHeadingElement>(null)
  useFocusReturn(covered)
  const scorePanel = useDropPanel('score-detail')
  // The map step already shows its field; the initiative has none.
  useSearchShortcut(() => {
    if (stage !== 'draft') return
    // Pressed again, it closes the picker.
    if (pickerOpen) return closePicker()
    // In ranked the picker of the turn to play; none once the draft is over.
    if (ranked) return void (order.now >= 0 && startDrafting())
    openSlot(Math.max(team.indexOf(''), 0))
  })

  // In ranked a confirmed hero is locked: only the next pick and the intents get advice.
  const bubbles = suggestions.map((s, i) => (order.confirmed.includes(team[i]) && ranked ? [] : s))

  const editInitiative = () => stepTransition(() => order.setFirst(null))

  const startOver = () =>
    stepTransition(() => {
      restart()
      window.scrollTo(0, 0)
      // The button leaves with the draft it cleared.
      title.current?.focus()
    })
  // Turns played in ranked stay behind Quick Match: they are cleared too.
  const newDraft = started && <NewDraftButton confirm={order.now > 0} onRestart={startOver} />

  const scoreDetail = current && <ScoreDetail team={current} panel={scorePanel} compact={narrow} />
  const legend = <Legend mode={mode} compact={narrow} />
  /** An empty Quick Match page says how to start; the ranked steps have their own titles. */
  const intro = !ranked && !current && (
    <p className="intro">Cliquez sur un emplacement pour choisir votre premier héros.</p>
  )

  return (
    <div
      className={`app${pickerOpen ? ' picker-open' : ''}${stage === 'initiative' ? ' at-initiative' : ''}`}
      style={activeMap ? cssVars({ '--art': `url(${mapScene(activeMap)})` }) : undefined}
    >
      {/* The chosen map becomes the place: its tile grows into it (stepTransition). */}
      {activeMap && <div className={`scene${stage === 'draft' ? ' dim' : ''}`} data-land="map" />}
      <main inert={covered}>
        <header>
          <h1 ref={title} tabIndex={-1}>
            Nexus Draft
          </h1>
          {!narrow && newDraft}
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
                <div className="status">
                  <RoleSeals missing={current?.missing_roles ?? REQUIRED_ROLE_LABELS} />
                  <span className="divider" aria-hidden="true" />
                  <WaveSeal count={current?.waveclear ?? 0} />
                  {/* On a phone the score joins the sticky status bar; the graph shows it at its centre. */}
                  {narrow ? scoreDetail : legend}
                </div>
                {narrow && intro}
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
                  <div className="graph">
                    {intro}
                    {scoreDetail}
                    <TeamGraph
                      slots={slots}
                      intents={intents}
                      mode={mode}
                      map={activeMap}
                      score={current?.score ?? null}
                      scoreProps={scorePanel.areaProps}
                      links={current?.links ?? []}
                      brought={brought}
                      suggestions={bubbles}
                      preview={preview}
                      onPreview={setPreview}
                      onApply={apply}
                      onOpen={openSlot}
                    />
                  </div>
                )}
              </div>
              {narrow && (
                <div className="foot">
                  {/* Once the draft is over the dock offers it. */}
                  {!(ranked && order.now < 0) && newDraft}
                  {legend}
                </div>
              )}
              {ranked && (
                <DraftDock
                  steps={order.steps}
                  now={order.now}
                  intent={heroBySlug[intents[0]] ?? null}
                  onPlay={startDrafting}
                  onConfirm={play}
                  onUndo={undo}
                  onRestart={startOver}
                  compact={narrow}
                />
              )}
            </>
          )}
        </div>
      </main>

      {pickerOpen && (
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
          modal={narrow}
          onPreview={(c) => setPreview(c && target !== null ? { slot: target, candidate: c } : null)}
          onPick={(slug) => (step ? play(slug) : target !== null && put(target, slug))}
          onRemove={() => target !== null && put(target, '')}
          onClose={closePicker}
        />
      )}
    </div>
  )
}
