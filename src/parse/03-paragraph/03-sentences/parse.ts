import type { DocInfo } from '../../../types/index.ts'
import defaults from '../../../_lib/defaults.ts'
//split text into sentences, using regex
//@spencermountain MIT

//(Rule-based sentence boundary segmentation) - chop given text into its proper sentences.
// Ignore periods/questions/exclamations used in acronyms/abbreviations/numbers, etc.
// @spencermountain 2015 MIT
import literalAbbreviations from './_abbreviations.ts'
const abbreviations = literalAbbreviations.concat('[^]][^]]')
// an abbreviation may close bold/italic markup or a bracket, like '''John Smith Jr.''' or (Bob Smith Jr.)
const abbrev_reg = new RegExp("(^| |'|\\()(" + abbreviations.join('|') + `)[.!?][')]* ?$`, 'i')
const acronym_reg = /[ .'(][A-Z].?[')]* *$/i
const elipses_reg = /(?:^|[^.])\.{3,} +$/
const circa_reg = / c\.\s$/
const dash_reg = /\p{Letter}\.-\p{Letter}+\.'* ?$/u
const hasWord = /\p{Letter}/iu
const hasEnding = /[.!?。？！]["'’)」』]*\s*$/
// 'some text:' followed by a line-break usually introduces a list or table
const colonEnding = /[:;][^\S\n]*\n\s*$/

// Try only the first non-whitespace position in each remaining line. If it
// cannot reach sentence punctuation, later starts on that line cannot either.
const splitPunctuation = function (text: string) {
  // latin punctuation needs trailing whitespace; cjk punctuation (。？！) does not
  const sentence = /(\S.+?(?:[.!?]["'’)]*(?=\s|$)|[。？！]["'’)」』]*))/y
  let splits = []
  let end = 0
  for (const line of text.matchAll(/[^\r\n\u2028\u2029]+/g)) {
    let offset = 0
    while (offset < line[0].length) {
      const leading = line[0].slice(offset).search(/\S/)
      if (leading === -1) {
        break
      }
      const start = offset + leading
      sentence.lastIndex = start
      const match = sentence.exec(line[0])
      if (!match) {
        break
      }
      splits.push(text.slice(end, line.index + start), match[1])
      offset = sentence.lastIndex
      end = line.index + offset
    }
  }
  splits.push(text.slice(end))
  return splits
}

const naiive_split = function (text) {
  //first, split by newline
  // keep the newlines, so a line-break can still be seen by the chunk-joiner
  let splits = text.split(/(\n+)/)
  splits = splits.filter((s) => s)
  //split by period, question-mark, and exclamation-mark
  return splits.flatMap(splitPunctuation)
}

// stop joining chunks at this length, so that a long run of abbreviations stays cheap
const maxSentence = 5000

// With an italic open too, MediaWiki reads a ''' straight after a word as an apostrophe and an italic,
// like l'''Odyssée'' or ''[[Time]]'''s
const isElision = function (str: string) {
  const italics = str.match(/(?<!')''(?!')/g) || []
  return italics.length % 2 !== 0 && /[^\s']'''/.test(str)
}

// if this looks like a period within a wikipedia link, return false
const isBalanced = function (str) {
  str ||= ''
  const open = str.split('[[') || []
  const closed = str.split(']]') || []
  if (open.length > closed.length) {
    return false
  }
  //make sure quotes are closed too
  const quotes = str.match(/"/g)
  if (quotes && quotes.length % 2 !== 0 && str.length < 900) {
    return false
  }
  //make sure quotes are closed too
  const parens = str.match(/[()]/g)
  if (parens && parens.length % 2 !== 0 && str.length < 900) {
    return false
  }
  //make sure bold wikimarkup is closed too
  const bold = str.match(/'''/g)
  if (bold && bold.length % 2 !== 0 && str.length < 900 && !isElision(str)) {
    return false
  }
  return true
}

// '(Bob Smith Jr.) is a person' stays together, but '(See a. b. c.) Then more' starts a new sentence
const closesBracket = function (str: string, next: string) {
  return /[.!?]'*\) ?$/.test(str) && /^\s*\p{Lu}/u.test(next)
}

// chop a text into sentences, and say where each starts in it. the splits are slices of the text, in
// order, so a start is where the first piece of a sentence sat
const splitSentences = function (text: string) {
  let sentences: string[] = []
  const starts: number[] = []
  //first do a greedy-split..
  let chunks = []
  const chunkStart = []
  //ensure it 'smells like' a sentence
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return { sentences, starts }
  }
  // This was the splitter regex updated to fix quoted punctuation marks.
  // let splits = text.split(/(\S.+?[.\?!])(?=\s+|$|")/g);
  // todo: look for side effects in this regex replacement:
  let splits = naiive_split(text)
  // where each split sits in the text
  const splitStart = []
  splits.reduce((at, s) => {
    splitStart.push(at)
    return at + s.length
  }, 0)
  //filter-out the grap ones
  for (let i = 0; i < splits.length; i++) {
    let s = splits[i]
    if (!s || s === '') {
      continue
    }
    //this is meaningful whitespace
    if (!s.match(/\S/)) {
      //add it to the last one
      if (chunks[chunks.length - 1]) {
        chunks[chunks.length - 1] += s
        continue
      } else if (splits[i + 1]) {
        //add it to the next one
        splits[i + 1] = s + splits[i + 1]
        splitStart[i + 1] = splitStart[i]
        continue
      }
    }
    chunks.push(s)
    chunkStart.push(splitStart[i])
  }

  // the start of the current chunk is known to have no letters
  let noLetters = 0
  //detection of non-sentence chunks
  const isSentence = function (hmm: string) {
    // these only look at the end of the text, and any whitespace after it
    const tail = hmm.slice(Math.max(0, hmm.trimEnd().length - 100))
    if (
      tail.match(abbrev_reg) ||
      tail.match(acronym_reg) ||
      tail.match(elipses_reg) ||
      tail.match(circa_reg) ||
      tail.match(dash_reg)
    ) {
      return false
    }
    // a line-break without punctuation is not a sentence boundary
    if (hasEnding.test(tail) === false && colonEnding.test(tail) === false) {
      return false
    }
    //too short? - no consecutive letters
    if (hasWord.test(hmm.slice(noLetters)) === false) {
      noLetters = hmm.length
      return false
    }
    return isBalanced(hmm)
  }
  //loop through these chunks, and join the non-sentence chunks back together..
  for (let i = 0; i < chunks.length; i++) {
    //should this chunk be combined with the next one?
    if (
      chunks[i + 1] &&
      chunks[i].length < maxSentence &&
      !isSentence(chunks[i]) &&
      !closesBracket(chunks[i], chunks[i + 1])
    ) {
      // need a space to connect these?
      if (!/^\s/.test(chunks[i + 1]) && !/\s$/.test(chunks[i])) {
        chunks[i + 1] = chunks[i] + ' ' + chunks[i + 1]
      } else {
        chunks[i + 1] = chunks[i] + chunks[i + 1]
      }
      chunkStart[i + 1] = chunkStart[i]
      chunks[i] = ''
    } else if (chunks[i] && chunks[i].length > 0) {
      //this chunk is a proper sentence..
      sentences.push(chunks[i])
      starts.push(chunkStart[i])
      chunks[i] = ''
      noLetters = 0
    }
  }
  //if we never got a sentence, return the given text
  if (sentences.length === 0) {
    sentences = [text]
    starts.push(0)
  }
  // a line-break inside a sentence renders as a space
  sentences = sentences.map((str) => str.replace(/\n\s*/g, ' ').replace(/ {2,}/g, ' '))
  return { sentences, starts }
}

const sentence_parser = function (text: string, _opts: DocInfo = defaults) {
  return splitSentences(text).sentences
}

export { splitSentences }
export default sentence_parser
