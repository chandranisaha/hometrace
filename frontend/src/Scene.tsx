/** The landscape behind every step except the map. Its details are blurred once someone starts writing. */
export default function Scene({ clear }: { clear: boolean }) {
  return (
    <div className={`scene ${clear ? 'clear' : ''}`} aria-hidden={!clear}>
      <div className="world">
        <picture>
          <source media="(max-width: 56rem)" srcSet="/scene-small.webp" />
          <img src="/scene.webp" alt="" />
        </picture>
        {clear && (
          <>
            <svg className="route" viewBox="0 0 1500 1000" aria-hidden="true">
              <path d="M668 598C740 700 890 690 984 622" />
            </svg>
            <Callout x={44.5} y={59.8} heard="Berampur" local="बुरहानपुर" real="Burhanpur" note="The station he remembered" />
            <Callout x={65.9} y={61.6} heard="Ginestlay" local="गणेश तलाई" real="Ganesh Talai" note="The place he called home" low />
          </>
        )}
      </div>
    </div>
  )
}

function Callout(p: { x: number; y: number; heard: string; local: string; real: string; note: string; low?: boolean }) {
  return (
    <div className={`callout ${p.low ? 'low' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
      <div className="tag glass">
        <span className="small">{p.note}</span>
        <span className="heard">“{p.heard}”</span>
        <span className="board">
          <span lang="hi">{p.local}</span>
          <b>{p.real}</b>
        </span>
      </div>
    </div>
  )
}
