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
  const nav = ['home', 'atlas', 'map', 'history', 'plan', 'live']
    .map(
      (key) =>
        `<a href="?view=${key}" data-nav="${key}" ${view === key || (key === 'map' && view === 'tour') || (key === 'atlas' && view === 'walk') ? 'aria-current="page"' : ''}>${key === 'live' ? '<i class="dot"></i>' : ''}${labels[key]}</a>`,
    )
    .join('')
  return `${href('home', `<img src="./mark.svg" alt="" width="43" height="40"><span>${t('Chennai <i>Unfolded</i>', 'விரியும் சென்னை')}</span>`, 'brand')}
 <nav id="routes" aria-label="${t('Main', 'முதன்மை')}">${nav}</nav>
 <div class="tools">
 ${button('search', t('Search places', 'இடங்களைத் தேடுக'), 'Search', 'bare', 'aria-keyshortcuts="Control+K Meta+K"')}
 ${href('saved', `${icon('Bookmark')}<span class="sr">${labels.saved}</span>`, `bare saved ${saved.size ? 'marked' : ''}`)}
 <span class="divider"></span>
 <button class="language" data-action="language" lang="${t('ta', 'en')}" aria-label="${t('தமிழ்', 'EN · English')}">${icon('Globe', 17)} <span lang="${t('ta', 'en')}">${t('தமிழ்', 'EN')}</span></button>
 ${button('menu', t('Open navigation', 'பட்டியைத் திற'), 'Menu', 'bare menu', 'aria-controls="routes" aria-expanded="false"')}
 </div>`
}
export function footer() {
  return `<div class="row">${icon('Clock', 17)} <time data-time>${clock()}</time> IST · ${t('Chennai', 'சென்னை')}</div>
 <div class="row"><button data-action="lite" aria-pressed="${lite()}">${icon('BatteryMedium', 17)} ${t('Low power', 'மின்சேமிப்பு')} · ${lite() ? t('On', 'ஆம்') : t('Off', 'இல்லை')}</button><button data-action="credits">${t('Sources & credits', 'ஆதாரங்கள்')}</button></div>`
}
