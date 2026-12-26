import { useState } from 'react'
import { SAMPLES, type Sample } from './samples'

const MAX = 5000

export default function StoryStep(props: {
  story: string
  busy: boolean
  error: string
  onStory: (story: string) => void
  onRead: () => void
  onSample: (sample: Sample) => void
  onByHand: () => void
}) {
  const [asked, setAsked] = useState(false)
  const empty = !props.story.trim()
  return (
    <div className="story-step">
      <section className="tell">
        <h1>What do you remember about home?</h1>
        <p className="lead">
          Write it the way you remember it. A name that sounds wrong, a river, two hours on a train: small and uncertain
          things all help.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setAsked(true)
            if (!empty) props.onRead()
          }}
        >
          <label htmlFor="story">Your story, in English, हिंदी or Hinglish</label>
          <textarea
            id="story"
            rows={8}
            maxLength={MAX}
            value={props.story}
            disabled={props.busy}
            onChange={(e) => props.onStory(e.target.value)}
            aria-describedby="privacy"
          />
          {props.story.length > MAX * 0.8 && (
            <p className="small">{(MAX - props.story.length).toLocaleString('en-IN')} characters left</p>
          )}
          {asked && empty && <p className="error" role="alert">Write one memory first, even a small one.</p>}
          {props.error && <p className="error" role="alert">{props.error}</p>}
          <div className="row">
            <button className="primary" disabled={props.busy}>
              {props.busy ? 'Reading your story…' : 'Find the clues'}
            </button>
            <button type="button" className="quiet" onClick={props.onByHand} disabled={props.busy}>
              Add clues by hand instead
            </button>
          </div>
          <p id="privacy" className="small privacy">
            We do not save your story. To find the clues, its text is sent to an AI provider (Anthropic), which may keep
            it for up to 30 days. You can leave out names of people. Adding clues by hand sends nothing to the AI.
          </p>
        </form>
        <h2 className="samples-title">Or try a story we wrote</h2>
        <ul className="samples">
          {SAMPLES.map((s) => (
            <li key={s.label}>
              <button type="button" onClick={() => props.onSample(s)} disabled={props.busy}>
                <strong>{s.label}</strong>
                <span>{s.language}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <aside className="why" aria-label="Why names are hard">
        <div className="heard">
          <span>What a five-year-old remembered</span>
          <b>“Berampur”</b>
        </div>
        <div className="board big">
          <span lang="hi">बुरहानपुर</span>
          <b>Burhanpur</b>
        </div>
        <p>
          Saroo Brierley was lost on a train at five. He spent years searching satellite maps by hand for the station he
          remembered, because the name he knew was not quite the name on the board.
        </p>
        <p>
          HomeTrace searches by sound, by distance and by what was nearby, and shows its reasons for every place.{' '}
          <a href="https://blog.google/products/earth/a-long-way-home-with-help-from-google/" target="_blank" rel="noreferrer">
            Read his story
          </a>
        </p>
      </aside>
    </div>
  )
}
