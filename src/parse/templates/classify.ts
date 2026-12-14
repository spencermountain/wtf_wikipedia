import type { TemplateData } from '../../types/index.ts'

const referenceKinds = new Set(['citation', 'refn', 'sfn', 'harvnb', 'source'])

// citations are references; everything else, infoboxes included, is a template
const sortOut = (templates: TemplateData[]) => {
  const res = { references: [], others: [] }
  templates.forEach((obj) => {
    if (referenceKinds.has(obj.kind)) {
      res.references.push(obj)
    } else {
      res.others.push(obj)
    }
  })
  return res
}

export default sortOut
