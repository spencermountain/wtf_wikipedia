import { folderDisplay } from '../../../world/templates/index.ts'
import { getDefaultWorld } from '../../../world/_default.ts'
import type { DisplayMode, DocInfo } from '../../../types/index.ts'

// how a template sits on the page. the world's display map wins, by kind then by name,
// then a handler's own .display, then the folder the built-in ships in.
// anything else - unknown templates, plugin ones - is inline when it rendered text, and none when it did not
const displayOf = (kind: string | null, name: string, handler: any, opts: DocInfo = {}, text = ''): DisplayMode => {
  const map = (opts.world || getDefaultWorld()).display || {}
  if (kind && Object.hasOwn(map, kind)) {
    return map[kind]
  }
  if (Object.hasOwn(map, name)) {
    return map[name]
  }
  if (handler?.display) {
    return handler.display
  }
  // a plugin handler that stands for a core template, like an i18n alias, carries that template as its kind
  const folder = folderDisplay(name) || (kind ? folderDisplay(kind) : null)
  if (folder) {
    return folder
  }
  return text === '' ? 'none' : 'inline'
}

export default displayOf
