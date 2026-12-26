import type { Clue, Place } from './types'

/** The clue_id the search puts on evidence that comes from the AI's own ideas. */
export const AI_IDEA = 'suggestion'

/** The quote used when a person adds a clue themselves instead of telling it in the story. */
export const BY_HAND = 'Added by hand'

export const TYPE_LABEL: Record<Clue['type'], string> = {
  name: 'Name',
  landmark: 'Nearby',
  travel: 'Journey',
  region: 'State',
  note: 'Note',
}

export const nice = (word: string) => {
  const s = word.replace(/_/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function hoursText(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} minutes`
  return `${+hours.toFixed(2)} ${hours === 1 ? 'hour' : 'hours'}`
}

/** One line that says what a clue means, in words. */
export function describe(clue: Clue, all: Clue[]): string {
  switch (clue.type) {
    case 'name': {
      const kind = clue.kind === 'unknown' ? 'place' : clue.kind
      return clue.role === 'home' ? `Home ${kind} sounded like this` : `Another ${kind}, not home`
    }
    case 'landmark':
      return 'Close to home'
    case 'travel': {
      const end = all.find((c) => c.id === clue.from_clue)
      return end?.type === 'name' ? `Between home and ${end.value}` : 'Between home and a place with no name'
    }
    case 'region':
      return 'Home was in this state'
    case 'note':
      return 'Kept for the clue file. Not used in the search.'
  }
}

export function title(clue: Clue): string {
  switch (clue.type) {
    case 'travel':
      return hoursText(clue.hours) + (clue.mode === 'unknown' ? '' : clue.mode === 'walk' ? ' on foot' : ` by ${clue.mode}`)
    case 'landmark':
      return nice(clue.value)
    default:
      return clue.value
  }
}

/** Give new clues ids that do not clash with the ones already on screen. */
export function append(existing: Clue[], added: Clue[]): Clue[] {
  let n = Math.max(0, ...existing.map((c) => Number(c.id.slice(1)) || 0))
  const ids = new Map(added.map((c) => [c.id, `c${++n}`]))
  return [
    ...existing,
    ...added.map((c) =>
      c.type === 'travel' && c.from_clue
        ? // A clue added by hand can point at one already on screen.
          { ...c, id: ids.get(c.id)!, from_clue: ids.get(c.from_clue) ?? c.from_clue }
        : { ...c, id: ids.get(c.id)! },
    ),
  ]
}

export function remove(clues: Clue[], id: string): Clue[] {
  return clues
    .filter((c) => c.id !== id)
    .map((c) => (c.type === 'travel' && c.from_clue === id ? { ...c, from_clue: undefined } : c))
}

/** Is there anything here that can point to a place? */
export const searchable = (clues: Clue[]) => clues.some((c) => c.type !== 'note' && c.type !== 'travel')

/** Cut the story into plain and quoted parts so the quotes can be highlighted. */
export function highlight(story: string, clues: Clue[]): { text: string; ids: string[] }[] {
  const spans = clues
    .map((c) => ({ id: c.id, at: story.indexOf(c.quote), length: c.quote.length }))
    .filter((s) => s.at >= 0 && s.length > 0)
  const cuts = [...new Set([0, story.length, ...spans.flatMap((s) => [s.at, s.at + s.length])])].sort((a, b) => a - b)
  return cuts.slice(0, -1).map((from, i) => ({
    text: story.slice(from, cuts[i + 1]),
    ids: spans.filter((s) => s.at <= from && from < s.at + s.length).map((s) => s.id),
  }))
}

/** The parts of a score, in the order they are drawn. A journey is counted in the name it belongs to. */
export const PARTS = [
  { key: 'names', label: 'Names' },
  { key: 'nearby', label: 'Nearby' },
  { key: 'state', label: 'State' },
  { key: 'ai', label: 'AI idea' },
] as const
const PART_OF = { name: 'names', travel: 'names', landmark: 'nearby', region: 'state', note: null } as const

/** How many points each part gives a place. They add up to its score, unless that would be below zero. */
export function scoreParts(place: Place, clues: Clue[]) {
  const sum = { names: 0, nearby: 0, state: 0, ai: 0 }
  for (const e of place.evidence) {
    const clue = clues.find((c) => c.id === e.clue_id)
    const part = e.clue_id === AI_IDEA ? 'ai' : clue && PART_OF[clue.type]
    if (part) sum[part] += e.points
  }
  return PARTS.map((p) => ({ ...p, points: sum[p.key] }))
}

/** How far each place moved since the last search. Positive is up, null is new to the list. */
export function movement(before: Place[], after: Place[]): Map<string, number | null> {
  const was = new Map(before.map((p, i) => [p.place_id, i]))
  return new Map(after.map((p, i) => [p.place_id, was.has(p.place_id) ? was.get(p.place_id)! - i : null]))
}
