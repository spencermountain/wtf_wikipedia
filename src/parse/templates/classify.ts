import type { TemplateData } from '../../types/index.ts'

// a record with a format is a reference - a citation or a footnote; everything else, infoboxes included, is a template
const sortOut = (templates: TemplateData[]) => {
  const res = { references: [], others: [] }
  templates.forEach((obj) => {
    if (obj.format) {
      res.references.push(obj)
    } else {
      res.others.push(obj)
    }
  })
  return res
}

export default sortOut
