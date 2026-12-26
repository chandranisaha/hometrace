import { useId, useState } from 'react'
import { BY_HAND, TYPE_LABEL, append, describe, nice, remove, title } from './clues'
import Icon from './Icon'
import { KINDS, LANDMARKS, MODES, type Clue, type NameClue } from './types'

const REGIONS = ['Madhya Pradesh', 'Maharashtra']
const BLANK: Record<Clue['type'], Clue> = {
  name: { id: 'c0', type: 'name', value: '', role: 'home', kind: 'unknown', certainty: 'sure', quote: BY_HAND },
  landmark: { id: 'c0', type: 'landmark', value: 'river', certainty: 'sure', quote: BY_HAND },
  travel: { id: 'c0', type: 'travel', mode: 'train', hours: 1, certainty: 'unsure', quote: BY_HAND },
  region: { id: 'c0', type: 'region', value: 'Madhya Pradesh', certainty: 'sure', quote: BY_HAND },
  note: { id: 'c0', type: 'note', value: '', certainty: 'sure', quote: BY_HAND },
}

export default function ClueList(props: {
  clues: Clue[]
  onChange: (clues: Clue[]) => void
  active?: string | null
  onActive?: (id: string | null) => void
  /** On the map, one small card per kind of clue: its heading and the types it holds. */
  card?: { heading: string; types: Clue['type'][] }
}) {
  const { clues, onChange, card } = props
  const shown = card ? clues.filter((c) => card.types.includes(c.type)) : clues
  const start = () => setAdding(BLANK[card?.types[0] ?? 'name'])
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState<Clue | null>(null)

  return (
    <div className={card ? 'clues tint' : 'clues'}>
      {card && (
        <header>
          <h2>{card.heading} <small>• {shown.length}</small></h2>
          <button aria-label={`Add to ${card.heading}`} onClick={start}><Icon name="plus" /></button>
        </header>
      )}
      {card && !shown.length && !adding && <p>Nothing yet. Add one if it comes back to you.</p>}
      <ul>
        {shown.map((clue) =>
          editing === clue.id ? (
            <li key={clue.id} className="clue open">
              <ClueForm
                clue={clue}
                all={clues}
                action="Save"
                onCancel={() => setEditing(null)}
                onSave={(next) => {
                  onChange(clues.map((c) => (c.id === next.id ? next : c)))
                  setEditing(null)
                }}
              />
            </li>
          ) : (
            <li
              key={clue.id}
              className={`clue ${clue.type} ${clue.certainty} ${props.active === clue.id ? 'active' : ''}`}
              onMouseEnter={() => props.onActive?.(clue.id)}
              onMouseLeave={() => props.onActive?.(null)}
            >
              <span className="type">{TYPE_LABEL[clue.type]}</span>
              <div className="body">
                <strong>{title(clue)}</strong>
                <span className="meaning">{describe(clue, clues)}</span>
                <q className={clue.quote === BY_HAND ? 'by-hand' : ''}>{clue.quote}</q>
              </div>
              <div className="actions">
                {clue.type !== 'note' && (
                  <button
                    className="sureness"
                    aria-pressed={clue.certainty === 'unsure'}
                    title="A clue you are not sure about counts for half"
                    onClick={() =>
                      onChange(
                        clues.map((c) =>
                          c.id === clue.id ? { ...c, certainty: c.certainty === 'sure' ? 'unsure' : 'sure' } : c,
                        ),
                      )
                    }
                  >
                    Not sure
                  </button>
                )}
                <button className="quiet" aria-label={`Edit ${title(clue)}`} onClick={() => setEditing(clue.id)}>
                  Edit
                </button>
                <button
                  className="quiet"
                  aria-label={`Remove ${title(clue)}`}
                  onClick={() => onChange(remove(clues, clue.id))}
                >
                  {card ? <Icon name="close" /> : 'Remove'}
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
      {adding ? (
        <div className="clue open">
          {card?.types.length !== 1 && <label>
            What kind of clue?
            <select value={adding.type} onChange={(e) => setAdding(BLANK[e.target.value as Clue['type']])}>
              {(!card || card.types.includes('name')) && <option value="name">The name of a place</option>}
              {(!card || card.types.includes('landmark')) && <option value="landmark">Something near home</option>}
              {(!card || card.types.includes('travel')) && <option value="travel">How long a journey took</option>}
              {(!card || card.types.includes('region')) && <option value="region">The state home was in</option>}
              {(!card || card.types.includes('note')) && <option value="note">Something else (a note)</option>}
            </select>
          </label>}
          <ClueForm
            key={adding.type}
            clue={adding}
            all={clues}
            action="Add clue"
            onCancel={() => setAdding(null)}
            onSave={(next) => {
              onChange(append(clues, [next]))
              setAdding(null)
            }}
          />
        </div>
      ) : (
        !card && <button className="add" onClick={start}>Add a clue</button>
      )}
    </div>
  )
}

function ClueForm(props: {
  clue: Clue
  all: Clue[]
  action: string
  onSave: (clue: Clue) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState(props.clue)
  const [amount, setAmount] = useState(props.clue.type === 'travel' ? String(props.clue.hours) : '')
  const [problem, setProblem] = useState('')
  const problemId = useId()
  const set = (part: Partial<Clue>) => setDraft((d) => ({ ...d, ...part }) as Clue)
  const ends = props.all.filter((c): c is NameClue => c.type === 'name' && c.role === 'other_place')

  function save() {
    if (draft.type === 'travel') {
      const hours = Number(amount)
      if (!(hours > 0 && hours <= 72)) return setProblem('Write the journey in hours, such as 0.5 or 2.')
      return props.onSave({ ...draft, hours })
    }
    if (!draft.value.trim()) return setProblem('Write something here, or cancel.')
    props.onSave({ ...draft, value: draft.value.trim() } as Clue)
  }

  return (
    <form
      className="clue-form"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      {draft.type === 'name' && (
        <>
          <label>
            The name, as you remember it (in English letters)
            <input autoFocus value={draft.value} maxLength={80} onChange={(e) => set({ value: e.target.value })} aria-describedby={problemId} />
          </label>
          <label>
            Was this home?
            <select value={draft.role} onChange={(e) => set({ role: e.target.value as NameClue['role'] })}>
              <option value="home">Yes, home or part of it</option>
              <option value="other_place">No, somewhere else</option>
            </select>
          </label>
          <label>
            What was it?
            <select value={draft.kind} onChange={(e) => set({ kind: e.target.value as NameClue['kind'] })}>
              {KINDS.map((k) => (
                <option key={k} value={k}>{k === 'unknown' ? 'I do not know' : nice(k)}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {draft.type === 'landmark' && (
        <label>
          What was near home?
          <select autoFocus value={draft.value} onChange={(e) => set({ value: e.target.value as (typeof LANDMARKS)[number] })}>
            {LANDMARKS.map((l) => (
              <option key={l} value={l}>{nice(l)}</option>
            ))}
          </select>
        </label>
      )}
      {draft.type === 'travel' && (
        <>
          <label>
            How many hours?
            <input autoFocus inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-describedby={problemId} />
          </label>
          <label>
            How did you travel?
            <select value={draft.mode} onChange={(e) => set({ mode: e.target.value as (typeof MODES)[number] })}>
              {MODES.map((m) => (
                <option key={m} value={m}>{m === 'unknown' ? 'I do not know' : nice(m)}</option>
              ))}
            </select>
          </label>
          <label>
            Between home and
            <select value={draft.from_clue ?? ''} onChange={(e) => set({ from_clue: e.target.value || undefined })}>
              <option value="">A place I cannot name</option>
              {ends.map((c) => (
                <option key={c.id} value={c.id}>{c.value}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {draft.type === 'region' && (
        <label>
          Which state?
          <select autoFocus value={draft.value} onChange={(e) => set({ value: e.target.value })}>
            {[...new Set([draft.value, ...REGIONS])].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      )}
      {draft.type === 'note' && (
        <label>
          What do you want to note?
          <input autoFocus value={draft.value} maxLength={200} onChange={(e) => set({ value: e.target.value })} aria-describedby={problemId} />
        </label>
      )}
      <p id={problemId} className="error" role="alert" hidden={!problem}>{problem}</p>
      <div className="row">
        <button className="small-primary">{props.action}</button>
        <button type="button" className="quiet" onClick={props.onCancel}>Cancel</button>
      </div>
    </form>
  )
}
