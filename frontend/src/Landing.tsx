import Icon from './Icon'
import { SAMPLES, type Sample } from './samples'

export default function Landing(props: { onStart: () => void; onSample: (s: Sample) => void }) {
  return (
    <div className="landing">
      <section className="pitch">
        <h1>
          <span>Somewhere on this map</span> is home.
        </h1>
        <p className="lead">
          HomeTrace turns the pieces a lost child remembers into a short list of places that could be home, with the
          reasons for every one.
        </p>
        <button className="primary big" onClick={props.onStart}>
          Tell your story <Icon name="arrow" />
        </button>
        <div className="samples">
          <span id="try">Or open a story we wrote</span>
          <ul aria-labelledby="try">
            {SAMPLES.map((s) => (
              <li key={s.label}>
                <button className="chip" onClick={() => props.onSample(s)}>
                  {s.label} <small>{s.language}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="saroo glass" aria-label="Why this matters">
        <p>
          Saroo Brierley was five when a train took him away from home. He searched satellite maps by hand for years,
          because the names he remembered were not quite the names on the boards.{' '}
          <a href="https://blog.google/products/earth/a-long-way-home-with-help-from-google/" target="_blank" rel="noreferrer">
            Read his story
          </a>
        </p>
        <dl>
          <div><dt>Places searched</dt><dd>64,858</dd></div>
          <div><dt>Stations</dt><dd>1,422</dd></div>
          <div><dt>States so far</dt><dd>2</dd></div>
        </dl>
      </section>
    </div>
  )
}
