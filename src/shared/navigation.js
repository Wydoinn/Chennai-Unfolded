import { saved } from '../catalog/cards.js'
import { button, href, t, icon, clock, lite } from './ui.js'

export function titles() {
  return {
    home: t('Home', 'முகப்பு'),
    walk: t('Postcards', 'அஞ்சலட்டைகள்'),
    atlas: t('Discover', 'இடங்கள்'),
    history: t('Time Travel', 'காலப் பயணம்'),
    plan: t('Plan', 'திட்டம்'),
    live: t('Live', 'இப்போது'),
    map: t('City map', 'வரைபடம்'),
    tour: t('Flyover', 'வான்வழி'),
    saved: t('Saved places', 'சேமித்த இடங்கள்'),
  }
}
function appearanceToggle(inMenu = false) {
  const dark = t('Switch to dark mode', 'இருள் பயன்முறைக்கு மாறு')
  const light = t('Switch to light mode', 'வெளிர் பயன்முறைக்கு மாறு')
  const labelClass = inMenu ? '' : 'sr'
  return `<button class="appearance-toggle${inMenu ? '' : ' bare'}" data-action="appearance">
    <span class="to-dark" title="${dark}">${icon('Moon')}<span class="${labelClass}">${dark}</span></span>
    <span class="to-light" title="${light}">${icon('Sun')}<span class="${labelClass}">${light}</span></span>
  </button>`
}

export function header(view) {
  const labels = titles()
  const active = view === 'tour' ? 'map' : view === 'walk' ? 'atlas' : view
  const symbols = { atlas: 'Compass', map: 'Map', plan: 'Route', live: 'Radio' }
  const nav = ['atlas', 'map', 'plan', 'live']
    .map((key) => {
      const symbol = symbols[key]
      const label =
        key === 'map'
          ? `<span class="wide-label">${labels.map}</span><span class="compact-label">${t('Map', 'வரைபடம்')}</span>`
          : labels[key]
      return `<a href="?view=${key}" data-nav="${key}" ${symbol ? '' : 'class="wide-label"'} ${active === key ? 'aria-current="page"' : ''}>${symbol ? icon(symbol, 22) : ''}${key === 'live' ? '<i class="dot"></i>' : ''}${label}</a>`
    })
    .join('')
  return `${href('home', `<img src="./mark.svg" alt="" width="43" height="40"><span>${t('Chennai Unfolded', 'விரியும் சென்னை')}</span>`, 'brand')}
 <nav id="routes" class="routes" aria-label="${t('Main', 'முதன்மை')}">${nav}
 <button class="menu" data-action="menu" aria-haspopup="dialog" aria-controls="modal" ${view === 'history' || view === 'saved' ? 'aria-current="true"' : ''}><svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true" stroke="currentColor" stroke-width="1.7"><path d="M1 7H23M1 15H17"/></svg>${t('Menu', 'பட்டி')}</button></nav>
 <div class="tools">
 ${button('search', t('Search places', 'இடங்களைத் தேடுக'), 'Search', 'bare', 'aria-keyshortcuts="Control+K Meta+K"')}
 ${href('saved', `${icon('Bookmark')}<span class="sr">${labels.saved}</span>`, `bare saved ${saved.size ? 'marked' : ''}`)}
 ${appearanceToggle()}
 <span class="divider"></span>
 <button class="language" data-action="language" lang="${t('ta', 'en')}" aria-label="${t('தமிழ்', 'EN · English')}">${icon('Globe', 17)} <span lang="${t('ta', 'en')}">${t('தமிழ்', 'EN')}</span></button>
 </div>`
}
export function moreLinks(view, currentSection) {
  const labels = titles()
  const more = t('Chennai Unfolded', 'விரியும் சென்னை')
  const links = [
    ['home', 'House', labels.home],
    ['atlas', 'Compass', labels.atlas],
    ['map', 'Map', labels.map],
    ['history', 'History', labels.history],
    ['plan', 'Route', labels.plan],
    ['live', 'Radio', labels.live],
    ['saved', 'Bookmark', labels.saved],
    ['tour', 'Route', labels.tour],
    ['atlas', 'TrainFront', t('Suburban rail & MRTS', 'புறநகர் & பறக்கும் ரயில்'), 'rail'],
    ['atlas', 'BusFront', t('City buses', 'மாநகரப் பேருந்துகள்'), 'bus'],
    ['atlas', 'TrainFront', t('Metro', 'மெட்ரோ'), 'metro'],
  ]
  return `<div class="more-panel"><div class="menu-cover"><img alt="" src="./images/art/cards/port.webp"><p><time data-time>${clock()}</time> IST · ${t('Chennai', 'சென்னை')}</p></div><div class="menu-index">
    <h2 id="modal-title"><img src="./mark.svg" width="38" height="36" alt="">${more}</h2>
    <nav class="more-links" aria-label="${more}">${links
      .map(
        ([key, symbol, label, section]) =>
          `<a class="${section ? 'transport-link' : 'chapter-link'}" data-nav="${key}" href="?view=${key}${section ? '&amp;section=' + section : ''}" ${view === key && (!section || currentSection === section) ? 'aria-current="page"' : ''}>${icon(symbol)}${label}${icon('ArrowUpRight', 22)}</a>`,
      )
      .join('')}</nav>${appearanceToggle(true)}</div></div>`
}

export function footer() {
  return `<div class="row">${icon('Clock', 17)} <time data-time>${clock()}</time> IST · ${t('Chennai', 'சென்னை')}</div>
 <div class="row"><button data-action="lite" aria-pressed="${lite()}">${icon('BatteryMedium', 17)} ${t('Low power', 'மின்சேமிப்பு')} · ${lite() ? t('On', 'ஆம்') : t('Off', 'இல்லை')}</button><button data-action="credits">${t('Sources & credits', 'ஆதாரங்கள்')}</button></div>`
}
