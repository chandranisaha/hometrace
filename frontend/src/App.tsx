import { useEffect, useRef, useState } from 'react'
import { extract, search, suggest } from './api'
import ClueFile from './ClueFile'
import { append, movement, searchable } from './clues'
import CluesStep from './CluesStep'
import ResultsStep from './ResultsStep'
import Icon from './Icon'
import Landing from './Landing'
import type { Sample } from './samples'
import StoryStep from './StoryStep'
import type { Clue, Idea, Place, SearchResult } from './types'

const STEPS = [
  { name: 'Story', icon: 'story' },
  { name: 'Clues', icon: 'clues' },
  { name: 'Places', icon: 'places' },
  { name: 'Clue file', icon: 'file' },
] as const
const MAX_QUESTIONS = 2

const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.')

export default function App() {
  const [step, setStep] = useState(0)
  const [writing, setWriting] = useState(false) // the first step opens on the landing page
  const [story, setStory] = useState('')
  const [read, setRead] = useState<string | null>(null) // the story the clues came from
  const [clues, setClues] = useState<Clue[]>([])
  const [question, setQuestion] = useState('')
  const [asked, setAsked] = useState(0)
  const [saved, setSaved] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState('')

  // Places the AI thinks of from the whole story. The search works without them.
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [thinking, setThinking] = useState<'no' | 'yes' | 'failed'>('no')
  const [useIdeas, setUseIdeas] = useState(true)
  const newest = useRef(0)

  const [result, setResult] = useState<SearchResult | null>(null)
  const [moved, setMoved] = useState(new Map<string, number | null>())
  const [rejected, setRejected] = useState<Place[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const last = useRef<Place[]>([])

  function go(to: number) {
    setError('')
    setStep(to)
    window.scrollTo(0, 0)
  }

  /** Ask for ideas in the background, while the person checks their clues. */
  async function think(whole: string) {
    const mine = ++newest.current
    setThinking('yes')
    try {
      const got = await suggest(whole)
      if (mine !== newest.current) return // the story has changed since
      setIdeas(got.suggestions)
      setThinking('no')
    } catch {
      if (mine === newest.current) setThinking('failed')
    }
  }

  function start(from: string, found: Clue[], ask: string, isSample: boolean, saved: Idea[] = []) {
    newest.current++ // drop any ideas still on their way for an older story
    setIdeas(saved)
    setThinking('no')
    setUseIdeas(true)
    setStory(from)
    setRead(from)
    setClues(found)
    setQuestion(ask)
    setAsked(1)
    setSaved(isSample)
    setResult(null)
    setRejected([])
    last.current = []
    go(1)
  }

  async function readStory() {
    if (story === read) return go(1) // nothing new to read, and their edits stay
    setReading(true)
    setError('')
    try {
      const got = await extract(story)
      start(story, got.clues, got.follow_up, false)
      think(story)
    } catch (e) {
      setError(message(e))
    } finally {
      setReading(false)
    }
  }

  async function answer(text: string) {
    setReading(true)
    setError('')
    try {
      const got = await extract(text)
      const whole = `${story}\n\n${text}`
      setStory(whole)
      setRead(whole)
      setClues((now) => append(now, got.clues))
      setQuestion(asked < MAX_QUESTIONS ? got.follow_up : '')
      setAsked(asked + 1)
      think(whole)
    } catch (e) {
      setError(message(e))
    } finally {
      setReading(false)
    }
  }

  // Search whenever the clues or the rejected places change while the results or the clue file are open.
  useEffect(() => {
    if (step < 2) return
    const used = useIdeas ? ideas : []
    if (!searchable(clues) && !used.length) {
      setSearching(false)
      setSearchError('To search, we need at least one place name, landmark or state.')
      return
    }
    const stop = new AbortController()
    setSearching(true)
    const wait = setTimeout(async () => {
      try {
        const got = await search(clues, rejected.map((p) => p.place_id), used, stop.signal)
        if (stop.signal.aborted) return
        setMoved(last.current.length ? movement(last.current, got.results) : new Map())
        last.current = got.results
        setResult(got)
        setSearchError('')
      } catch (e) {
        if (stop.signal.aborted) return
        setSearchError(message(e))
      }
      setSearching(false)
    }, 200)
    return () => {
      clearTimeout(wait)
      stop.abort()
    }
  }, [step, clues, rejected, ideas, useIdeas, attempt])

  const open = [true, read !== null, result !== null || step === 2, !!result?.results.length]

  const home = step === 0 && !writing

  return (
    <div className={`app ${home ? 'home' : `step-${step}`}`}>
      <a className="skip" href="#main">Skip to content</a>
      <nav className="rail tint" aria-label="Steps">
        <button
          className="logo"
          aria-label="HomeTrace, first page"
          disabled={reading}
          onClick={() => {
            setWriting(false)
            go(0)
          }}
        >
          <span className="mark" />
        </button>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s.name}>
              <button disabled={!open[i] || reading} aria-current={i === step && (i > 0 || writing) ? 'step' : undefined} onClick={() => {
                  if (i === 0) setWriting(true)
                  go(i)
                }}>
                <span><Icon name={s.icon} /></span>
                {s.name}
              </button>
            </li>
          ))}
        </ol>
        <a href="tel:1098" title="Child helpline"><span><Icon name="phone" /></span>1098</a>
      </nav>
      <main id="main" tabIndex={-1}>
        {home && (
          <Landing
            onStart={() => setWriting(true)}
            onSample={(s: Sample) => start(s.story, s.saved.clues, s.saved.follow_up, true, s.saved.ideas)}
          />
        )}
        {step === 0 && writing && (
          <StoryStep
            story={story}
            busy={reading}
            error={error}
            onStory={setStory}
            onRead={readStory}
            onByHand={() => start('', [], '', false)}
          />
        )}
        {step === 1 && (
          <CluesStep
            key={asked}
            story={story}
            clues={clues}
            question={question}
            saved={saved}
            busy={reading}
            error={error}
            onClues={setClues}
            onAnswer={answer}
            hasIdeas={ideas.length > 0}
            onSearch={() => go(2)}
          />
        )}
        {step === 2 && (
          <ResultsStep
            story={story}
            clues={clues}
            result={result}
            moved={moved}
            rejected={rejected}
            busy={searching}
            error={searchError}
            onClues={setClues}
            ideas={ideas.length}
            thinking={thinking}
            useIdeas={useIdeas}
            onUseIdeas={setUseIdeas}
            onReject={(p) => setRejected((r) => [...r, p])}
            onRestore={(p) => setRejected((r) => r.filter((x) => x.place_id !== p.place_id))}
            onRetry={() => setAttempt((n) => n + 1)}
            onFile={() => go(3)}
          />
        )}
        {step === 3 && result && <ClueFile story={story} clues={clues} result={result} rejected={rejected} busy={searching || thinking === 'yes'} error={searchError} />}
      </main>
      {step !== 2 && (
        <footer>
          <p>
            HomeTrace does not search for people or match faces. Place data ©{' '}
            <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.
            {home && ' The landscape is an illustration made with AI.'}
          </p>
        </footer>
      )}
    </div>
  )
}
