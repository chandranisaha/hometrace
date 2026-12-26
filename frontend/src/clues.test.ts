import { expect, test } from 'vitest'
import { append, highlight, movement, remove, scoreParts, searchable } from './clues'
import { SAMPLES } from './samples'
import type { Clue, Place } from './types'

const place = (id: string) => ({ place_id: id }) as Place
const all = SAMPLES.map((s) => [s.label, s] as const)

test.each(all)('%s: every saved quote is really in the story', (_, s) => {
  for (const c of s.saved.clues) expect(s.story).toContain(c.quote)
  expect(searchable(s.saved.clues)).toBe(true)
})

test.each(all)('%s: has saved AI ideas the search will accept', (_, s) => {
  expect(s.saved.ideas.length).toBeGreaterThan(0)
  expect(s.saved.ideas.length).toBeLessThanOrEqual(10)
})

test.each(all)('%s: journeys point at a name that is there', (_, s) => {
  for (const c of s.saved.clues)
    if (c.type === 'travel') expect(s.saved.clues.find((x) => x.id === c.from_clue)?.type).toBe('name')
})

test.each(all)('%s: highlighting never changes the story', (_, s) => {
  const parts = highlight(s.story, s.saved.clues)
  expect(parts.map((p) => p.text).join('')).toBe(s.story)
  expect(new Set(parts.flatMap((p) => p.ids)).size).toBe(s.saved.clues.length)
})

test('added clues get new ids and keep their links', () => {
  const [a, b] = [SAMPLES[0].saved.clues, SAMPLES[1].saved.clues]
  const both = append(a, b)
  expect(new Set(both.map((c) => c.id)).size).toBe(a.length + b.length)
  const trip = both.at(-2) as Extract<Clue, { type: 'travel' }>
  expect(both.find((c) => c.id === trip.from_clue)).toMatchObject({ value: 'Jabbalpur' })
})

test('a journey added by hand can point at a clue already there', () => {
  const trip: Clue = { id: 'c0', type: 'travel', mode: 'bus', hours: 2, from_clue: 'c5', certainty: 'sure', quote: '' }
  expect(append(SAMPLES[0].saved.clues, [trip]).at(-1)).toMatchObject({ id: 'c9', from_clue: 'c5' })
})

test('removing a name also unlinks its journey', () => {
  const left = remove(SAMPLES[0].saved.clues, 'c5')
  expect(left.find((c) => c.type === 'travel')).toMatchObject({ from_clue: undefined })
})

test('movement counts places up, down and new', () => {
  const m = movement([place('a'), place('b'), place('c')], [place('c'), place('a'), place('d')])
  expect([...m]).toEqual([['c', 2], ['a', -1], ['d', null]])
})

test('the parts of a score add up to it', () => {
  const points: [string, number][] = [['suggestion', 40], ['c5', 29], ['c6', 0], ['c2', 4], ['c3', 1], ['c7', 0]]
  const evidence = points.map(([clue_id, points]) => ({ clue_id, points, status: 'match' as const, detail: '' }))
  const parts = scoreParts({ ...place('a'), evidence }, SAMPLES[0].saved.clues)
  expect(parts.map((p) => p.points)).toEqual([33, 1, 0, 40])
})
