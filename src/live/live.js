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
  return `<section class="wrap page live"><div class="live-panels"><div class="almanac"><h1>${t('Chennai now', 'இப்போது சென்னை')}</h1><div class="weather-plate" aria-hidden="true"></div>
 <div class="live-date"><div><time data-time>${clock()}</time> IST</div> <span id="local-date">${date(Date.now(), { dateStyle: 'full' })}</span></div></div>
  ${disabled ? `<p class="no-model">${t('Weather and air quality data unavailable.', 'வானிலை மற்றும் காற்றின் தரத் தகவல் கிடைக்கவில்லை.')}</p>` : ''}
 ${['forecast', 'air', 'travel']
   .map(
     (
       key,
       i,
     ) => `<article class="station-${key}"><h2 class="panel-title">${icon(['CloudSun', 'Wind', 'TrainFront'][i])} ${[t('Weather', 'வானிலை'), t('Air quality', 'காற்றின் தரம்'), t('Transport', 'போக்குவரத்து')][i]}</h2>
 ${i === 2 ? transport() : `<div data-live="${key}" role="status" tabindex="-1">${disabled ? t('Disabled', 'முடக்கப்பட்டது') : t('Loading…', 'ஏற்றுகிறது…')}</div><figcaption>${i === 1 ? 'CAMS ENSEMBLE · ' : ''}${attribution()}</figcaption>`}</article>`,
   )
   .join(
     '',
   )}</div><div class="row alert-links">${link('https://chennai.nic.in/helpline/', t('District disaster helpline · 1077', 'பேரிடர் உதவி · 1077'))}${link('https://mausam.imd.gov.in/chennai/', t('IMD warnings', 'வானிலை எச்சரிக்கை'))}${link('https://incois.gov.in/site/services/hwa.jsp', t('Wave alerts', 'கடல் அலை எச்சரிக்கை'))}</div>${calendar()}${seasons()}${directories()}${bulletins()}</section>`
}
// Use the model timestamp and its own rise/set pair. Warmth sets the
// colour of the print, humidity sets ink density. No inferred rain or cloud.
function sky(value, day) {
  const host = document.querySelector('.weather-plate')
  if (!host) return
  if (!value || day.date !== value.time.slice(0, 10)) return host.replaceChildren()
  const minutes = (t) => Number(t.slice(11, 13)) * 60 + Number(t.slice(14))
  const position = (minutes(value.time) - minutes(day.rise)) / (minutes(day.set) - minutes(day.rise))
  const daylight = position >= 0 && position <= 1
  const warm = Math.max(0, Math.min(1, (value.temp - 16) / 24))
  const tint = daylight ? `hsl(${49 - warm * 27},90%,75%)` : '#113643'
  const sun = daylight
    ? `<circle cx="${65 + position * 470}" cy="${144 - 78 * Math.sin(Math.PI * position)}" r="48" fill="#cb4017"/>`
    : ''
  const texture = Array.from(
    { length: 18 },
    (_, i) => `<path d="M0 ${i * 10}q145 ${i % 2 ? 18 : -10} 300 0t300 0"/>`,
  ).join('')
  host.innerHTML = `<svg viewBox="0 0 600 200" preserveAspectRatio="xMidYMid slice" focusable="false">
    <rect width="600" height="200" fill="${tint}"/>${sun}
    <g fill="none" stroke="#fff4d5" opacity="${0.12 + value.humidity / 220}">${texture}</g>
    <path fill="#1b5656" d="M0 170 Q88 135 235 166 T600 150 V200H0Z"/>
    <path fill="#083036" d="M0 171 Q185 213 378 172 T600 180 V200H0Z"/>
    <path fill="#fcdfac" d="M469 149h65l-14 8h-41zM500 143v-48l23 48zM492 118v25h-17z"/>
  </svg>`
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
        if (key === 'forecast') sky(old ? null : v, days[0])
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
        if (key === 'forecast') sky(null)
        const button = node.querySelector('button')
        if (button) button.textContent = t('Retry', 'மீண்டும் முயல்க')
        else
          node.innerHTML = `<div class="row live-error">${t('Data unavailable.', 'தகவல் கிடைக்கவில்லை.')}
          <button class="outline" data-action="retry-live" aria-label="${key === 'air' ? t('Retry air quality', 'மீண்டும் முயல்க · காற்றின் தரம்') : t('Retry weather', 'மீண்டும் முயல்க · வானிலை')}">${t('Retry', 'மீண்டும் முயல்க')}</button></div>`
      })
      .finally(() => node.setAttribute('aria-busy', 'false'))
  }
}
