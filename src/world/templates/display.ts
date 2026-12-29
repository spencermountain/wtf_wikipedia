import type { DisplayMode } from '../../types/index.ts'
// how a template sits on the page, by kind or name - a built-in otherwise says so by the folder it ships in
const display: Record<string, DisplayMode> = {
  infobox: 'block',
  hatnote: 'block',
  gallery: 'block',
  'election box': 'block',
  'game log section': 'block',
  'mma record start': 'block',
  'nba coach statistics': 'block',
  'nba player statistics': 'block',
  'nba roster statistics': 'block',
  // lists that render as a <div> - collapsible list also covers ubl and ublist, plainlist covers flatlist
  'collapsible list': 'block',
  plainlist: 'block',
  hlist: 'block',
  // boxes we do not parse, confirmed by scripts/inline-block against Wikipedia's rendering
  'authority control': 'block',
  navbox: 'block',
  navboxes: 'block',
  refbegin: 'block',
  listen: 'block',
  'chess diagram': 'block',
  'image label small': 'block',
  // visible, though it renders no text
  chem: 'inline',
}
export default display
