import { Suspense, lazy, useLayoutEffect, useRef, useState } from 'react'
import ClueList from './ClueList'
import { AI_IDEA, scoreParts, title } from './clues'
import type { Clue, Place, SearchResult, Status } from './types'

const MapView = lazy(() => import('./MapView'))

const ICON: Record<Status, string> = { match: '✓', conflict: '✕', unknown: '?' }
const WORD: Record<Status, string> = { match: 'Fits', conflict: 'Does not fit', unknown: 'Unknown' }
const ORDER: Status[] = ['match', 'conflict', 'unknown']

/** The reasons to show for a place. Notes are left out because they never affect the score. */
function reasons(place: Place, clues: Clue[]) {
  return place.evidence
    .flatMap((e) => {
      const clue = clues.find((c) => c.id === e.clue_id)
      if (e.clue_id === AI_IDEA) return [{ ...e, heading: 'AI idea' }]
      return clue && clue.type !== 'note' ? [{ ...e, heading: title(clue) }] : []
    })
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.points - a.points)
}

export default function ResultsStep(props: {
  story: string
  clues: Clue[]
  result: SearchResult | null
  moved: Map<string, number | null>
  rejected: Place[]
  busy: boolean
  error: string
  onClues: (clues: Clue[]) => void
  onReject: (place: Place) => void
  onRestore: (place: Place) => void
  onRetry: () => void
  ideas: number
  thinking: 'no' | 'yes' | 'failed'
  useIdeas: boolean
  onUseIdeas: (on: boolean) => void
  onFile: () => void
}) {
  const places = props.result?.results ?? []
  const [picked, setPicked] = useState<string | null>(null)
  // Until someone picks a place, explain whichever one is first.
  const shown = places.find((p) => p.place_id === picked) ?? places[0]
  const [reading, setReading] = useState(false)
  const list = useSlide(places)
  const detail = useRef<HTMLElement>(null)

  function pick(id: string) {
    setPicked(id)
    if (!matchMedia('(min-width: 56rem)').matches) detail.current?.scrollIntoView({ block: 'nearest' })
    else document.getElementById(`place-${id}`)?.scrollIntoView({ block: 'nearest' })
  }

  const why = shown ? reasons(shown, props.clues) : []
  // An AI idea is not something the person remembers, so it is not counted as a clue.
  const own = (p: Place) => reasons(p, props.clues).filter((e) => e.clue_id !== AI_IDEA)
  const fits = (p: Place) => own(p).filter((e) => e.status === 'match').length

  // The best place fills its bar, so the others can be compared with it.
  const full = Math.max(1, ...places.map((p) => scoreParts(p, props.clues).reduce((n, x) => n + Math.max(0, x.points), 0)))

  return (
    <div className="stage results-step">
      <Suspense fallback={<div className="map torn" />}>
        <MapView
          places={places}
          selected={shown?.place_id ?? null}
          visit={!!picked && shown?.place_id === picked}
          onSelect={pick}
          onAll={() => setPicked(null)}
        />
      </Suspense>

      <div className="pill tint">
        <span>{shown ? shown.name : 'Checking every place…'}</span>
        <button className="black" onClick={props.onFile} disabled={!places.length}>Make the clue file</button>
        <span className="extra">{shown?.state ?? ''}</span>
      </div>

      <section className="side" aria-busy={props.busy}>
        <div className="tabs" role="group" aria-label="Show">
          <button aria-pressed={!reading} onClick={() => setReading(false)}>Places</button>
          <button aria-pressed={reading} onClick={() => setReading(true)} disabled={!props.story}>Your story</button>
        </div>
        {props.error && (
          <p className="error card" role="alert">
            {props.error} <button className="quiet" onClick={props.onRetry}>Try again</button>
          </p>
        )}
        {reading ? (
          <div className="card told"><p>{props.story}</p></div>
        ) : (
          <>
            {shown && (
              <>
                <dl className="stats">
                  <div className="card score-card">
                    <dt>Points</dt><dd>{Math.round(shown.score)}</dd>
                    <ScoreBar place={shown} clues={props.clues} full={full} />
                  </div>
                  <div className="card"><dt>Clues that fit</dt><dd>{fits(shown)} of {own(shown).length}</dd></div>
                </dl>
                <section className="card why" ref={detail} aria-label={`Why ${shown.name}?`}>
                  <header>
                    <h2>
                      {shown.name} {shown.name_local && shown.name_local !== shown.name && <small lang="hi">{shown.name_local}</small>}
                    </h2>
                    <button className="quiet" onClick={() => props.onReject(shown)}>Not this one</button>
                  </header>
                  <ul className="evidence">
                    {why.map((e) => (
                      <li key={e.clue_id} className={e.status}>
                        <span className="icon" role="img" aria-label={WORD[e.status]}>{ICON[e.status]}</span>
                        <span><strong>{e.heading}</strong> {e.detail}</span>
                        {e.points !== 0 && <span className="points">{e.points > 0 ? `+${Math.round(e.points)}` : Math.round(e.points)}</span>}
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            )}
            <section className="card ranking" aria-label="Possible matches">
              <header>
                <h1>Possible matches</h1>
                {props.result && <small>of {props.result.considered.toLocaleString('en-IN')}</small>}
              </header>
              {props.thinking === 'yes' && <p className="small ideas" role="status">The AI is thinking of more places. The list will update.</p>}
              {props.thinking === 'failed' && props.ideas === 0 && <p className="small ideas" role="status">The AI could not suggest places just now. This list uses your clues only.</p>}
              {props.thinking !== 'yes' && props.ideas > 0 && (
                <label className="small ideas">
                  <input type="checkbox" checked={props.useIdeas} onChange={(e) => props.onUseIdeas(e.target.checked)} />
                  Include the AI's ideas, checked on our map
                </label>
              )}
              <div className="scroll">
                {props.result && places.length === 0 && <p>No place fits these clues. Try removing one you are less sure of.</p>}
                <ol className="places" ref={list}>
                  {places.map((p, i) => (
                    <Row key={p.place_id} place={p} rank={i + 1} fits={fits(p)} of={own(p).length} moved={props.moved.get(p.place_id)} chosen={p === shown} onPick={() => pick(p.place_id)} />
                  ))}
                </ol>
                {props.rejected.length > 0 && (
                  <div className="rejected">
                    <h2>You said no to</h2>
                    {props.rejected.map((p) => (
                      <button key={p.place_id} className="quiet" onClick={() => props.onRestore(p)}>{p.name}: put back</button>
                    ))}
                  </div>
                )}
              </div>
              <p className="small">
                Leads, not answers. Points are not a percentage. Only the police or child-welfare staff can confirm a family.
              </p>
            </section>
          </>
        )}
        <p className="visually-hidden" role="status">
          {props.busy ? 'Updating the list' : places[0] ? `List updated. ${places[0].name} is first.` : ''}
        </p>
      </section>

      <section className="deck" aria-label="Your clues">
        {CARDS.map((card) => (
          <ClueList key={card.heading} card={card} clues={props.clues} onChange={props.onClues} />
        ))}
      </section>
    </div>
  )
}

const CARDS: { heading: string; types: Clue['type'][] }[] = [
  { heading: 'Names', types: ['name'] },
  { heading: 'Near home', types: ['landmark'] },
  { heading: 'Journey and state', types: ['travel', 'region'] },
]

/** What the score is made of. The same numbers are written under it, so colour is never the only sign. */
function ScoreBar(props: { place: Place; clues: Clue[]; full: number }) {
  const parts = scoreParts(props.place, props.clues).filter((p) => p.points !== 0)
  if (!parts.length) return null
  return (
    <dd className="made-of">
      <span className="score-bar" aria-hidden="true">
        {parts.filter((p) => p.points > 0).map((p) => (
          <i key={p.key} className={p.key} title={`${p.label}: ${p.points} points`} style={{ width: `${(100 * p.points) / props.full}%` }} />
        ))}
      </span>
      <ul>
        {parts.map((p) => <li key={p.key}><i className={p.key} aria-hidden="true" />{p.label} <b>{p.points > 0 ? p.points : `−${-p.points}`}</b></li>)}
      </ul>
    </dd>
  )
}

function Row(props: { place: Place; rank: number; fits: number; of: number; moved: number | null | undefined; chosen: boolean; onPick: () => void }) {
  const { place: p, moved } = props
  return (
    <li id={`place-${p.place_id}`} data-id={p.place_id}>
      <button className={`face ${props.chosen ? 'chosen' : ''}`} onClick={props.onPick} aria-pressed={props.chosen}>
        <span className="rank">{props.rank}</span>
        <span className="who">
          <b>{p.name}</b> <small>{p.kind}<span className="visually-hidden">, {p.state}</span></small>
        </span>
        <span className="bars" role="img" aria-label={`${props.fits} of ${props.of} clues fit`}>
          {Array.from({ length: props.of }, (_, i) => <i key={i} className={i < props.fits ? 'on' : ''} />)}
        </span>
        <span className="score">
          {Math.round(p.score)}
          {moved ? (
            <small className={moved > 0 ? 'up' : 'down'}>
              <span aria-hidden="true">{moved > 0 ? '▲' : '▼'}</span>
              <span className="visually-hidden">{moved > 0 ? 'up' : 'down'}</span>{Math.abs(moved)}
            </small>
          ) : moved === null ? <small className="new">new</small> : null}
        </span>
      </button>
    </li>
  )
}

/** Slide rows from where they were to where they are now. */
function useSlide(places: Place[]) {
  const list = useRef<HTMLOListElement>(null)
  const before = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const now = new Map<string, number>()
    for (const el of list.current?.querySelectorAll<HTMLElement>(':scope > li') ?? []) {
      const top = el.offsetTop
      now.set(el.dataset.id!, top)
      const old = before.current.get(el.dataset.id!)
      if (still || old === top) continue
      if (old !== undefined)
        el.animate([{ transform: `translateY(${old - top}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' })
      else if (before.current.size) el.animate([{ opacity: 0, transform: 'translateX(-1rem)' }, { opacity: 1, transform: 'none' }], { duration: 450 })
    }
    before.current = now
  }, [places])
  return list
}
