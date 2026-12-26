import { useState } from 'react'
import ClueList from './ClueList'
import { highlight, searchable } from './clues'
import Icon from './Icon'
import type { Clue } from './types'

export default function CluesStep(props: {
  story: string
  clues: Clue[]
  question: string
  saved: boolean
  busy: boolean
  error: string
  onClues: (clues: Clue[]) => void
  onAnswer: (answer: string) => void
  onSearch: () => void
}) {
  const [active, setActive] = useState<string | null>(null)
  const [answer, setAnswer] = useState('')
  const ready = searchable(props.clues)

  return (
    <div className="clues-step">
      <header>
        <h1>
          <span>Is this</span> what you meant?
        </h1>
        <p className="lead">
          {props.story
            ? 'Each clue sits next to your own words. Fix anything we misunderstood before we search.'
            : 'Add what you remember, one clue at a time. A name or something near home is enough to start.'}
        </p>
        {props.saved && <p className="small">This is a sample story, so its clues were saved in advance.</p>}
      </header>
      <div className={props.story ? 'two' : ''}>
        {props.story && (
          <section className="told glass" aria-label="Your story">
            <h2>Your story</h2>
            <p>
              {highlight(props.story, props.clues).map((part, i) =>
                part.ids.length ? (
                  <mark
                    key={i}
                    className={active && part.ids.includes(active) ? 'on' : ''}
                    onMouseEnter={() => setActive(part.ids[part.ids.length - 1])}
                    onMouseLeave={() => setActive(null)}
                  >
                    {part.text}
                  </mark>
                ) : (
                  part.text
                ),
              )}
            </p>
          </section>
        )}
        <section className="found glass" aria-label="Clues">
          <h2>Clues{props.clues.length > 0 && ` (${props.clues.length})`}</h2>
          {props.story && props.clues.length === 0 && (
            <p>We could not find any clues in that story. You can add them yourself below.</p>
          )}
          <ClueList clues={props.clues} onChange={props.onClues} active={active} onActive={setActive} />
        </section>
      </div>

      {props.question && (
        <form
          className="follow-up glass"
          onSubmit={(e) => {
            e.preventDefault()
            if (answer.trim()) props.onAnswer(answer.trim())
          }}
        >
          <label htmlFor="answer">{props.question}</label>
          <p className="small">Only if something comes back to you. It is fine to skip this.</p>
          <textarea id="answer" rows={2} maxLength={1500} value={answer} onChange={(e) => setAnswer(e.target.value)} disabled={props.busy} />
          {props.error && <p className="error" role="alert">{props.error}</p>}
          <button className="small-primary" disabled={props.busy || !answer.trim()}>
            {props.busy ? 'Reading…' : 'Add this memory'}
          </button>
        </form>
      )}

      <div className="go">
        <button className="primary" onClick={props.onSearch} disabled={!ready || props.busy}>
          Search the map <Icon name="arrow" />
        </button>
        {!ready && <p className="small">To search, we need at least one place name, landmark or state.</p>}
      </div>
    </div>
  )
}
