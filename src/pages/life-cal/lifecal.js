import { DEFAULT_POPULATION, POPULATIONS, SEXES } from './lifetables.js'

const DAY_MS = 86_400_000
const YEAR_DAYS = 365.2425

// Days since the Unix epoch for a calendar date. UTC avoids DST shifting a day.
const dayNumber = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY_MS)

function validDate(y, m, d) {
  if (!(y >= 1000 && y <= 9999 && m >= 1 && m <= 12 && d >= 1)) return null
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? { y, m, d } : null
}

// Accepts M/D/YYYY (also with - or . separators, and 2-digit years), YYYY-MM-DD,
// or anything Date.parse understands, e.g. "Jan 15 1990".
export function parseDate(input) {
  const s = String(input ?? '').trim()
  if (!s) return null

  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/)
  if (m) return validDate(+m[1], +m[2], +m[3])

  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/)
  if (m) {
    let y = +m[3]
    if (m[3].length === 2) {
      const thisYear = new Date().getFullYear()
      y += 2000
      if (y > thisYear) y -= 100
    }
    return validDate(y, +m[1], +m[2])
  }

  const t = Date.parse(s)
  if (Number.isNaN(t)) return null
  const dt = new Date(t)
  return validDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate())
}

export const toIso = ({ y, m, d }) =>
  `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`

export const parseSex = (v) => (v in SEXES ? v : 'male')
export const parsePopulation = (v) => (v in POPULATIONS ? v : DEFAULT_POPULATION)

// Expected age at death for someone who has reached `age` (fractional years): age + e(age).
// Surviving raises this: e.g. a non-Hispanic Asian man expects 82.3 years at birth, but
// 87.2 once he reaches 70. e(x) is interpolated linearly between whole ages.
export function expectedAgeAtDeath(table, age) {
  if (age >= 100) return age + table[100]
  const i = Math.floor(age)
  const e = table[i] + (age - i) * (table[i + 1] - table[i])
  return age + e
}

// Day counts from birth to the expected date of death given survival to today, and where today
// falls in that range.
export function lifeSpan(birth, { sex, population }, now = new Date()) {
  const table = POPULATIONS[population][sex]
  const start = dayNumber(birth.y, birth.m, birth.d)
  const today = dayNumber(now.getFullYear(), now.getMonth() + 1, now.getDate())
  const ageYears = Math.max(today - start, 0) / YEAR_DAYS
  const expectedAge = expectedAgeAtDeath(table, ageYears)
  const total = Math.max(Math.round(expectedAge * YEAR_DAYS), 1)
  const lived = Math.min(Math.max(today - start, 0), total)
  return {
    total,
    lived,
    todayIndex: today - start, // may be outside 0..total-1
    remainingPct: ((total - lived) / total) * 100,
    future: today < start,
    ageYears,
    expectedAge,
    expectedAtBirth: table[0],
  }
}
