import aliases from './aliases.js'
import citations from './citations.js'
import dates from './dates.js'
import taxon from './taxon.js'

const infoboxes = ['таксон']

export default {
  lang: 'ru',
  enLang: 'russian',
  category: ['к', 'категория'],
  redirect: ['перенапр', 'перенаправление'],
  stub: ['заготовка'],
  infobox: ['карточка'],
  image: ['изображение', 'файл'],
  reference: ['примечания'],
  disambig: ['неоднозначность'],
  disambigTitle: ['значения'],
  aliases,
  infoboxes,
  templates: { ...citations, ...dates, ...taxon },
}
