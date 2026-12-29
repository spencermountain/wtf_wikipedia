import { folderDisplay } from '../../../world/templates/index.ts'
import { getDefaultWorld } from '../../../world/_default.ts'
import type { DisplayMode, DocInfo } from '../../../types/index.ts'

// how a template sits on the page. the world's display map wins, by kind then by name,
// then a handler's own .display, then the folder the built-in ships in. unknown templates are inline
const displayOf = (kind: string | null, name: string, handler: any, opts: DocInfo = {}): DisplayMode => {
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
  return folderDisplay(name)
}

export default displayOf
