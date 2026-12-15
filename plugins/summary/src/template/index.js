// the page's short description - core reads the {{short description}} template, or the api's value when fetched
const fromTemplate = function (doc) {
  return doc.description || ''
}
export default fromTemplate
