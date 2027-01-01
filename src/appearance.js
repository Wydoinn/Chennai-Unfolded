// Run before first paint on both the guide and the generated place pages.
;(() => {
  const root = document.documentElement
  const bar = document.querySelector('meta[name="theme-color"]')
  const key = 'scape:appearance'

  function apply(choice) {
    // The former system preference and missing or invalid values default to light.
    const theme = choice === 'dark' ? 'dark' : 'light'
    root.dataset.theme = theme
    root.style.colorScheme = theme
    if (bar) bar.content = theme === 'dark' ? '#0c2426' : '#fcf8ee'
    const radio = document.querySelector('input[name="appearance"][value="' + theme + '"]')
    if (radio) radio.checked = true
  }

  function restore() {
    try {
      apply(JSON.parse(localStorage.getItem(key)))
    } catch {
      apply('light')
    }
  }
  restore()
  addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) restore()
  })
  document.addEventListener('change', ({ target }) => {
    if (target.name === 'appearance') apply(target.value)
  })

  // Give the cover priority only when the initial route will display it.
  if (!document.currentScript.hasAttribute('data-guide')) return
  const route = new URLSearchParams(location.search)
  if (route.has('place') || (route.get('view') || 'home') !== 'home') return
  let staticCover = navigator.connection?.saveData === true
  try {
    staticCover = JSON.parse(localStorage.getItem('scape:lite')) ?? staticCover
  } catch {
    // Storage may be disabled.
  }
  const cover = document.createElement('link')
  cover.rel = 'preload'
  cover.as = 'image'
  cover.href = matchMedia('(max-width: 760px)').matches
    ? './images/art/marina-phone.webp'
    : matchMedia('(prefers-reduced-motion: reduce)').matches || staticCover
      ? './images/art/marina.webp'
      : './images/art/marina-small.webp'
  cover.fetchPriority = 'high'
  document.head.append(cover)
})()
