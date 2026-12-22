import { handler } from './calendar.js'
import { createRefresh } from './refresh.js'

export const city = createRefresh({
  enabled: process.env.CITY_UPDATES !== 'off',
  directory: process.env.CITY_CACHE_DIR || '.cache/city',
})

export const updates = handler(city)
export default handler(city, true)
