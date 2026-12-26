// The agreed data format. See PROJECT.md, section 7.

export const LANDMARKS = [
  'station', 'river', 'dam', 'waterfall', 'lake', 'water_tower', 'temple', 'mosque', 'church',
  'fort', 'police', 'cinema', 'market', 'hill', 'forest', 'quarry', 'chimney',
] as const
export const KINDS = ['station', 'town', 'village', 'neighbourhood', 'unknown'] as const
export const MODES = ['train', 'bus', 'walk', 'unknown'] as const

export type Certainty = 'sure' | 'unsure'
type Base = { id: string; certainty: Certainty; quote: string }

export type NameClue = Base & {
  type: 'name'
  value: string
  role: 'home' | 'other_place'
  kind: (typeof KINDS)[number]
}
export type TravelClue = Base & {
  type: 'travel'
  mode: (typeof MODES)[number]
  hours: number
  from_clue?: string
}
export type LandmarkClue = Base & { type: 'landmark'; value: (typeof LANDMARKS)[number] }
export type RegionClue = Base & { type: 'region'; value: string }
export type NoteClue = Base & { type: 'note'; value: string }
export type Clue = NameClue | TravelClue | LandmarkClue | RegionClue | NoteClue

/** A place the AI thought of from the whole story. The search checks it on the map. */
export type Idea = { name: string; state?: string }

export type Extraction = { clues: Clue[]; follow_up: string }

export type Status = 'match' | 'conflict' | 'unknown'
export type Evidence = { clue_id: string; status: Status; points: number; detail: string }
export type Place = {
  place_id: string
  name: string
  name_local?: string | null
  kind: string
  state: string
  lat: number
  lon: number
  score: number
  evidence: Evidence[]
}
export type SearchResult = { considered: number; results: Place[] }
