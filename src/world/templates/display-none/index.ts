import fns from './functions.ts'

let templates = {
  //https://en.wikipedia.org/wiki/Category:External_link_templates
  'hollywood walk of fame': ['name'],
  rp: ['page'],
  'short description': ['description', 'noreplace'],
  'coord missing': ['region'],
  'taxon info': ['taxon', 'item'], //https://en.wikipedia.org/wiki/Template:Taxon_info
  geo: ['lat', 'lon', 'zoom'], //https://en.wikivoyage.org/wiki/Template:Geo
}

templates = Object.assign(templates, fns)

export default templates
