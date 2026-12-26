/** The landscape on the opening page. It goes away once someone starts writing, so it cannot suggest a detail. */
export default function Scene() {
  return (
    <div className="scene torn">
      <div className="world">
        <picture>
          <source media="(max-width: 56rem)" srcSet="/scene-small.webp" />
          <img src="/scene.webp" alt="" />
        </picture>
        <svg className="route" viewBox="0 0 1500 1000" aria-hidden="true">
          <path d="M650 610C690 720 900 735 984 622" />
          <circle cx="650" cy="610" r="7" />
          <circle cx="984" cy="622" r="7" />
        </svg>
        <span className="label" style={{ left: '43.3%', top: '58.5%' }}>Burhanpur station</span>
        <span className="label" style={{ left: '65.6%', top: '59.7%' }}>Ganesh Talai</span>
      </div>
    </div>
  )
}
