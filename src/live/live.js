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
 <div class="row">${icon('Clock')}<time data-time>${clock()}</time> IST · <span id="local-date">${date(Date.now(), { dateStyle: 'full' })}</span></div>
 <div class="live-panels">${['forecast', 'air', 'travel']
   .map(
     (
       key,
       i,
     ) => `<article><h3>${icon(['CloudSun', 'Wind', 'TrainFront'][i])} ${[t('Weather', 'வானிலை'), t('Air quality', 'காற்றின் தரம்'), t('Transport', 'போக்குவரத்து')][i]}</h3>
 ${i === 2 ? transport() : `<div data-live="${key}" role="status">${disabled ? t('Disabled', 'முடக்கப்பட்டது') : t('Loading…', 'ஏற்றுகிறது…')}</div><figcaption>${i === 1 ? 'CAMS ENSEMBLE · ' : ''}${attribution()}</figcaption>`}</article>`,
   )
   .join(
     '',
   )}</div><div class="row">${link('https://chennai.nic.in/helpline/', t('District disaster helpline · 1077', 'பேரிடர் உதவி · 1077'))}${link('https://mausam.imd.gov.in/chennai/', t('IMD warnings', 'வானிலை எச்சரிக்கை'))}${link('https://incois.gov.in/site/services/hwa.jsp', t('Wave alerts', 'கடல் அலை எச்சரிக்கை'))}</div>${calendar()}${seasons()}${directories()}${bulletins()}</section>`
}
export function refresh(reconnected = false) {
  document.querySelector('#local-date').textContent = date(Date.now(), { dateStyle: 'full' })
  if (disabled) return
  for (const node of document.querySelectorAll('[data-live]')) {
    const key = node.dataset.live
    weather(key, reconnected)
      .then((v) => {
        if (!node.isConnected) return
        const stamp = v.time + '+05:30'
        const old = v.stale || !navigator.onLine
        const days = key === 'air' ? [] : modelDays(v)
        if (Date.now() - Date.parse(stamp) > 7200000 || (key === 'forecast' && !days.length))
          throw Error('Expired model')
        node.innerHTML =
          (key === 'air'
            ? `<h2>${v.aqi} <span>US AQI</span></h2>PM₂.₅ · ${v.pm} μg/m³`
            : `<h2>${v.temp}°C</h2>${t('Humidity', 'ஈரப்பதம்')} · ${v.humidity}%<div class="row">${icon('Sunrise')} ${days[0].rise.slice(11)} ${icon('Sunset')} ${days[0].set.slice(11)}</div>
 ${days.map((d) => `<p>${date(d.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${d.lo}° – ${d.hi}°C${d.rain == null ? '' : ' · ' + t('Peak rain chance ', 'அதிகபட்ச மழை வாய்ப்பு ') + d.rain + '%'}</p>`).join('')}`) +
          `<small>${old ? t('Stale model estimate', 'பழைய கணிப்பு') : t('Model estimate', 'மாதிரிக் கணிப்பு')} · ${date(stamp, { dateStyle: 'medium', timeStyle: 'short' })} IST</small>`
      })
      .catch(() => {
        node.textContent = t(
          'Data unavailable. Try again in a minute.',
          'தகவல் கிடைக்கவில்லை. ஒரு நிமிடம் கழித்து முயலவும்.',
        )
      })
  }
}
