import test from 'tape'
import wtf from '../../lib/index.js'

const RealDate = globalThis.Date

// render a template as if it were 1am (UTC) on the given day
const textOn = (today, str) => {
  const now = RealDate.parse(`${today}T01:00:00Z`)
  globalThis.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [now]))
    }
  }
  try {
    return wtf(str).text()
  } finally {
    globalThis.Date = RealDate
  }
}

test('time ago - counts calendar units', (t) => {
  const arr = [
    // today, date, result
    ['2026-06-15', '2026-06-15', '0 days ago'],
    ['2026-06-15', '2026-06-14', '1 day ago'],
    ['2026-06-15', '2026-06-08', '1 week ago'],
    ['2026-06-15', '2026-05-16', '4 weeks ago'],
    ['2026-07-15', '2026-06-15', '1 month ago'],
    ['2026-06-15', '2025-06-16', '11 months ago'],
    ['2026-06-15', '2025-06-15', '1 year ago'],
    ['2026-06-15', '2024-06-15', '2 years ago'],
    // around a leap day
    ['2024-06-15', '2023-06-16', '11 months ago'],
    ['2024-06-15', '2023-06-15', '1 year ago'],
    ['2025-02-28', '2024-02-29', '11 months ago'],
    ['2025-03-01', '2024-02-29', '1 year ago'],
    // end of a month
    ['2026-02-28', '2026-01-31', '4 weeks ago'],
    ['2026-03-01', '2026-01-31', '1 month ago'],
    ['2026-03-02', '2025-12-31', '2 months ago'],
    // future
    ['2026-06-15', '2026-06-16', '1 day from now'],
    ['2026-06-15', '2026-07-15', '1 month from now'],
    ['2026-06-15', '2027-06-15', '1 year from now'],
  ]
  arr.forEach(([today, date, want]) => {
    t.equal(textOn(today, `{{time ago|${date}}}`), want, `${date}, on ${today}`)
  })
  t.end()
})

test('start date and age - first anniversary', (t) => {
  t.equal(textOn('2026-06-15', '{{start date and age|2025|6|15}}'), 'June 15, 2025; 1 year ago', 'one year')
  t.end()
})
