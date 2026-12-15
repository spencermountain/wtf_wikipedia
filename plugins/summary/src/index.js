import version from './_version.js'
import nlp from 'compromise'
import fromTemplate from './template/index.js'
import fromInfobox from './infobox/index.js'
import fromSentence from './sentence/index.js'
import fromCategory from './category/index.js'

const defaults = {
  article: true,
  template: true,
  infobox: true,
  sentence: true,
  category: true,
  max: 80,
  min: 3,
}

const seemsGood = function (txt, options) {
  return txt && txt.length > 5 && txt.length < options.max
}

const plugin = function (models) {
  // add a new method to main class
  models.Doc.prototype.summary = function (options) {
    const doc = this
    options ||= {}
    options = { ...defaults, ...options }

    // the page's own short description - the template, or the api's when fetched
    let txt = ''
    if (options.template) {
      txt = fromTemplate(doc, options)
      if (seemsGood(txt, options)) {
        return txt.trim()
      }
    }
    // what enwiki's infobox would generate - '1997 studio album by Radiohead'
    if (options.infobox) {
      txt = fromInfobox(doc, options)
      if (seemsGood(txt, options)) {
        return txt.trim()
      }
    }
    // generate from first-sentence
    if (options.sentence) {
      txt = fromSentence(doc, options)
      if (seemsGood(txt, options)) {
        return txt.trim()
      }
    }
    if (options.category) {
      return fromCategory(doc, options)
    }
    return ''
  }

  // should we use 'it', 'he', 'they'...
  models.Doc.prototype.article = function () {
    const sentences = this.sentences()
    const txt = (sentences[1] || sentences[0])?.text().slice(0, 5000) || ''
    const doc = nlp(txt)
    const found = doc.match('(#Pronoun|#Article)').eq(0).text().toLowerCase()
    return found || 'it'
  }

  // was event in past? is person dead?
  models.Doc.prototype.tense = function () {
    const txt = this.sentences()[0]?.text().slice(0, 5000) || ''
    const doc = nlp(txt)
    // 'will be held' - check the future forms before the past-participle
    if (doc.has('will #Adverb? be') || doc.has('(a|an) (upcoming|planned)')) {
      return 'Future'
    }
    const copula = doc.match('#Copula+').first()
    if (copula.has('was')) {
      return 'Past'
    }
    const vb = doc.verbs(0)
    if (vb.has('#PastTense')) {
      return 'Past'
    }
    return 'Present'
  }
}
plugin.version = version

export default plugin
