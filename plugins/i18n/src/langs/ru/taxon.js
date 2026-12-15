// botanical-name templates on ru.wikipedia - the names they print, in plaintext
// https://ru.wikipedia.org/wiki/Шаблон:Bt-latrus

// ({{!}} is already a pipe by the time a handler runs, so 'Бредина{{!}}бредины' arrives as two names)
const positionals = (parse, tmpl) => (parse(tmpl).list || []).map((s) => String(s).trim()).filter((s) => s)

// {{bt-latrus|Salix caprea|Бредина|Ива козья}} → Salix caprea — Бредина, или Ива козья
const latrus = (tmpl, parse) => {
  const obj = parse(tmpl)
  const [latin, ...russian] = positionals(parse, tmpl)
  if (!latin) {
    return { data: null, replacement: '' }
  }
  let str = obj.aut ? `${latin} ${obj.aut}` : latin
  if (russian.length > 0) {
    str += ` — ${russian.join(', или ')}`
  }
  return { data: null, replacement: str }
}

// {{bt-ruslat|ива ушастая|Salix aurita|L.}} → ива ушастая (Salix aurita L.)
const ruslat = (tmpl, parse) => {
  const [russian, latin, author] = positionals(parse, tmpl)
  if (!latin) {
    return { data: null, replacement: russian || '' }
  }
  const inside = author ? `${latin} ${author}` : latin
  return { data: null, replacement: `${russian} (${inside})` }
}

// {{bt|Vimen|Raf.}} → Vimen Raf., {{btname|Salix viminalis}} → Salix viminalis
const name = (tmpl, parse) => {
  return { data: null, replacement: positionals(parse, tmpl).join(' ') }
}

export default {
  'bt-latrus': latrus,
  'bt-ruslat': ruslat,
  'bt': name,
  'btname': name,
}
