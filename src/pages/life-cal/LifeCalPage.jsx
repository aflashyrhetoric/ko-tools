import { memo, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import BackLink from '../../BackLink'
import { lifeSpan, parseDate, parsePopulation, parseSex, toIso } from './lifecal'
import { POPULATIONS, SEXES } from './lifetables'
import './lifecal.css'

const OTHER_PARAMS = new Set(['sex', 'pop'])

// The birth date from the URL: ?date=1990-01-15, or any other param key/value that parses as a
// date (so ?1/15/1990 works too). ?sex=male|female and ?pop=<POPULATIONS key> pick the life table.
function dateFromParams(params) {
  const named = params.get('date')
  if (named) return parseDate(named)
  for (const [key, value] of params) {
    if (OTHER_PARAMS.has(key)) continue
    const parsed = parseDate(value) ?? parseDate(key)
    if (parsed) return parsed
  }
  return null
}

const DayGrid = memo(function DayGrid({ total, todayIndex }) {
  const boxes = new Array(total)
  for (let i = 0; i < total; i++) {
    const cls = i < todayIndex ? 'lc-day past' : i === todayIndex ? 'lc-day today' : 'lc-day'
    boxes[i] = <span key={i} className={cls} />
  }
  return (
    <div className="lc-grid" role="img" aria-label={`${total.toLocaleString()} days`}>
      {boxes}
    </div>
  )
})

export default function LifeCalPage() {
  const [params, setParams] = useSearchParams()
  const birth = useMemo(() => dateFromParams(params), [params])
  const [text, setText] = useState(() => (birth ? `${birth.m}/${birth.d}/${birth.y}` : ''))
  const [error, setError] = useState('')

  const sex = parseSex(params.get('sex'))
  const population = parsePopulation(params.get('pop'))
  const span = useMemo(
    () => (birth ? lifeSpan(birth, { sex, population }) : null),
    [birth, sex, population],
  )

  // Selectors apply immediately, keeping the rest of the URL.
  function setParam(key, value) {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set(key, value)
      return next
    }, { replace: true })
  }

  function onSubmit(e) {
    e.preventDefault()
    const parsed = parseDate(text)
    if (!parsed) {
      setError('Couldn’t read that date. Try something like 1/15/1990.')
      return
    }
    setError('')
    setParams({ date: toIso(parsed), sex, pop: population })
  }

  return (
    <main className="app">
      <header>
        <BackLink />
        <h1>Life calendar</h1>
        <p className="sub">
          One box per day from your birth to your expected age at death, from CDC life tables.
        </p>
      </header>

      <form className="lc-form" onSubmit={onSubmit}>
        <label className="field">
          <span>Birth date</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="1/15/1990"
            value={text}
            autoFocus={!birth}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <div className="lc-selects">
          <label className="field">
            <span>Sex</span>
            <select value={sex} onChange={(e) => setParam('sex', e.target.value)}>
              {Object.entries(SEXES).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Population</span>
            <select value={population} onChange={(e) => setParam('pop', e.target.value)}>
              {Object.entries(POPULATIONS).map(([k, p]) => (
                <option key={k} value={k}>{p.label}</option>
              ))}
            </select>
          </label>
        </div>
        {error && <p className="warn" role="alert">{error}</p>}
      </form>

      {span && span.future && (
        <p className="warn" role="alert">That date is in the future.</p>
      )}

      {span && !span.future && (
        <section className="results">
          <p className="lc-pct">
            <b>{span.remainingPct.toFixed(1)}%</b> of life remaining
          </p>
          <p className="lc-meta">
            {span.lived.toLocaleString()} days lived · {(span.total - span.lived).toLocaleString()} to go
            <br />
            Expected age at death: <b>{span.expectedAge.toFixed(1)}</b>
            {span.ageYears >= 1 && (
              <>
                {' '}(up from {span.expectedAtBirth.toFixed(1)} at birth, since you’ve already reached{' '}
                {Math.floor(span.ageYears)})
              </>
            )}
            {POPULATIONS[population].note && (
              <>
                <br />
                {POPULATIONS[population].note}
              </>
            )}
          </p>
          <DayGrid total={span.total} todayIndex={span.todayIndex} />
        </section>
      )}
    </main>
  )
}
