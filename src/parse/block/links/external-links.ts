import type { DocInfo } from '../../../types/index.ts'
import defaults from '../../../_lib/defaults.ts'
import type { ExternalLinkData } from '../../../types/index'

// mailto: and news: take no slashes, and a link can leave out its protocol: [//example.com]
//stop at the next opening link, so that repeated unclosed ones don't each scan to the end of the line
const external_link =
  /\[((?:https?|news|ftp|gopher|irc):\/\/|(?<!\[\[)(?:(?:mailto|news):|\/\/))((?:(?!\[(?:\/\/|(?:https?|news|ftp|mailto|gopher|irc):))[^\]| ]){1,1500})([| ](?:(?!\[(?:\/\/|(?:https?|news|ftp|mailto|gopher|irc):)).){0,2000}?)?\]/g

const external_links = function (wiki: string, _opts: DocInfo = defaults) {
  let links: ExternalLinkData[] = []
  wiki.replace(external_link, function (match, protocol, link, text) {
    text ||= ''
    const obj: ExternalLinkData = {
      type: 'external',
      site: protocol + link,
      text: text.trim(),
      wiki: match,
    }
    links.push(obj)
    return text
  })
  return links
}
export default external_links
