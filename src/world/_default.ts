import type { WorldData } from '../types/index.ts'

// the shared world is held here, apart from ./index.ts, so a parser the world's templates
// import (images/parse.ts) can read it without an import cycle
let world: WorldData = {} as WorldData

const setDefaultWorld = (w: WorldData) => {
  world = w
}
const getDefaultWorld = () => world

export { setDefaultWorld, getDefaultWorld }
