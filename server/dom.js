import { JSDOM } from 'jsdom'

class Selection extends Array {
  constructor(nodes = [], xml = false) {
    super()
    this.xml = xml
    this.push(...nodes)
  }

  static get [Symbol.species]() {
    return Array
  }

  get(index) {
    if (index === undefined) return Array.from(this)
    return this[index < 0 ? this.length + index : index]
  }

  first() {
    return new Selection(this.slice(0, 1), this.xml)
  }

  last() {
    return new Selection(this.slice(-1), this.xml)
  }

  find(selector) {
    const normalized = this.xml ? selector.replace(/[\w-]+\\:([\w-]+)/g, '*|$1') : selector
    const matches = this.flatMap((node) => Array.from(node.querySelectorAll(normalized)))
    return new Selection([...new Set(matches)], this.xml)
  }

  children(selector) {
    const children = this.flatMap((node) => Array.from(node.children))
    const normalized = this.xml && selector ? selector.replace(/[\w-]+\\:([\w-]+)/g, '*|$1') : selector
    return new Selection(normalized ? children.filter((node) => node.matches(normalized)) : children, this.xml)
  }

  parent() {
    return new Selection(this.flatMap((node) => (node.parentElement ? [node.parentElement] : [])), this.xml)
  }

  closest(selector) {
    const matches = this.flatMap((node) => {
      const match = node.closest(selector)
      return match ? [match] : []
    })
    return new Selection([...new Set(matches)], this.xml)
  }

  next(selector) {
    return new Selection(
      this.flatMap((node) => {
        const next = node.nextElementSibling
        return next && (!selector || next.matches(selector)) ? [next] : []
      }),
      this.xml,
    )
  }

  filter(callback) {
    const matches =
      typeof callback === 'function'
        ? Array.from(this).filter((node, index) => callback.call(node, index, node))
        : Array.from(this).filter((node) => node.matches(callback))
    return new Selection(matches, this.xml)
  }

  map(callback) {
    return new Selection(Array.from(this, (node, index) => callback.call(node, index, node)), this.xml)
  }

  slice(...args) {
    return new Selection(Array.prototype.slice.call(this, ...args), this.xml)
  }

  text() {
    return Array.from(this, (node) => node.textContent || '').join('')
  }

  attr(name) {
    return this[0]?.getAttribute(name) ?? undefined
  }

  html() {
    return this[0]?.innerHTML
  }

  remove() {
    for (const node of this) node.remove()
    return this
  }

  replaceWith(value) {
    for (const node of this) node.replaceWith(value)
    return this
  }

  append(value) {
    for (const node of this) node.append(value)
    return this
  }
}

export function load(markup, options = {}) {
  const document = new JSDOM(markup, {
    contentType: options.xml ? 'text/xml' : 'text/html',
  }).window.document
  const $ = (input) => {
    if (typeof input === 'string') {
      const selector = options.xml ? input.replace(/[\w-]+\\:([\w-]+)/g, '*|$1') : input
      return new Selection(document.querySelectorAll(selector), options.xml)
    }
    if (input instanceof Selection) return input
    return new Selection(input ? [input] : [], options.xml)
  }
  $.root = () => new Selection([document.documentElement], options.xml)
  return $
}
