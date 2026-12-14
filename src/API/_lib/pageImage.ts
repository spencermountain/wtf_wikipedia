// the page-image option may be a file name (from pageprops, or a dump) or a direct url (from the pageimages api)
const isUrl = (str: string) => /^https?:\/\//i.test(str)

// 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Foo_bar.jpg' → 'Foo_bar.jpg'
const fileOf = function (str: string) {
  if (!isUrl(str)) {
    return str
  }
  const last = str.split('?')[0].split('/').pop() || ''
  return decodeURIComponent(last)
}
export { isUrl, fileOf }
