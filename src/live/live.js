import './live.css'
import { transport, bulletins, directories, seasons } from './bulletins.js'
import { calendar } from './events.js'
import { t, link, clock, date, icon } from '../shared/ui.js'
import { weather, modelDays } from './services.js'
const disabled = import.meta.env.VITE_WEATHER === 'off'
const attribution = () =>
  link('https://open-meteo.com/', 'Open-Meteo') +
  ' · ' +
  link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')
export function live() {
  return `<section class="wrap page live"><div class="section-line mast"><h1>${t('Chennai <em>now</em>', 'இப்போது சென்னை')}</h1><img alt="" src="./images/art/prints/shore.webp"></div>
 <div class="row live-date">${icon('Clock')}<time data-time>${clock()}</time> IST · <span id="local-date">${date(Date.now(), { dateStyle: 'full' })}</span></div>
 <div class="live-panels">${['forecast', 'air', 'travel']
   .map(
     (
       key,
       i,
     ) => `<article><h2 class="panel-title">${icon(['CloudSun', 'Wind', 'TrainFront'][i])} ${[t('Weather', 'வானிலை'), t('Air quality', 'காற்றின் தரம்'), t('Transport', 'போக்குவரத்து')][i]}</h2>
 ${i === 2 ? transport() : `<div data-live="${key}" role="status" tabindex="-1">${disabled ? t('Disabled', 'முடக்கப்பட்டது') : t('Loading…', 'ஏற்றுகிறது…')}</div><figcaption>${i === 1 ? 'CAMS ENSEMBLE · ' : ''}${attribution()}</figcaption>`}</article>`,
   )
   .join(
     '',
   )}</div><div class="row alert-links">${link('https://chennai.nic.in/helpline/', t('District disaster helpline · 1077', 'பேரிடர் உதவி · 1077'))}${link('https://mausam.imd.gov.in/chennai/', t('IMD warnings', 'வானிலை எச்சரிக்கை'))}${link('https://incois.gov.in/site/services/hwa.jsp', t('Wave alerts', 'கடல் அலை எச்சரிக்கை'))}</div>${calendar()}${seasons()}${directories()}${bulletins()}</section>`
}
export function refresh(reconnected = false, retry = null) {
  document.querySelector('#local-date').textContent = date(Date.now(), { dateStyle: 'full' })
  if (disabled) return
  for (const node of document.querySelectorAll('[data-live]')) {
    if ((retry && !node.contains(retry)) || node.getAttribute('aria-busy') === 'true') continue
    const key = node.dataset.live
    node.setAttribute('aria-busy', 'true')
    if (retry) retry.textContent = t('Loading…', 'ஏற்றுகிறது…')
    weather(key, reconnected, !!retry)
      .then((v) => {
        if (!node.isConnected) return
        const stamp = v.time + '+05:30'
        const old = v.stale || !navigator.onLine
        const days = key === 'air' ? [] : modelDays(v)
        if (Date.now() - Date.parse(stamp) > 7200000 || (key === 'forecast' && !days.length))
          throw Error('Expired model')
        if (node.contains(document.activeElement)) node.focus({ preventScroll: true })
        node.innerHTML =
          (key === 'air'
            ? `<strong class="live-value">${v.aqi} <span>US AQI</span></strong>PM₂.₅ · ${v.pm} μg/m³`
            : `<strong class="live-value">${v.temp}°C</strong>${t('Humidity', 'ஈரப்பதம்')} · ${v.humidity}%<div class="row">${icon('Sunrise')} ${days[0].rise.slice(11)} ${icon('Sunset')} ${days[0].set.slice(11)}</div>
 ${days.map((d) => `<p>${date(d.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${d.lo}° – ${d.hi}°C${d.rain == null ? '' : ' · ' + t('Peak rain chance ', 'அதிகபட்ச மழை வாய்ப்பு ') + d.rain + '%'}</p>`).join('')}`) +
          `<small>${old ? t('Stale model estimate', 'பழைய கணிப்பு') : t('Model estimate', 'மாதிரிக் கணிப்பு')} · ${date(stamp, { dateStyle: 'medium', timeStyle: 'short' })} IST</small>`
      })
      .catch(() => {
        if (!node.isConnected) return
        const button = node.querySelector('button')
        if (button) button.textContent = t('Retry', 'மீண்டும் முயல்க')
        else
          node.innerHTML = `<div class="row live-error">${t('Data unavailable.', 'தகவல் கிடைக்கவில்லை.')}
          <button class="outline" data-action="retry-live" aria-label="${key === 'air' ? t('Retry air quality', 'மீண்டும் முயல்க · காற்றின் தரம்') : t('Retry weather', 'மீண்டும் முயல்க · வானிலை')}">${t('Retry', 'மீண்டும் முயல்க')}</button></div>`
      })
      .finally(() => node.setAttribute('aria-busy', 'false'))
  }
}
