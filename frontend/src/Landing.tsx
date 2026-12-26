import { SAMPLES, type Sample } from './samples'
import Scene from './Scene'

export default function Landing(props: { onStart: () => void; onSample: (s: Sample) => void }) {
  return (
    <div className="stage">
      <Scene />
      <div className="pill tint">
        <span>HomeTrace</span>
        <button className="black" onClick={props.onStart}>Tell your story</button>
        <span>Madhya Pradesh and Maharashtra</span>
      </div>

      <section className="side">
        <div className="card hello">
          <h1>Somewhere on this map is home.</h1>
          <p>
            HomeTrace turns the pieces a lost child remembers into a short list of places that could be home, with the
            reasons for every one.
          </p>
          <button className="black wide" onClick={props.onStart}>Tell your story</button>
        </div>
        <h2 id="try">Or open a story we wrote</h2>
        <ul className="stats" aria-labelledby="try">
          {SAMPLES.map((s) => (
            <li key={s.label}>
              <button className="card" onClick={() => props.onSample(s)}>
                {s.label} <small>{s.language}</small>
              </button>
            </li>
          ))}
        </ul>
        <div className="card">
          <h2>Why we made it</h2>
          <p>
            Saroo Brierley was five when a train took him away from home. He searched satellite maps by hand for years,
            because the names he remembered were not quite the names on the boards.{' '}
            <a href="https://blog.google/products/earth/a-long-way-home-with-help-from-google/" target="_blank" rel="noreferrer">
              Read his story
            </a>
          </p>
        </div>
      </section>

      <div className="deck">
        <section className="tint">
          <h2>Saroo’s names <small>• what he heard</small></h2>
          <dl>
            <div><dt>“Berampur”</dt><dd>Burhanpur <span lang="hi">बुरहानपुर</span></dd></div>
            <div><dt>“Ginestlay”</dt><dd>Ganesh Talai <span lang="hi">गणेश तलाई</span></dd></div>
          </dl>
        </section>
        <section className="tint">
          <h2>Searched <small>• from OpenStreetMap</small></h2>
          <dl>
            <div><dt>Towns and villages</dt><dd>64,858</dd></div>
            <div><dt>Stations</dt><dd>1,422</dd></div>
          </dl>
        </section>
        <section className="tint">
          <h2>Need help now?</h2>
          <dl>
            <div><dt>Child helpline</dt><dd><a href="tel:1098">1098</a></dd></div>
            <div><dt>Emergency</dt><dd><a href="tel:112">112</a></dd></div>
          </dl>
        </section>
      </div>
    </div>
  )
}
