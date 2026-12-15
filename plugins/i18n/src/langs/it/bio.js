// https://it.wikipedia.org/wiki/Template:Bio — writes the whole first sentence of every biography on it.wikipedia:
//   {{Bio|Nome=Albert|Cognome=Einstein|Sesso=M|LuogoNascita=Ulma|GiornoMeseNascita=14 marzo|AnnoNascita=1879
//        |LuogoMorte=Princeton|GiornoMeseMorte=18 aprile|AnnoMorte=1955|Attività=fisico|Nazionalità=tedesco}}
//   → Albert Einstein (Ulma, 14 marzo 1879 – Princeton, 18 aprile 1955) è stato un fisico tedesco.

// 'un fisico', 'uno scrittore', 'una fisica', "un'attrice"
const article = (word = '', female = false) => {
  if (female) {
    return /^[aeiouàèéìòù]/i.test(word) ? `un'${word}` : `una ${word}`
  }
  if (/^(?:s[^aeiou]|gn|pn|ps|i[aeiou]|[xyz])/i.test(word)) {
    return `uno ${word}`
  }
  return `un ${word}`
}

// 'fisico', 'fisico e filosofo', 'fisico, matematico e filosofo'
const joinList = (arr) => {
  if (arr.length <= 1) {
    return arr.join('')
  }
  return arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1]
}

// 'Ulma, 14 marzo 1879'
const place = (city, dayMonth, year, alt) => {
  const when = [dayMonth, year].filter((s) => s).join(' ')
  const where = [city, alt].filter((s) => s).join(' ')
  return [where, when].filter((s) => s).join(', ')
}

const bio = (tmpl, parse) => {
  const obj = parse(tmpl)
  const female = (obj.sesso || '').toUpperCase() === 'F'
  // name
  let name = [obj.nome, obj.cognome]
  if (obj.cognomeprima) {
    name.reverse()
  }
  name = [obj.titolo, ...name, obj.postcognome].filter((s) => s).join(' ')
  if (obj.postcognomevirgola) {
    name += `, ${obj.postcognomevirgola},`
  }
  // (born – died)
  const born = place(obj.luogonascita, obj.giornomesenascita, (obj.annonascita || '') + (obj.notenascita || ''), obj.luogonascitaalt)
  const died = place(obj.luogomorte, obj.giornomesemorte, (obj.annomorte || '') + (obj.notemorte || ''), obj.luogomortealt)
  let dates = [born, died].filter((s) => s).join(' – ')
  if (obj.floruit) {
    dates = `fl. ${obj.floruit}`
  }
  dates = [obj.predata, dates].filter((s) => s).join(' ')
  let str = name
  if (dates) {
    str += ` (${dates})`
  }
  // è stato un fisico tedesco
  if (obj.fineincipit) {
    str += ` ${obj.fineincipit}`
  } else {
    const dead = died !== ''
    let verb = dead ? 'è stato' : 'è'
    if (dead && female) {
      verb = 'è stata'
    }
    let jobs = [obj.attività, obj.attività2, obj.attività3].filter((s) => s)
    let doing = joinList(jobs)
    if (obj.attivitàaltre) {
      doing += ` ${obj.attivitàaltre}`
    }
    let nation = obj.nazionalità || ''
    if (obj.nazionalitànaturalizzato) {
      nation += ` naturalizzato ${obj.nazionalitànaturalizzato}`
    }
    const who = obj.preattività ? `${obj.preattività} ${doing}` : `${verb} ${article(doing, female)}`
    str += ' ' + [who, nation, obj.postnazionalità].filter((s) => s).join(' ')
  }
  if (obj.punto !== 'no') {
    str += '.'
  }
  return { data: obj, replacement: str }
}
bio.kind = 'bio'

export default bio
