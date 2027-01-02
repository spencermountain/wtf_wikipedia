//remove top-bottoms
const cleanup = function (lines) {
  lines = lines.filter((line) => {
    //a '|+' row is a 'table caption', remove it.
    return line && /^\|\+/.test(line) !== true
  })
  if (/^\{\|/.test(lines[0]) === true) {
    lines.shift()
  }
  if (/^\|\}/.test(lines.at(-1)) === true) {
    lines.pop()
  }
  return lines
}

//turn newline seperated into '|-' seperated
const findRows = function (lines) {
  let rows = []
  let row: string[] & { attrs?: string } = []
  lines = cleanup(lines)
  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i]
    //'|-' is a row-seperator
    if (/^\|-/.test(line) === true) {
      //okay, we're done the row
      if (row.length > 0) {
        rows.push(row)
        row = []
      }
      // keep row attributes - 'style="background:#fbb;"' often marks a win/loss
      let attrs = line.replace(/^\|-+/, '').trim()
      if (attrs) {
        row.attrs = attrs
      }
    } else {
      // remove leading | or ! for the ||/!! splitting
      let startChar = line.charAt(0)
      // Template expansion can leave cell content on following unmarked lines.
      // Keep that content in the current cell instead of creating new columns.
      if (startChar !== '|' && startChar !== '!' && row.length > 0) {
        const cell = row[row.length - 1]
        const more = line.trim()
        row[row.length - 1] = cell && more ? cell + ' ' + more : cell + more
        continue
      }
      if (startChar === '|' || startChar === '!') {
        line = line.substring(1)
      }
      //look for '||' inline row-splitter - '!!' only splits a header line, elsewhere it's text
      line = line.split(startChar === '!' ? /\|\||!!/ : '||')
      // add leading ! back, because we later read it in header parsing functions
      if (startChar === '!') {
        line[0] = startChar + line[0]
      }
      line.forEach((l) => {
        l = l.trim()
        row.push(l)
      })
    }
  }
  //finish the last one
  if (row.length > 0) {
    rows.push(row)
  }
  return rows
}
export default findRows
