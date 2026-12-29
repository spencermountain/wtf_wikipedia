import { withChildren, maxCandidates, templateData } from '../_lib.js'
import buildGame, { parseScore, sameTeam, parseAttendance } from './game.js'
import rowGroups from './rows.js'
import { finish } from './games.js'

// soccer seasons record each match as a {{football box}} template, not a table row
const boxNames = ['football box collapsible', 'footballbox collapsible', 'football box', 'footballbox']

// every match-box under a section, with a `skip` regex dropping matching subtrees
const collectBoxes = function (doc, section, skip) {
  const boxes = []
  let skipBelow = null
  withChildren(doc, section).forEach((s, i) => {
    if (i > 0 && skip) {
      if (skipBelow !== null && s.depth() > skipBelow) {
        return
      }
      skipBelow = null
      if (skip.test(s.title())) {
        skipBelow = s.depth()
        return
      }
    }
    boxNames.forEach((name) => {
      s.templates(name).forEach((t) => boxes.push(templateData(t)))
    })
  })
  return boxes
}

const outcomes = { w: 'win', l: 'loss', d: 'tie', t: 'tie' }

// flag icons ride along on european opponents - '🇪🇸 Barcelona' → 'Barcelona'
const cleanName = function (str = '') {
  return String(str)
    .replace(/[^\p{L}\p{N} .&'()-]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim()
}

// one {{football box}} → one game
const buildMatch = function (data, ctx) {
  if (!data.team1 && !data.team2) {
    return null
  }
  const game = {
    date: ctx.dateYear ? ctx.dateYear(data.date || '', ctx.year) : data.date || '',
    opponent: '',
    home: null,
    outcome: outcomes[String(data.result || '').trim().toLowerCase()] || null,
    result: null,
  }
  // team1 is the home side
  if (sameTeam(data.team1, ctx.team)) {
    game.home = true
  } else if (sameTeam(data.team2, ctx.team)) {
    game.home = false
  }
  const opp = cleanName(game.home === false ? data.team1 : data.team2)
  game.opponent = ctx.fullName ? ctx.fullName(opp) : opp
  const score = parseScore(data.score)
  if (score && game.home !== null) {
    game.result = game.home ? { us: score[0], them: score[1] } : { us: score[1], them: score[0] }
    // an unequal score settles it - `result` letters are sometimes written from
    // the home side's perspective. a drawn score keeps the letter (penalty shootouts)
    if (score[0] !== score[1]) {
      game.outcome = game.result.us > game.result.them ? 'win' : 'loss'
    } else if (game.outcome === null) {
      game.outcome = 'tie'
    }
  }
  game.win = game.outcome === null ? null : game.outcome === 'win'
  if (data.round) {
    game.round = data.round
  }
  if (data.stadium) {
    game.stadium = data.stadium
  }
  if (data.location) {
    game.location = data.location
  }
  game.attendance = parseAttendance(data.attendance || '')
  return game
}

// every match-box on the page, with `skip` dropping matching subtrees
const collectAll = function (doc, skip) {
  const boxes = []
  let skipBelow = null
  doc.sections().forEach((s) => {
    if (skip) {
      if (skipBelow !== null && s.depth() > skipBelow) {
        return
      }
      skipBelow = null
      if (skip.test(s.title())) {
        skipBelow = s.depth()
        return
      }
    }
    boxNames.forEach((name) => {
      s.templates(name).forEach((t) => boxes.push(templateData(t)))
    })
  })
  return boxes
}

const build = (boxes, ctx) => boxes.map((data) => buildMatch(data, ctx)).filter((g) => g !== null)

// all matches under the best matching section -
// or anywhere on the page, when sections don't nest the way they read
const findMatches = function (doc, ctx, titles, skip) {
  const all = doc.sections()
  // exact titles first, then a looser pass - 'Postseason playoff' still counts as 'postseason'
  for (const loose of [false, true]) {
    for (const title of titles) {
      const want = title.toLowerCase()
      const sections = all.filter((s) => {
        const t = s.title().trim().toLowerCase()
        // 'league' must not loose-match a 'League Cup' section
        if (skip && skip.test(t)) {
          return false
        }
        return loose ? t.includes(want) : t === want
      })
      for (const section of sections.slice(0, maxCandidates)) {
        const games = build(collectBoxes(doc, section, skip), ctx)
        if (games.length > 0) {
          return games
        }
      }
    }
  }
  if (skip) {
    return build(collectAll(doc, skip), ctx)
  }
  return []
}

// every cup and continental run on the page, each under its own section title
const findCompetitions = function (doc, ctx, include, skip) {
  const res = {}
  let below = null
  let tried = 0
  doc.sections().forEach((s) => {
    // a 'Final' inside an already-collected cup is not its own competition
    if (below !== null && s.depth() > below) {
      return
    }
    below = null
    const title = s.title().trim()
    if (tried >= maxCandidates || include.test(title) === false || (skip && skip.test(title))) {
      return
    }
    tried += 1
    below = s.depth()
    let games = build(collectBoxes(doc, s, skip), ctx)
    if (games.length === 0) {
      // older pages table their cup runs instead
      const rows = rowGroups(doc, s).flatMap((g) => g.rows)
      games = finish(rows.map((row) => buildGame(row, ctx)).filter((g) => g !== null))
    }
    if (games.length > 0) {
      res[title] = games
    }
  })
  return res
}

export { findMatches, buildMatch, collectBoxes, findCompetitions }
