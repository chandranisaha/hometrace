import { useLayoutEffect, useRef, useState } from 'react'
import ClueList from './ClueList'
import MapView from './MapView'
import { title } from './clues'
import type { Clue, Evidence, Place, SearchResult, Status } from './types'

const ICON: Record<Status, string> = { match: '✓', conflict: '✕', unknown: '?' }
const WORD: Record<Status, string> = { match: 'Fits', conflict: 'Does not fit', unknown: 'Unknown' }
const ORDER: Status[] = ['match', 'conflict', 'unknown']
/** The parts of a score, in the order they are drawn. Travel is counted in the name it belongs to. */
const PARTS = [
  ['name', 'Names'],
  ['landmark', 'Nearby'],
  ['region', 'State'],
] as const

export default function ResultsStep(props: {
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
  onFile: () => void
}) {
  const [selected, setSelected] = useState<string | null>(null)
  const places = props.result?.results ?? []
  const list = useSlide(places)
  const [wide] = useState(() => matchMedia('(min-width: 56rem)').matches)

  function pick(id: string, from: 'map' | 'card') {
    setSelected(id)
    if (from === 'map') document.getElementById(`place-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  return (
    <div className="results-step">
      <header>
        <h1>Places that could be home</h1>
        <p className="lead">
          {props.result
            ? `${props.result.considered.toLocaleString('en-IN')} places checked against your clues. These fit best.`
            : 'Checking every place against your clues…'}{' '}
          Each one is a possible match, not an answer.
        </p>
      </header>

      <details className="change" open={wide}>
        <summary>Change your clues</summary>
        <p className="small">The list updates as soon as you change something.</p>
        <ClueList clues={props.clues} onChange={props.onClues} />
      </details>

      <div className="results">
        <div className="list-side">
          <section aria-label="Possible matches" aria-busy={props.busy}>
            <h2>Possible matches</h2>
            <p className="small">
              Points show how well a place fits your clues. They are not a chance or a percentage.
            </p>
            {places.length > 0 && (
              <p className="key">
                {PARTS.map(([type, label]) => (
                  <span key={type} className={type}>{label}</span>
                ))}
              </p>
            )}
            {props.error && (
              <p className="error" role="alert">
                {props.error} <button className="quiet" onClick={props.onRetry}>Try again</button>
              </p>
            )}
            {props.result && places.length === 0 && <p>No place fits these clues. Try removing one you are less sure of.</p>}
            <ol className="places" ref={list}>
              {places.map((p, i) => (
                <Card
                  key={p.place_id}
                  place={p}
                  rank={i + 1}
                  full={Math.max(100, places[0].score)}
                  moved={props.moved.get(p.place_id)}
                  clues={props.clues}
                  selected={selected === p.place_id}
                  onSelect={() => pick(p.place_id, 'card')}
                  onReject={() => props.onReject(p)}
                />
              ))}
            </ol>
            <p className="visually-hidden" role="status">
              {props.busy ? 'Updating the list' : places[0] ? `List updated. ${places[0].name} is first.` : ''}
            </p>
            {places.length > 0 && (
              <div className="next">
                <button className="primary" onClick={props.onFile}>Make the clue file</button>
                <p className="small">Take it to the police or a child-welfare organisation. Only they can confirm a family.</p>
              </div>
            )}
            {props.rejected.length > 0 && (
              <div className="rejected">
                <h3>You said no to</h3>
                {props.rejected.map((p) => (
                  <button key={p.place_id} className="quiet" onClick={() => props.onRestore(p)}>
                    {p.name}: put back
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
        <div className="map-side">
          <MapView places={places} selected={selected} onSelect={(id) => pick(id, 'map')} />
        </div>
      </div>
    </div>
  )
}

function Card(props: {
  place: Place
  rank: number
  full: number // the score that would fill the bar
  moved: number | null | undefined
  clues: Clue[]
  selected: boolean
  onSelect: () => void
  onReject: () => void
}) {
  const { place: p, moved } = props
  const clue = (e: Evidence) => props.clues.find((c) => c.id === e.clue_id)
  const shown = p.evidence.filter((e) => clue(e) && clue(e)!.type !== 'note')
  const sum = (type: string) => shown.reduce((n, e) => (clue(e)!.type === type ? n + e.points : n), 0)
  const count = (s: Status) => shown.filter((e) => e.status === s).length

  return (
    <li id={`place-${p.place_id}`} data-id={p.place_id} className={`place ${props.selected ? 'selected' : ''}`}>
      <button className="face" onClick={props.onSelect} aria-pressed={props.selected}>
        <span className="rank">{props.rank}</span>
        <span className="board">
          {p.name_local && p.name_local !== p.name && <span lang="hi">{p.name_local}</span>}
          <b>{p.name}</b>
        </span>
        <span className="where">
          {p.kind}, {p.state}
        </span>
        {!!moved && (
          <span className={`moved ${moved > 0 ? 'up' : 'down'}`}>
            {moved > 0 ? `▲ up ${moved}` : `▼ down ${-moved}`}
          </span>
        )}
        {moved === null && <span className="moved new">New</span>}
      </button>
      <div className="score">
        <span className="bar" aria-hidden="true">
          {PARTS.map(([type]) => (
            <i key={type} className={type} style={{ width: `${(Math.max(0, sum(type)) / props.full) * 100}%` }} />
          ))}
        </span>
        <span className="total"><b>{Math.round(p.score)}</b> points</span>
        <span className="tally">
          {ORDER.filter(count).map((s) => (
            <span key={s} className={s}>
              {ICON[s]} {count(s)} {s === 'match' ? (count(s) === 1 ? 'fits' : 'fit') : s === 'conflict' ? 'against' : 'unknown'}
            </span>
          ))}
        </span>
      </div>
      <details open={props.rank === 1 || props.selected}>
        <summary>Why this place?</summary>
        <ul className="evidence">
          {[...shown]
            .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.points - a.points)
            .map((e) => (
              <li key={e.clue_id} className={e.status}>
                <span className="icon" role="img" aria-label={WORD[e.status]}>{ICON[e.status]}</span>
                <span>
                  <strong>{title(clue(e)!)}</strong> {e.detail}
                </span>
                {e.points !== 0 && <span className="points">{e.points > 0 ? `+${Math.round(e.points)}` : Math.round(e.points)}</span>}
              </li>
            ))}
        </ul>
      </details>
      <button className="quiet reject" onClick={props.onReject} aria-label={`${p.name} is not the place`}>
        This is not it
      </button>
    </li>
  )
}

/** Slide cards from where they were to where they are now. */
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
        el.animate([{ transform: `translateY(${old - top}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' })
      else if (before.current.size) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 })
    }
    before.current = now
  }, [places])
  return list
}
