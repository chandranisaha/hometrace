import { Suspense, lazy, useLayoutEffect, useRef, useState } from 'react'
import ClueList from './ClueList'
import { title } from './clues'
import Icon from './Icon'
import type { Clue, Evidence, Place, SearchResult, Status } from './types'

const MapView = lazy(() => import('./MapView'))

const ICON: Record<Status, string> = { match: '✓', conflict: '✕', unknown: '?' }
const WORD: Record<Status, string> = { match: 'Fits', conflict: 'Does not fit', unknown: 'Unknown' }
const ORDER: Status[] = ['match', 'conflict', 'unknown']

/** The reasons to show for a place. Notes are left out because they never affect the score. */
function reasons(place: Place, clues: Clue[]) {
  return place.evidence
    .flatMap((e) => {
      const clue = clues.find((c) => c.id === e.clue_id)
      return clue && clue.type !== 'note' ? [{ ...e, clue }] : []
    })
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.points - a.points)
}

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
  const places = props.result?.results ?? []
  const [picked, setPicked] = useState<string | null>(null)
  // Until someone picks a place, explain whichever one is first.
  const shown = places.find((p) => p.place_id === picked) ?? places[0]
  const list = useSlide(places)
  const detail = useRef<HTMLElement>(null)

  function pick(id: string) {
    setPicked(id)
    if (!matchMedia('(min-width: 56rem)').matches) detail.current?.scrollIntoView({ block: 'nearest' })
    else document.getElementById(`place-${id}`)?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <div className="results-step">
      <Suspense fallback={<div className="map" />}>
        <MapView places={places} selected={shown?.place_id ?? null} visit={!!picked && shown?.place_id === picked} onSelect={pick} />
      </Suspense>

      <section className="ranking glass" aria-label="Possible matches" aria-busy={props.busy}>
        <header>
          <h1>Possible matches</h1>
          <p className="small">
            {props.result
              ? `The best of ${props.result.considered.toLocaleString('en-IN')} places. Each one is a lead, not an answer.`
              : 'Checking every place against your clues…'}
          </p>
        </header>
        {props.error && (
          <p className="error" role="alert">
            {props.error} <button className="quiet" onClick={props.onRetry}>Try again</button>
          </p>
        )}
        {props.result && places.length === 0 && <p>No place fits these clues. Try removing one you are less sure of.</p>}
        <ol className="places" ref={list}>
          {places.map((p, i) => (
            <Row key={p.place_id} place={p} rank={i + 1} moved={props.moved.get(p.place_id)} chosen={p === shown} onPick={() => pick(p.place_id)} />
          ))}
        </ol>
        <p className="visually-hidden" role="status">
          {props.busy ? 'Updating the list' : places[0] ? `List updated. ${places[0].name} is first.` : ''}
        </p>
        {props.rejected.length > 0 && (
          <div className="rejected">
            <h2>You said no to</h2>
            {props.rejected.map((p) => (
              <button key={p.place_id} className="quiet" onClick={() => props.onRestore(p)}>{p.name}: put back</button>
            ))}
          </div>
        )}
        <footer>
          <button className="primary" onClick={props.onFile} disabled={!places.length}>
            Make the clue file <Icon name="arrow" />
          </button>
          <p className="small">
            Only the police or child-welfare staff can confirm a family. Child helpline <a href="tel:1098">1098</a>,
            emergency <a href="tel:112">112</a>,{' '}
            <a href="https://missionvatsalya.wcd.gov.in" target="_blank" rel="noreferrer">Mission Vatsalya</a>.
          </p>
        </footer>
      </section>

      {shown && (
        <section className="detail glass" ref={detail} aria-label={`Why ${shown.name}?`}>
          <Detail place={shown} clues={props.clues} onReject={() => props.onReject(shown)} />
        </section>
      )}

      <section className="strip glass" aria-label="Your clues">
        <header>
          <h2>Your clues</h2>
          <p className="small">Change one and watch the list move.</p>
        </header>
        <ClueList clues={props.clues} onChange={props.onClues} />
      </section>
    </div>
  )
}

function Row(props: { place: Place; rank: number; moved: number | null | undefined; chosen: boolean; onPick: () => void }) {
  const { place: p, moved } = props
  return (
    <li id={`place-${p.place_id}`} data-id={p.place_id}>
      <button className={`face ${props.chosen ? 'chosen' : ''}`} onClick={props.onPick} aria-pressed={props.chosen}>
        <span className="rank">{props.rank}</span>
        <span className="who">
          <b>{p.name}</b> {p.name_local && p.name_local !== p.name && <span lang="hi">{p.name_local}</span>}
          <small>{p.kind}, {p.state}</small>
        </span>
        <span className="score">
          {Math.round(p.score)}
          {moved ? (
            <small className={moved > 0 ? 'up' : 'down'}>
              <span aria-hidden="true">{moved > 0 ? '▲' : '▼'}</span>
              <span className="visually-hidden">{moved > 0 ? 'up' : 'down'}</span> {Math.abs(moved)}
            </small>
          ) : (
            <small className={moved === null ? 'new' : ''}>{moved === null ? 'new' : 'points'}</small>
          )}
        </span>
        <i className="bar" style={{ width: `${Math.max(0, Math.min(100, p.score))}%` }} />
      </button>
    </li>
  )
}

function Detail(props: { place: Place; clues: Clue[]; onReject: () => void }) {
  const { place: p } = props
  const list = reasons(p, props.clues)
  const count = (s: Status) => list.filter((e: Evidence) => e.status === s).length
  return (
    <>
      <div className="board">
        {p.name_local && p.name_local !== p.name && <span lang="hi">{p.name_local}</span>}
        <b>{p.name}</b>
      </div>
      <h2>Why this place?</h2>
      <p className="tally">
        {ORDER.filter(count).map((s) => (
          <span key={s} className={s}>
            {ICON[s]} {count(s)} {s === 'match' ? (count(s) === 1 ? 'fits' : 'fit') : s === 'conflict' ? 'against' : 'unknown'}
          </span>
        ))}
      </p>
      <ul className="evidence">
        {list.map((e) => (
          <li key={e.clue_id} className={e.status}>
            <span className="icon" role="img" aria-label={WORD[e.status]}>{ICON[e.status]}</span>
            <span>
              <strong>{title(e.clue)}</strong> {e.detail}
            </span>
            {e.points !== 0 && <span className="points">{e.points > 0 ? `+${Math.round(e.points)}` : Math.round(e.points)}</span>}
          </li>
        ))}
      </ul>
      <p className="small">Points show how well a place fits your clues. They are not a chance or a percentage.</p>
      <button className="ghost" onClick={props.onReject}>This is not it</button>
    </>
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
