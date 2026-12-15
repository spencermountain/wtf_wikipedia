// https://zh.wikipedia.org/wiki/Template:Bd — birth and death dates in a biography's lead
//   {{bd|1893年|12月26日|1976年|9月9日}} → 1893年12月26日—1976年9月9日
//   {{bd|1953年|6月15日}}               → 1953年6月15日—   (still living)
const bd = (tmpl, parse) => {
  const obj = parse(tmpl, ['birthYear', 'birthDay', 'deathYear', 'deathDay'])
  const born = (obj.birthYear || '') + (obj.birthDay || '')
  const died = (obj.deathYear || '') + (obj.deathDay || '')
  return { data: obj, replacement: `${born}—${died}` }
}
bd.kind = 'date'

export default bd
