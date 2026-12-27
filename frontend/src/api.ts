import type { Clue, Extraction, Idea, SearchResult } from './types'

async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })
  } catch (e) {
    if (signal?.aborted) throw e
    throw new Error('We could not connect. Check your internet and try again.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) {
    if (typeof data?.detail === 'string') throw new Error(data.detail)
    if (res.status === 429) throw new Error('Too many requests. Please wait a minute and try again.')
    throw new Error('Something went wrong on our side. Please try again.')
  }
  return data
}

/** Who runs the AI model: "google" on the public demo, "own" when it runs on our machine. */
export const whoRunsAI = (): Promise<string | null> =>
  fetch('/api/about').then((r) => r.json()).then((d) => d.ai ?? null).catch(() => null)

export const extract = (story: string) => post<Extraction>('/api/extract', { story })

export const suggest = (story: string) => post<{ suggestions: Idea[] }>('/api/suggest', { story })

export const search = (clues: Clue[], rejected: string[], suggestions: Idea[], signal?: AbortSignal) =>
  post<SearchResult>('/api/search', { clues, rejected, suggestions }, signal)
