import { AI_IDEA, BY_HAND, TYPE_LABEL, describe, title } from './clues'
import type { Clue, Evidence, Place, SearchResult } from './types'

const WORD = { match: 'Fits', conflict: 'Does not fit', unknown: 'Unknown' }
const ICON = { match: '✓', conflict: '✕', unknown: '?' }
const ORDER = ['match', 'conflict', 'unknown']
const inOrder = (list: Evidence[]) => [...list].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))
const word = (e: Evidence) => (e.clue_id === AI_IDEA ? 'AI idea' : WORD[e.status])
const LIMITS = [
  'These places are leads to check. They are possible matches and none of them has been confirmed.',
  'Points show how well a place fits the clues. They are not a chance or a percentage.',
  'The search covers Madhya Pradesh and Maharashtra only. Home could be somewhere else.',
  'The map data (OpenStreetMap) is incomplete, mostly in villages. "Unknown" means the map does not show it, not that it is not there.',
  'Some places may be ideas from an AI. They are marked "AI idea" and were found on the map, but the person did not name them.',
  'Childhood memories of names, distances and times are often wrong.',
  'Only the police or child-welfare staff, with DNA tests, can confirm a family.',
]

export function asText(story: string, clues: Clue[], result: SearchResult, rejected: Place[], date: string): string {
  const out = [`HOMETRACE CLUE FILE`, date, '', 'IMPORTANT', ...LIMITS.map((l) => `- ${l}`), '']
  if (story) out.push('THE STORY, IN THE PERSON\'S OWN WORDS', story, '')
  out.push('CLUES')
  for (const c of clues) {
    out.push(`- ${TYPE_LABEL[c.type]}: ${title(c)} (${describe(c, clues)})${c.certainty === 'unsure' ? ' [not sure]' : ''}`)
    out.push(`  ${c.quote === BY_HAND ? c.quote : `Their words: "${c.quote}"`}`)
  }
  out.push('', `POSSIBLE PLACES (${result.considered} places checked)`)
  result.results.forEach((p, i) => {
    out.push(`${i + 1}. ${p.name}${p.name_local ? ` / ${p.name_local}` : ''}, ${p.kind}, ${p.state} (${Math.round(p.score)} points; ${p.lat.toFixed(2)}, ${p.lon.toFixed(2)})`)
    for (const e of p.evidence) if (clues.find((c) => c.id === e.clue_id)?.type !== 'note') out.push(`   ${word(e)}: ${e.detail}`)
  })
  if (rejected.length) out.push('', `The person said it is not: ${rejected.map((p) => p.name).join(', ')}`)
  out.push('', 'WHO CAN HELP', 'Child helpline: 1098', 'Emergency: 112', 'Mission Vatsalya portal: https://missionvatsalya.wcd.gov.in', '', 'Map data © OpenStreetMap contributors')
  return out.join('\r\n')
}

export default function ClueFile(props: { story: string; clues: Clue[]; result: SearchResult; rejected: Place[]; busy: boolean; error: string }) {
  const { story, clues, result, rejected } = props
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

  function download() {
    // The first character tells Windows the file is UTF-8, so Hindi opens correctly.
    const url = URL.createObjectURL(new Blob(['\ufeff' + asText(story, clues, result, rejected, date)], { type: 'text/plain;charset=utf-8' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'hometrace-clue-file.txt' })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const isNote = (id: string) => clues.find((c) => c.id === id)?.type === 'note'

  return (
    <article className="file">
      <header className="file-head glass">
        <div>
          <p className="small">{date}</p>
          <h1>HomeTrace clue file</h1>
          <p>
            This person was separated from their family as a child. This file lists what they remember about
            home, and places that could match. It was made with HomeTrace, a map search for childhood memories.
          </p>
        </div>
        <div className="file-tools">
          <button className="primary" disabled={props.busy} onClick={() => window.print()}>{props.busy ? 'Updating the places…' : 'Print or save as PDF'}</button>
          <button className="ghost" disabled={props.busy} onClick={download}>Download as text</button>
          {props.error && <p className="error" role="alert">This list may be out of date. {props.error}</p>}
          <p className="small">This file is made on your device. It holds a private story, so share it with care.</p>
        </div>
      </header>
      <section className="limits glass">
        <h2>Please read first</h2>
        <ul>{LIMITS.map((l) => <li key={l}>{l}</li>)}</ul>
      </section>
      <div className="file-memory">
        {story && (
          <section className="glass">
            <h2>The story, in their own words</h2>
            <blockquote>{story}</blockquote>
          </section>
        )}
        <section className="glass">
          <h2>Clues</h2>
          <table className="file-clues">
            <thead>
              <tr><th scope="col">Clue</th><th scope="col">What it means</th><th scope="col">Their words</th><th scope="col">Sure?</th></tr>
            </thead>
            <tbody>
              {clues.map((c) => (
                <tr key={c.id}>
                  <th scope="row">{title(c)} <small>{TYPE_LABEL[c.type]}</small></th>
                  <td>{describe(c, clues)}</td>
                  <td>{c.quote === BY_HAND ? c.quote : `“${c.quote}”`}</td>
                  <td>{c.certainty === 'unsure' ? 'Not sure' : 'Sure'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <section className="file-results">
        <h2>Possible places</h2>
        <p>{result.considered.toLocaleString('en-IN')} places were checked. These fit best, in order.</p>
        <ol className="file-places">
          {result.results.map((p, i) => (
            <li key={p.place_id} className="glass">
              <div className="file-place">
                <span className="rank">{i + 1}</span>
                <span className="who">
                  <b>{p.name}</b> {p.name_local && <span>{p.name_local}</span>}
                  <small>{p.kind}, {p.state}</small>
                </span>
                <span className="score">{Math.round(p.score)} <small>points</small></span>
              </div>
              <ul className="evidence">
                {inOrder(p.evidence.filter((e) => !isNote(e.clue_id))).map((e) => (
                  <li key={e.clue_id} className={e.status}>
                    <span className="icon" aria-hidden="true">{ICON[e.status]}</span>
                    <span><strong>{word(e)}</strong> {e.detail}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        {rejected.length > 0 && <p>The person said it is not: {rejected.map((p) => p.name).join(', ')}.</p>}
      </section>
      <Help />
    </article>
  )
}

function Help() {
  return (
    <section className="help glass">
      <h2>Who can help</h2>
      <ul>
        <li><a href="tel:1098"><b>1098</b></a> Child helpline</li>
        <li><a href="tel:112"><b>112</b></a> Emergency</li>
        <li>
          <a href="https://missionvatsalya.wcd.gov.in" target="_blank" rel="noreferrer"><b>Mission Vatsalya</b></a>{' '}
          Government portal for missing and found children
        </li>
      </ul>
      <p>A match here is a lead. Please let the police or child-welfare staff check it before you contact or visit anyone.</p>
    </section>
  )
}
