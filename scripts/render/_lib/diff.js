// word-level diff of two plaintexts, as [{t:'eq'|'del'|'ins', w:word}]
// paragraphs that appear once on each side anchor the alignment, so a dropped
// paragraph cannot knock the rest of the section out of step; myers runs on the gaps

// nbsp and whitespace runs collapse to one space unless strict
const tokenize = (text, strict) => {
  const str = strict ? text : text.replace(/\u00a0/g, ' ')
  return str.split(/\s+/).filter(Boolean)
}

const paragraphs = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean)

// longest increasing subsequence on .b (patience)
const increasing = (pairs) => {
  const tails = []
  const prev = new Array(pairs.length)
  const at = []
  pairs.forEach((p, i) => {
    let lo = 0
    let hi = tails.length
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (pairs[tails[mid]].b < p.b) {
        lo = mid + 1
      } else {
        hi = mid
      }
    }
    prev[i] = lo > 0 ? tails[lo - 1] : -1
    tails[lo] = i
    at[lo] = i
  })
  const out = []
  let k = tails.length ? tails[tails.length - 1] : -1
  while (k >= 0) {
    out.push(pairs[k])
    k = prev[k]
  }
  return out.reverse()
}

// paragraphs present exactly once in both lists, as [{a, b}] index pairs in order
const anchors = (as, bs) => {
  const count = (list) => {
    const m = new Map()
    list.forEach((p, i) => {
      m.set(p, m.has(p) ? -1 : i)
    })
    return m
  }
  const ca = count(as)
  const cb = count(bs)
  const pairs = []
  as.forEach((p, i) => {
    const j = cb.get(p)
    if (ca.get(p) === i && j !== undefined && j >= 0) {
      pairs.push({ a: i, b: j })
    }
  })
  // keep the longest increasing run of b, so anchors never cross
  return increasing(pairs)
}

const backtrack = (a, b, trace, offset) => {
  const ops = []
  let x = a.length
  let y = b.length
  for (let d = trace.length - 1; d >= 0; d -= 1) {
    const v = trace[d]
    const k = x - y
    let prevK
    if (k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])) {
      prevK = k + 1
    } else {
      prevK = k - 1
    }
    const prevX = v[offset + prevK]
    const prevY = prevX - prevK
    while (x > prevX && y > prevY) {
      x -= 1
      y -= 1
      ops.push({ t: 'eq', w: a[x] })
    }
    if (d > 0) {
      if (x === prevX) {
        y -= 1
        ops.push({ t: 'ins', w: b[y] })
      } else {
        x -= 1
        ops.push({ t: 'del', w: a[x] })
      }
    }
  }
  return ops.reverse()
}

// classic myers; past maxD the gap is reported as one replacement
const myers = (a, b, maxD = 3000) => {
  const n = a.length
  const m = b.length
  if (n === 0 || m === 0) {
    return [...a.map((w) => ({ t: 'del', w })), ...b.map((w) => ({ t: 'ins', w }))]
  }
  const max = Math.min(n + m, maxD)
  const offset = max
  const v = new Int32Array(2 * max + 2)
  const trace = []
  let found = false
  for (let d = 0; d <= max && !found; d += 1) {
    trace.push(v.slice())
    for (let k = -d; k <= d; k += 2) {
      let x
      if (k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])) {
        x = v[offset + k + 1]
      } else {
        x = v[offset + k - 1] + 1
      }
      let y = x - k
      while (x < n && y < m && a[x] === b[y]) {
        x += 1
        y += 1
      }
      v[offset + k] = x
      if (x >= n && y >= m) {
        found = true
        break
      }
    }
  }
  if (!found) {
    return [...a.map((w) => ({ t: 'del', w })), ...b.map((w) => ({ t: 'ins', w }))]
  }
  return backtrack(a, b, trace, offset)
}

// a = theirs (the baseline), b = ours. 'del' is text we are missing, 'ins' is text we added
const diffWords = (theirs, ours, strict = false) => {
  const pa = paragraphs(theirs)
  const pb = paragraphs(ours)
  const ops = []
  let ia = 0
  let ib = 0
  const gap = (ea, eb) => {
    const ta = tokenize(pa.slice(ia, ea).join(' '), strict)
    const tb = tokenize(pb.slice(ib, eb).join(' '), strict)
    ops.push(...myers(ta, tb))
  }
  anchors(pa, pb).forEach(({ a, b }) => {
    gap(a, b)
    tokenize(pa[a], strict).forEach((w) => ops.push({ t: 'eq', w }))
    ia = a + 1
    ib = b + 1
  })
  gap(pa.length, pb.length)
  return ops
}

// group ops into hunks: runs of change with `context` equal words either side
const hunks = (ops, context) => {
  const out = []
  let i = 0
  while (i < ops.length) {
    if (ops[i].t === 'eq') {
      i += 1
      continue
    }
    const start = i
    // extend while the next change is within 2*context equal words
    let end = i
    let j = i
    while (j < ops.length) {
      if (ops[j].t !== 'eq') {
        end = j + 1
        j += 1
        continue
      }
      let k = j
      while (k < ops.length && ops[k].t === 'eq') {
        k += 1
      }
      if (k >= ops.length || k - j > context * 2) {
        break
      }
      j = k
    }
    const from = Math.max(0, start - context)
    const to = Math.min(ops.length, end + context)
    out.push({ ops: ops.slice(from, to), cutStart: from > 0, cutEnd: to < ops.length })
    i = end
  }
  return out
}

const counts = (ops) => {
  const c = { eq: 0, del: 0, ins: 0 }
  ops.forEach((op) => {
    c[op.t] += 1
  })
  return c
}

export { diffWords, hunks, counts, tokenize }
