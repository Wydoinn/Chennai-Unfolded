// Run before first paint on both the guide and the generated place pages.
;(() => {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  const bar = document.querySelector('meta[name="theme-color"]')
  const key = 'scape:appearance'

  function apply(choice) {
    const appearance = ['dark', 'light'].includes(choice) ? choice : 'system'
    const dark = appearance === 'dark' || (appearance === 'system' && system.matches)
    root.dataset.appearance = appearance
    root.dataset.theme = dark ? 'dark' : 'light'
    root.style.colorScheme = root.dataset.theme
    if (bar) bar.content = dark ? '#0c2426' : '#fcf8ee'
    const radio = document.querySelector('input[name="appearance"][value="' + appearance + '"]')
    if (radio) radio.checked = true
  }

  function restore() {
    try {
      apply(JSON.parse(localStorage.getItem(key)))
    } catch {
      apply('system')
    }
  }
  restore()
  system.addEventListener('change', () => apply(root.dataset.appearance))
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
  const cover = document.createElement('link')
  cover.rel = 'preload'
  cover.as = 'image'
  cover.href = matchMedia('(max-width: 760px)').matches
    ? './images/art/marina-phone.webp'
    : './images/art/marina.webp'
  cover.fetchPriority = 'high'
  document.head.append(cover)
})()
