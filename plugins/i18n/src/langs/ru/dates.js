// https://ru.wikipedia.org/wiki/Шаблон:ДатаРождения — a day, a numeric month and a year
//   {{ДатаРождения|7|10|1952}} → 7 октября 1952
//   {{ДатаСмерти|||1950}}      → 1950
// ({{дата рождения}} with a space is a different template: it is an alias of {{birth date and age}})
// old-style (julian) params 4-6 are kept as data but not rendered
const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

const date = (tmpl, parse) => {
  const obj = parse(tmpl, ['day', 'month', 'year', 'oldDay', 'oldMonth', 'oldYear'])
  let year = obj.year || ''
  if (/^-\d+$/.test(year)) {
    year = `${year.slice(1)} до н. э.`
  }
  const month = months[Number(obj.month) - 1] || ''
  const str = [obj.day, month, year].filter((s) => s).join(' ')
  return { data: obj, replacement: str }
}
date.kind = 'date'

export default {
  'датарождения': date,
  'датасмерти': date,
}
