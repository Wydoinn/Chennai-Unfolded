import { getCache, waitUntil } from '@vercel/functions'
import { handler } from './calendar.js'
import { createRefresh } from './refresh.js'

// Resolve the cache inside each invocation. There is no persistent local disk
// or background timer. Keep outstanding publisher requests alive after sending JSON.
const city = createRefresh({
  enabled: process.env.CITY_UPDATES !== 'off',
  getCache,
})
export const updates = handler(city, false, waitUntil)
export const calendar = handler(city, true, waitUntil)
