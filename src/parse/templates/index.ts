import defaults from '../../_lib/defaults.ts'
import classify from './classify.ts'
import type { DocInfo } from '../../types/index.ts'
import allTemplates from './find/index.ts'

//find + parse all templates in the section
const process = (wiki: string, opts: DocInfo = defaults) => {
  const { templates, sequence, placements } = allTemplates(wiki, opts)
  const { references, others } = classify(templates)
  return {
    references,
    templates: others,
    sequence,
    placements,
    // the rendered text, for callers with no parts to split - a heading, say
    remaining: sequence.map((item) => item.text || '').join(''),
  }
}

export default process
