import type { TemplateData } from '../../types/index.ts'

// infoboxes are templates of kind 'infobox'. one nested inside another - by a
// subbox flag, or by sitting within its parent's wikitext - belongs to its parent
const isInfobox = (t: TemplateData) => t.kind === 'infobox' && t.data?.subbox?.text !== 'yes'

const topInfoboxes = (templates: TemplateData[]) => {
  const boxes = templates.filter(isInfobox)
  return boxes.filter((box) => !boxes.some((other) => other !== box && other.wiki.includes(box.wiki)))
}

export default topInfoboxes
