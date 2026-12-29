// minimal ansi colors - on for a tty or FORCE_COLOR, off for NO_COLOR
const enabled = !process.env.NO_COLOR && (process.stdout.isTTY || Boolean(process.env.FORCE_COLOR))

const paint = (open) => (str) => {
  if (!enabled) {
    return str
  }
  return `\x1b[${open}m${str}\x1b[0m`
}

const bold = paint(1)
const dim = paint(2)
const italic = paint(3)
const underline = paint(4)
const red = paint(31)
const green = paint(32)
const yellow = paint(33)
const blue = paint(34)
const magenta = paint(35)
const cyan = paint(36)
// one escape, so the italic survives inside the colour
const redItalic = paint('3;31')
const cyanItalic = paint('3;36')
const redUnderline = paint('4;31')
const cyanUnderline = paint('4;36')

export { enabled, bold, dim, italic, underline, red, green, yellow, blue, magenta, cyan, redItalic, cyanItalic, redUnderline, cyanUnderline }
