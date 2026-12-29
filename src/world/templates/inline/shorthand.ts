const mlbplayer = {
  props: ['number', 'name', 'il'],
  out: 'name',
}
const syntaxhighlight = {
  props: [],
  out: 'code',
}
const samp = {
  props: ['1'],
  out: '1',
}
const sub = {
  props: ['text'],
  out: 'text',
}
const sup = {
  props: ['text'],
  out: 'text',
}
const abbr = {
  props: ['abbr', 'meaning', 'ipa'],
  out: 'abbr',
}

export default {
  mlbplayer,
  syntaxhighlight,
  samp,
  sub,
  sup,
  abbr,
}