import { instant, localDate } from '../../server/dates.js'
const cache = new Map()
const endpoints = {
  forecast: ['api.open-meteo.com', 'forecast', 'temperature_2m,relative_humidity_2m'],
  air: ['air-quality-api.open-meteo.com', 'air-quality', 'us_aqi,pm2_5'],
}
const validTime = (s) =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) && Number.isFinite(instant(s))
const range = (n, min, max) => Number.isFinite(n) && n >= min && n <= max
export function validate(key, { current: c, daily: d }) {
  if (!validTime(c?.time)) throw Error('Invalid timestamp')
  if (key === 'air') {
    if (!range(c.us_aqi, 0, 2000) || !range(c.pm2_5, 0, 5000)) throw Error('Invalid air data')
    return { time: c.time, aqi: c.us_aqi, pm: c.pm2_5 }
  }
  if (
    !range(c.temperature_2m, -20, 65) ||
    !range(c.relative_humidity_2m, 0, 100) ||
    !Array.isArray(d?.time) ||
    d.time.length !== 3
  )
    throw Error('Invalid weather')
  return {
    time: c.time,
    temp: c.temperature_2m,
    humidity: c.relative_humidity_2m,
    days: d.time.map((date, i) => {
      const rise = d.sunrise[i],
        set = d.sunset[i],
        lo = d.temperature_2m_min[i],
        hi = d.temperature_2m_max[i]
      if (
        !validTime(date + 'T00:00') ||
        !validTime(rise) ||
        !validTime(set) ||
        !rise.startsWith(date) ||
        !set.startsWith(date) ||
        rise >= set ||
        !range(lo, -20, 65) ||
        !range(hi, lo, 65)
      )
        throw Error('Invalid forecast')
      const chance = d.precipitation_probability_max?.[i]
      return { date, rise, set, lo, hi, rain: range(chance, 0, 100) ? chance : null }
    }),
  }
}
async function request(key) {
  const [host, path, current] = endpoints[key]
  const params = new URLSearchParams({
    latitude: '13.08',
    longitude: '80.27',
    current,
    timezone: 'Asia/Kolkata',
    forecast_days: '3',
  })
  if (key === 'forecast')
    params.set('daily', 'temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max')
  for (let i = 0; i < 2; i++) {
    const res = await fetch(`https://${host}/v1/${path}?${params}`, {
      signal: AbortSignal.timeout(6500),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-cache',
    })
    if (!i && res.status >= 500) {
      await new Promise((resolve) => setTimeout(resolve, 950))
      continue
    }
    if (!res.ok || !res.headers.get('content-type')?.includes('application/json'))
      throw Error('Service unavailable')
    return validate(key, await res.json())
  }
}
export async function weather(key, reconnected = false, force = false) {
  const entry = cache.get(key)
  if (!force && entry && entry.until > Date.now() && !(reconnected && entry.failed)) return entry.promise
  const next = { until: Date.now() + 600000, last: entry?.last }
  next.promise = request(key)
    .then((value) => {
      if (instant(value.time) > Date.now() + 3600000 || instant(value.time) < Date.now() - 7200000)
        throw Error('Outside model window')
      next.last = value
      return value
    })
    .catch((e) => {
      next.failed = true
      next.until = Date.now() + 60000
      if (next.last && Date.now() - instant(next.last.time) < 7200000) return { ...next.last, stale: true }
      throw e
    })
  cache.set(key, next)
  return next.promise
}
export function modelDays(value, now = Date.now()) {
  return value.days.filter((d) => d.date >= localDate(now))
}
