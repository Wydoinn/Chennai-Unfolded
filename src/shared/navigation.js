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
export function header(view) {
  const labels = titles()
  const active = view === 'tour' ? 'map' : view === 'walk' ? 'atlas' : view
  const symbols = { atlas: 'Compass', map: 'Map', plan: 'Route', live: 'Radio' }
  const nav = ['home', 'atlas', 'map', 'history', 'plan', 'live']
    .map((key) => {
      const symbol = symbols[key]
      const label =
        key === 'map'
          ? `<span class="wide-label">${labels.map}</span><span class="compact-label">${t('Map', 'வரைபடம்')}</span>`
          : labels[key]
      return `<a href="?view=${key}" data-nav="${key}" ${symbol ? '' : 'class="wide-label"'} ${active === key ? 'aria-current="page"' : ''}>${symbol ? icon(symbol, 22) : ''}${key === 'live' ? '<i class="dot"></i>' : ''}${label}</a>`
    })
    .join('')
  return `${href('home', `<img src="./mark.svg" alt="" width="43" height="40"><span>${t('Chennai <i>Unfolded</i>', 'விரியும் சென்னை')}</span>`, 'brand')}
 <nav id="routes" class="routes" aria-label="${t('Main', 'முதன்மை')}">${nav}
 <button class="menu" data-action="menu" aria-haspopup="dialog" aria-controls="modal" ${view === 'history' || view === 'saved' ? 'aria-current="true"' : ''}>${icon('Ellipsis', 22)}${t('More', 'மேலும்')}</button></nav>
 <div class="tools">
 ${button('search', t('Search places', 'இடங்களைத் தேடுக'), 'Search', 'bare', 'aria-keyshortcuts="Control+K Meta+K"')}
 ${href('saved', `${icon('Bookmark')}<span class="sr">${labels.saved}</span>`, `bare saved ${saved.size ? 'marked' : ''}`)}
 ${button('appearance', t('Appearance', 'தோற்றம்'), 'Moon', 'bare appearance-toggle', 'aria-haspopup="dialog"')}
 <span class="divider"></span>
 <button class="language" data-action="language" lang="${t('ta', 'en')}" aria-label="${t('தமிழ்', 'EN · English')}">${icon('Globe', 17)} <span lang="${t('ta', 'en')}">${t('தமிழ்', 'EN')}</span></button>
 </div>`
}
export function moreLinks(view, currentSection) {
  const labels = titles()
  const more = t('More', 'மேலும்')
  const links = [
    ['home', 'House', labels.home],
    ['saved', 'Bookmark', labels.saved],
    ['history', 'History', labels.history],
    ['atlas', 'TrainFront', t('Suburban rail & MRTS', 'புறநகர் & பறக்கும் ரயில்'), 'rail'],
    ['atlas', 'BusFront', t('City buses', 'மாநகரப் பேருந்துகள்'), 'bus'],
    ['atlas', 'TrainFront', t('Metro', 'மெட்ரோ'), 'metro'],
  ]
  return `<div class="pad more-panel">
    <h2 id="modal-title">${more}</h2>
    <nav class="more-links" aria-label="${more}">${links
      .map(
        ([key, symbol, label, section]) =>
          `<a data-nav="${key}" href="?view=${key}${section ? '&amp;section=' + section : ''}" ${view === key && (!section || currentSection === section) ? 'aria-current="page"' : ''}>${icon(symbol)}${label}${icon('ChevronRight', 16)}</a>`,
      )
      .join('')}</nav>${appearancePicker()}</div>`
}

export function appearancePicker(standalone = false) {
  const options = [
    ['system', t('System', 'சாதனம்')],
    ['light', t('Light', 'வெளிர்')],
    ['dark', t('Dark', 'இருள்')],
  ]
  return `<fieldset class="appearance"><legend ${standalone ? 'id="modal-title"' : ''}>${t('Appearance', 'தோற்றம்')}</legend>
    <div>${options.map(([value, label]) => `<label><input class="sr" type="radio" name="appearance" value="${value}" ${document.documentElement.dataset.appearance === value ? 'checked' : ''}>${label}</label>`).join('')}</div>
  </fieldset>`
}

export function footer() {
  return `<div class="row">${icon('Clock', 17)} <time data-time>${clock()}</time> IST · ${t('Chennai', 'சென்னை')}</div>
 <div class="row"><button data-action="lite" aria-pressed="${lite()}">${icon('BatteryMedium', 17)} ${t('Low power', 'மின்சேமிப்பு')} · ${lite() ? t('On', 'ஆம்') : t('Off', 'இல்லை')}</button><button data-action="credits">${t('Sources & credits', 'ஆதாரங்கள்')}</button></div>`
}
