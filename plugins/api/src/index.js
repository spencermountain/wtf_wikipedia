import version from './_version.js'
import http from './_http.js'
import getRedirects from './getRedirects.js'
import getIncoming from './getIncoming.js'
import getPageViews from './getPageViews.js'
import getTemplatePages from './getTemplatePages.js'
import getCategory from './getCategory.js'
import getRandomPage from './getRandom.js'
import getRandomCategory from './getRandomCategory.js'
import fetchList from './fetchList.js'
import getParse from './getParse.js'
import getExtract from './getExtract.js'
import mainImage from './mainImage.js'
import exists from './exists.js'
import getFile from './getFile.js'
import getFiles from './getFiles.js'
import getMetadata from './getMetadata.js'
import expandTransclusions from './expandTransclusions.js'
import { findTransclusions } from './transclusions.js'

// world carries the other-language names of the 'References' section
const addMethod = function (models, _templates, _infoboxes, _i18n, world) {
  const references = world?.i18n?.references || []
  // doc methods
  models.Doc.prototype.getRedirects = function () {
    return getRedirects(this.title, this.options(), http)
  }
  models.Doc.prototype.getIncoming = function () {
    return getIncoming(this.title, this.options(), http)
  }
  models.Doc.prototype.getPageViews = function () {
    return getPageViews(this, this.options(), http)
  }
  models.Doc.prototype.mainImage = mainImage
  models.Doc.prototype.getHtml = function () {
    return getParse(this.title, this.options(), http, 'text')
  }
  models.Doc.prototype.getWikiscript = function () {
    return getParse(this.title, this.options(), http, 'wikitext')
  }
  models.Doc.prototype.getExtract = function (options) {
    return getExtract(this.title, { ...this.options(), ...options }, http)
  }
  // bare, unknown templates in body sections - content that lives on the template page
  models.Doc.prototype.transclusions = function () {
    return findTransclusions(this, references)
  }
  models.Doc.prototype.hasTransclusions = function () {
    return findTransclusions(this, references).length > 0
  }
  // expand them server-side and re-parse - returns a new document
  models.Doc.prototype.expandTransclusions = function (options) {
    return expandTransclusions(this, options, http, models.wtf, references)
  }

  // image methods
  // the direct url of the file, from the imageinfo api - on commons, or the wiki's own file repo
  models.Image.prototype.commonsURL = function (options) {
    return getMetadata([this], options, http).then((arr) => arr[0]?.url ?? null)
  }
  // HEAD the direct urls - no api call, and fine from a browser
  models.Image.prototype.exists = function (options) {
    return exists(this, options)
  }
  // the license fields of getMetadata()
  models.Image.prototype.license = function (options) {
    return getMetadata([this], options, http).then((arr) => {
      const meta = arr[0]
      if (!meta) {
        return null
      }
      const { license, artist, credit, attributionRequired } = meta
      return { license, artist, credit, attributionRequired }
    })
  }
  // download the image bytes as a Blob
  models.Image.prototype.getFile = function (options) {
    return getFile(this, options)
  }
  // size, mime, direct url, license and attribution, from the imageinfo api
  models.Image.prototype.getMetadata = function (options) {
    return getMetadata([this], options, http).then((arr) => arr[0])
  }
  // batched forms, on the images() collection
  if (models.Images) {
    models.Images.prototype.getFiles = function (options) {
      return getFiles(this, getFile, options)
    }
    models.Images.prototype.getMetadata = function (options) {
      return getMetadata(this, options, http)
    }
  }

  // constructor methods
  models.wtf.getRandomPage = function (options) {
    return getRandomPage(options, http, models.wtf)
  }
  models.wtf.getRandomCategory = function (options) {
    return getRandomCategory(options, http)
  }
  models.wtf.getTemplatePages = function (template, options) {
    return getTemplatePages(template, options, http)
  }
  models.wtf.getCategoryPages = function (category, options) {
    return getCategory(category, options, http)
  }
  models.wtf.fetchList = function (list, options) {
    return fetchList(list, options, models.wtf)
  }
  models.wtf.getIncoming = function (title, options) {
    return getIncoming(title, options, http)
  }
  models.wtf.getRedirects = function (title, options) {
    return getRedirects(title, options, http)
  }
  models.wtf.getHtml = function (title, options) {
    return getParse(title, options, http, 'text')
  }
  models.wtf.getWikiscript = function (title, options) {
    return getParse(title, options, http, 'wikitext')
  }
  models.wtf.getExtract = function (title, options) {
    return getExtract(title, options, http)
  }
  // aliases
  models.wtf.random = models.wtf.getRandomPage
}
addMethod.version = version

export default addMethod
