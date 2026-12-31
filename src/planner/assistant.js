import { places, byId, categories } from '../catalog/content.js'
import { areas } from '../catalog/neighbourhoods.js'
import { name, lang, t, get, save, href, km, link } from '../shared/ui.js'
import { escapeHTML as esc } from '../shared/core.js'
import { localDate, day } from '../../server/dates.js'
import { weather, modelDays } from '../live/services.js'
import { calendarFile, schedule, suggest, clockText, dayMinutes, matchesPreferences } from './schedule.js'
import { trait } from '../catalog/visits.js'
const states = {
  regular: ['Within regular hours', 'வழக்கமான நேரம்'],
  unknown: ['Hours unknown', 'நேரம் தெரியவில்லை'],
  closed: ['Scheduled closure', 'விடுமுறை'],
  outside: ['Outside hours or overlaps closing', 'நேரம் பொருந்தவில்லை'],
  confirm: ['Published hours conflict', 'நேரங்களில் முரண்பாடு'],
}
function visitTime(minute) {
  const offset = Math.floor(minute / dayMinutes)
  if (!offset) return clockText(minute)
  const label = offset === 1 ? t('next day', 'அடுத்த நாள்') : t('+' + offset + ' days', '+' + offset + ' நாட்கள்')
  return clockText(minute) + ' (' + label + ')'
}
function admission(rows, cost) {
  const missing = rows.filter((row) => row.price == null).length
  if (missing === rows.length) return t('Fee unknown', 'கட்டணம் தெரியவில்லை')
  const subtotal = t('Known adult admission only', 'தெரிந்த பெரியவர் கட்டணம் மட்டும்') + ' ₹' + cost
  if (!missing) return subtotal
  return (
    subtotal +
    ' · ' +
    t(
      'Fee unknown for ' + missing + (missing === 1 ? ' stop' : ' stops'),
      missing + (missing === 1 ? ' இடத்துக்குக்' : ' இடங்களுக்குக்') + ' கட்டணம் தெரியவில்லை',
    )
  )
}
function report(plan, options, check = false) {
  const { rows, cost, walk, over, overBudget, overWalk, departure } = plan
  const travel = (leg) =>
    !leg
      ? ''
      : leg.unknown
        ? t('Transfer allowance', 'பயணத்துக்கு ஒதுக்கிய நேரம்') +
          ' ' +
          leg.minutes +
          t(' min · time unknown', ' நிமி · நேரம் தெரியவில்லை') +
          (leg.metro === false ? t(' · no distinct Metro pair', ' · மெட்ரோ இணைப்பு இல்லை') : '')
        : km(leg.metres / 1000) + ' · ' + leg.minutes + t(' min estimated', ' நிமி கணிப்பு')
  return `<h3>${esc(plan.date || options.date)} · IST</h3>${departure ? '<p>' + name(byId.get(options.origin)) + ' · ' + travel(departure) + '</p>' : ''}
 <ol>${rows
   .map(
     ({
       id,
       minute,
       end,
       transfer,
       state,
       meal,
       price,
     }) => `<li>${transfer ? '<small>' + travel(transfer) + (meal ? ' + ' + meal + t(' min meal', ' நிமி உணவு') : '') + '</small>' : ''}
 <b>${visitTime(minute)} – ${visitTime(end)}</b> · ${name(byId.get(id))}<small>${t(...states[state])} · ${price == null ? t('Fee unknown', 'கட்டணம் தெரியவில்லை') : '₹' + price}
 ${trait(byId.get(id), 'context') ? t(' · Verify access before travel', ' · அனுமதியை உறுதி செய்யவும்') : ''}
 ${check && (!matchesPreferences(byId.get(id), options) || (options.known && state !== 'regular')) ? t(' · Outside preferences', ' · விருப்பத்திற்குப் பொருந்தவில்லை') : ''}</small></li>`,
   )
   .join('')}</ol>
 <p>${admission(rows, cost)}${overBudget ? t(' · Over budget', ' · பட்ஜெட்டை மீறுகிறது') : ''}${options.mode === 'walk' ? ' · ' + km((walk + (departure?.metres || 0)) / 1000) + t(' mapped walking only', ' கணித்த நடை மட்டும்') : ''}${overWalk ? t(' · Walking limit exceeded', ' · நடை வரம்பை மீறுகிறது') : ''}</p>
 ${over ? '<strong>' + t('Exceeds the time available or crosses midnight.', 'நேர வரம்பை அல்லது நள்ளிரவைத் தாண்டுகிறது.') + '</strong>' : ''}`
}
// Track a draft against its day, independent of the current tab position.
const drafts = new WeakMap()
export function setup(root, stops, index) {
  const ids = stops.slice()
  const draft = drafts.get(stops)
  const prefs = draft?.fields || get('schedule-' + index, {})
  const now = Date.now()
  if (!draft && prefs.date < localDate(now)) delete prefs.date
  const select = (key, en, ta, values, initial = '') =>
    `<label>${t(en, ta)}<select name="${key}">${values.map(([v, text]) => `<option value="${esc(v)}" ${String(prefs?.[key] ?? initial) === String(v) ? 'selected' : ''}>${text}</option>`).join('')}</select></label>`
  const input = (key, en, ta, type, value, attrs = 'required') =>
    `<label>${t(en, ta)}<input name="${key}" type="${type}" value="${esc(prefs?.[key] ?? value)}" ${attrs}></label>`
  const minutes = (values) => values.map((n) => [n, n + t(' min', ' நிமி')])
  const any = ['', t('Any', 'எதுவும்')]
  root.innerHTML = `<form><p class="schedule-stale" aria-live="polite" hidden>${t('Results are out of date. Check this day or suggest a trip again.', 'முடிவுகள் பழையவை. நாளை மீண்டும் சரிபார்க்கவும் அல்லது புதிய பயணத்தைப் பரிந்துரைக்கக் கோரவும்.')}</p><p>${t('Check this day in order or suggest a new trip from a starting point. Times are in Chennai.', 'இன்றைய திட்டத்தைச் சரிபார்க்கலாம் அல்லது தொடக்க இடத்திலிருந்து புதிய பயணத்தைத் தேர்ந்தெடுக்கலாம். சென்னை நேரம்.')}</p>
 <div class="fields">
 ${input('date', 'Visit date', 'தேதி', 'date', localDate(now + index * day), 'required min="2000-01-01" max="2099-12-24"')}
 ${input('start', 'Start time', 'தொடக்க நேரம்', 'time', '09:00')}
 ${select(
   'duration',
   'Available per day',
   'ஒரு நாளில் உள்ள நேரம்',
   [
     [120, t('2 hours', '2 மணி')],
     [240, t('Half day', 'அரை நாள்')],
     [480, t('Full day', 'முழு நாள்')],
   ],
   240,
 )}
 ${select('mode', 'Travel', 'பயணம்', [
   ['walk', t('Walk', 'நடை')],
   ['drive', t('Drive', 'வாகனம்')],
   ['cycle', t('Cycle · mixed traffic', 'மிதிவண்டி · பொதுச் சாலை')],
   ['metro', t('Metro + transfer allowance', 'மெட்ரோ மற்றும் பயண நேரம்')],
 ])}
 ${select('stay', 'Minutes per visit', 'ஒவ்வோர் இடத்திலும் நேரம்', minutes([15, 30, 45, 60, 90, 120]), 45)}
 ${select('meal', 'Meal after stop two', 'இரண்டாம் இடத்துக்குப் பின் உணவு', minutes([0, 30, 60]), 30)}
 ${select('buffer', 'Unmapped transfer allowance', 'வழித் தகவல் இல்லாத பயண நேரம்', minutes([15, 30, 45, 60, 90, 120]), 45)}
 ${input('budget', 'Admission cap per adult (₹)', 'நுழைவுக் கட்டண வரம்பு (₹)', 'number', '', 'min="0" max="100000"')}
 ${select('walk', 'Mapped walking limit', 'நடை வரம்பு', [any, ...[500, 1000, 2000, 5000].map((n) => [n, km(n / 1000)])])}
 ${select(
   'origin',
   'New trips start near',
   'புதிய பயணத்தின் தொடக்கம்',
   places.map((p) => [p.id, name(p)]),
   'central',
 )}
 ${select(
   'count',
   'New trip length',
   'புதிய பயண நாட்கள்',
   [1, 2, 3, 4, 5, 6, 7].map((n) => [n, n + t(' days', ' நாட்கள்')]),
 )}
 ${select('area', 'Neighbourhood', 'பகுதி', [any, ...areas.map((a) => [a.name, esc(t(a.name, a.ta))])])}
 ${select('interest', 'Interest', 'விருப்பம்', [
   any,
   ...Object.entries(categories)
     .filter(([k]) => !['metro', 'transit'].includes(k))
     .map(([k, v]) => [k, t(...v)]),
 ])}
 ${select('setting', 'Weather preference', 'வானிலை விருப்பம்', [any, ['indoor', t('Rain or heat · indoor', 'மழை அல்லது வெயில் · உட்புறம்')], ['outdoor', t('Outdoors', 'வெளிப்புறம்')]])}
 </div><div class="checks">${[
   ['family', 'Family picks', 'குடும்பத்துடன்'],
   ['access', 'Wheelchair provision', 'சக்கர நாற்காலி வசதி'],
   ['known', 'Confirmed regular hours only', 'வழக்கமான நேரம் தெரிந்தவை மட்டும்'],
 ]
   .map(
     ([k, en, ta]) =>
       `<label><input type="checkbox" name="${k}" ${prefs?.[k] ? 'checked' : ''}>${t(en, ta)}</label>`,
   )
   .join('')}</div>
 <small>${t('A cap excludes unknown fees from suggestions. Food and transport are extra. Walking limits apply to mapped walking legs only. Metro times and unmatched legs use your allowance. Verify holidays, traffic and access.', 'கட்டண வரம்பு வைத்தால் கட்டணம் தெரியாத இடங்கள் பரிந்துரைக்கப்படாது. உணவு, பயணம் தனி. நடை வரம்பு வரைபடத்தில் உள்ள நடைப் பயணத்துக்கு மட்டும். மெட்ரோவுக்கும் தெரியாத வழிகளுக்கும் நீங்கள் ஒதுக்கிய நேரம் பயன்படும். விடுமுறை, அனுமதியை உறுதிப்படுத்துங்கள்.')}</small>
 <div class="row">${ids.length ? `<button class="primary" value="check">${t('Check this day', 'நாளைச் சரிபார்')}</button>` : ''}<button class="outline" value="new">${t('Suggest a trip', 'பயணப் பரிந்துரை')}</button></div></form>
 <div role="status"></div><p class="sun-times"></p>`
  const form = root.querySelector('form'),
    output = form.nextElementSibling,
    warning = form.querySelector('.schedule-stale')
  let checked = !!draft?.checked
  warning.hidden = !checked
  let revision = 0
  form.oninput = () => {
    revision++
    drafts.set(stops, { fields: Object.fromEntries(new FormData(form)), checked })
    warning.hidden = !checked
    output.replaceChildren()
    root.lastElementChild.textContent = ''
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    const n = ++revision,
      o = Object.fromEntries(new FormData(form))
    checked = true
    warning.hidden = true
    drafts.set(stops, { fields: o, checked })
    save('schedule-' + index, o)
    const check = ids.length && event.submitter?.value !== 'new'
    output.textContent = t('Checking stops…', 'இடங்களைச் சரிபார்க்கிறோம்…')
    if (import.meta.env.VITE_WEATHER !== 'off' && navigator.onLine)
      weather('forecast')
        .then((v) => {
          const date = modelDays(v).find((d) => d.date === o.date)
          if (n === revision && date)
            root.lastElementChild.innerHTML =
              link('https://open-meteo.com/', 'Open-Meteo') +
              ' · ' +
              (v.stale ? t('Stale', 'பழைய கணிப்பு') : '') +
              t(' Sunrise / sunset ', ' சூரிய உதயம் / மறைவு ') +
              date.rise.slice(11) +
              ' / ' +
              date.set.slice(11) +
              ' · ' +
              date.hi +
              '°C' +
              (date.rain == null
                ? ''
                : ' · ' + t('Peak rain chance ', 'அதிகபட்ச மழை வாய்ப்பு ') + date.rain + '%') +
              (date.rain > 0
                ? ' · ' +
                  href(
                    'atlas',
                    t('Rainy-day alternatives', 'மழை நாளுக்கான இடங்கள்'),
                    'inline',
                    '&amp;collection=monsoon',
                  )
                : '')
        })
        .catch(() => {})
    const plans = check ? [await schedule(ids, o)] : await suggest(o)
    if (n !== revision) return
    output.innerHTML = plans.map((p) => report(p, o, check)).join('')
    if (!check && plans.length < +o.count)
      output.innerHTML += `<p>${t('No further days match. Try another date or broaden your filters.', 'மேலும் நாட்கள் பொருந்தவில்லை. வேறு தேதி அல்லது விருப்பங்களை முயலுங்கள்.')}</p>`
    if (!plans.length) return
    if (!check)
      output.innerHTML += href(
        'plan',
        t('Preview stops only', 'இடங்களின் முன்னோட்டம்'),
        'primary',
        '&amp;days=' + plans.map((p) => p.rows.map((r) => r.id).join(',')).join('~'),
      )
    if (plans.some((p) => p.over || p.rows.some((r) => ['closed', 'outside'].includes(r.state)))) return
    for (const plan of plans) {
      const button = document.createElement('button')
      button.className = 'inline'
      button.textContent = t('Tentative calendar · ', 'தற்காலிக நாள்காட்டி · ') + (plan.date || o.date)
      button.onclick = () => {
        const a = document.createElement('a')
        a.download = 'chennai-' + (plan.date || o.date) + '.ics'
        a.href = URL.createObjectURL(
          new Blob([calendarFile(plan.rows, plan.date || o.date, lang)], { type: 'text/calendar' }),
        )
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      }
      output.append(button)
    }
  }
}
