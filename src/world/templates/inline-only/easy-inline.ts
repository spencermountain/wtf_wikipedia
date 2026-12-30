import inline from './_inline.ts'
import parseBlocks from '../../../parse/templates/parse/toJSON/index.ts'

//grab the first, second or third pipe..
let templates = {
  p1: 0,
  p2: 1,
  p3: 2,
  lang: 1,
  'rtl-lang': 1,
  'line-height': 1,
  bgcolor: 1, // {{bgcolor|red|text}}
  script: 1, // {{script|Arab|text}}
  'hover title': 1, // {{hover title|tooltip|text}}
  'dow tooltip': 0, // {{dow tooltip|April 9, 1981}} - a date with a day-of-week tooltip
  oldid2: 1, // {{oldid2|123456|this edit}}
  l: 2,
  h: 1, //https://en.wikipedia.org/wiki/'Hover_title',
  sort: 1, //https://en.wikipedia.org/wiki/'Sort',
  color: 1,
  'background color': 1,
  bg: 1, // {{bg|red|text}}
  'color box': 1, // {{color box|red|text}}
  'colour box': 1,
  legend0: 1, // {{legend0|red|text}}
  legend2: 1,
  'legend inline': 1,
}

// templates that we simply grab their insides as plaintext - comma-separated, to keep the file small
let zeros = [
  'nastaliq,nq,defn,lino,finedetail,nobold,noitalic,nocaps,vanchor,taste,baseball secondary style,nowrap,nobr,big',
  'cquote,pull quote,smaller,midsize,larger,kbd,bigger,large,mono,strongbad,stronggood,huge,xt,xt2,!xt,xtn,xtd,dc',
  'dcr,mxt,!mxt,mxtn,mxtd,bxt,!bxt,bxtn,bxtd,pre,var,mvar,pre2,code,char,symb,dabsearch',
  // these should escape certain chars
  'nowiki,nowiki2,unstrip,unstripnowiki,plain text,make code,killmarkers,longitem,longlink,strikethrough,underline',
  'uuline,text,var serif,double underline,ne,left,right,center,centered,justify,smalldiv,bold div',
  'monodiv,italic div,bigdiv,strikethroughdiv,strikethrough color,video game release/abbr,nobel abbr',
  'overline,overarc,normal,norm,tmath,vec,subst,highlight,tq,subst:nft,subst:nwft,subst:nfa',
  // --- inline formatting wrappers that keep their text
  'em,strong,sc,smallcaps,smallcaps all,smallcaps2,s,strike,del,u,ul,tiny,serif,sans-serif,avoid wrap,wrap',
  'nowraplinks,nobreak,no wiki,strip,keyboard,button,varserif,tqq,tq2,poem,tqi,tqb,tq3,noredlink,script/arabic',
  'script/hebrew,script/nastaliq,script/cyrillic,script/greek,script/thai,hanja,hangul,hebrew,arabic,cuneiform',
  'small caps,sc2,tt,key,monospace,codett,highlight round,emphasis,uline,vertical text,no bold,no italics',
  'noitalics,italics correction,italic correction',
  // inline-cleanup spans wrap article prose
  'citation needed span,clarify span,dubious span,copyedit span,who span,when span',
  // https://en.wikipedia.org/wiki/Template:Not_a_typo
  'intentionally,visible anchor,usurped',
  'pagelinks',
  // https://en.wikipedia.org/wiki/Category:Text_color_templates - {{red|text}}
  'aqua,azure,black,blue,brown,burgundy,cyan,dark red,fuchsia,gold,gray,grey,green,lime,magenta,maroon,navy (color)',
  'olive,orange,pink,purple,red,silver,teal,white,yellow,red-invert,blue-invert,link blue,default text color',
  'text color default',
]
  .join(',')
  .split(',')
zeros.forEach((k) => {
  templates[k] = 0
})

// These wrappers intentionally simplify or escape their contents, so they return
// the argument's text rather than its wikitext
const plain = new Set(['nowiki', 'nowiki2', 'unstrip', 'unstripnowiki', 'plain text', 'make code', 'killmarkers'])
const positions = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']
const plainText = (position) => (tmpl, _parse, opts) => {
  const args = parseBlocks(tmpl, positions, opts)
  return { data: null, replacement: args[String(position)]?.text || '' }
}
const handlers = Object.fromEntries(Object.entries(templates).map(([name, position]) => {
  if (plain.has(name)) {
    return [name, plainText(position)]
  }
  return [name, inline.bind(null, position)]
}))

// https://en.wikipedia.org/wiki/Template:Not_a_typo - {{not a typo|colo|u}}r shows 'colour'
const bothParts = (tmpl, _parse, opts) => {
  const args = parseBlocks(tmpl, ['first', 'second'], opts)
  return { data: null, replacement: (args.first?.wiki || '') + (args.second?.wiki || '') }
}
for (const name of ['not a typo', 'typo', 'not typo', 'proper name', 'as written']) {
  handlers[name] = bothParts
}

export default handlers
