import { useEffect, useState } from 'react'
import { whoRunsAI } from './api'

const MAX = 5000

// Nothing on this screen may suggest a detail: no examples, no pictures. Suggestions can create false memories.
export default function StoryStep(props: {
  story: string
  busy: boolean
  error: string
  onStory: (story: string) => void
  onRead: () => void
  onByHand: () => void
}) {
  const [tried, setTried] = useState(false)
  const [ai, setAi] = useState<string | null>(null)
  useEffect(() => void whoRunsAI().then(setAi), [])
  const empty = !props.story.trim()
  return (
    <form
      className="story-step glass"
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (!empty) props.onRead()
      }}
    >
      <h1>
        <span>What do you</span> remember about home?
      </h1>
      <p className="lead">
        Write it the way it comes to you. Small things and things you are not sure of all help. We kept this page plain
        so that nothing here changes what you remember.
      </p>
      <label htmlFor="story">Your story, in English, हिंदी or Hinglish</label>
      <textarea
        id="story"
        rows={7}
        autoFocus
        maxLength={MAX}
        value={props.story}
        disabled={props.busy}
        onChange={(e) => props.onStory(e.target.value)}
        aria-describedby="privacy"
      />
      {props.story.length > MAX * 0.8 && (
        <p className="small">{(MAX - props.story.length).toLocaleString('en-IN')} characters left</p>
      )}
      {tried && empty && <p className="error" role="alert">Write one memory first, even a small one.</p>}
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
        We do not save your story. To find the clues and suggest places, its text goes to{' '}
        {ai === 'own' && 'an open AI model that we run ourselves, not to an AI company'}
        {ai === 'google' && 'Google’s Gemini AI'}
        {ai === null && 'an AI model'}.{' '}
        {ai === 'google' && (
          <b>
            This is a public demo. Google may keep the text and use it to improve its products, so please do not enter
            someone’s real, private story here.{' '}
          </b>
        )}
        You can leave out names of people. Adding clues by hand sends nothing to the AI.
      </p>
    </form>
  )
}
