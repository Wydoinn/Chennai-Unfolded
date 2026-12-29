import robotsParser from 'robots-parser'

const agent = 'ChennaiUnfolded/1.0'
const types = {
  html: /^(text\/html|application\/xhtml\+xml)$/,
  json: /^application\/(?:[\w.-]+\+)?json$/,
  xml: /^(?:application|text)\/(?:[\w.-]+\+)?xml$/,
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function read(response, max) {
  if (Number(response.headers.get('content-length')) > max) {
    await response.body?.cancel()
    throw Error('Too large')
  }
  const decoder = new TextDecoder()
  let bytes = 0,
    text = ''
  for await (const chunk of response.body) {
    bytes += chunk.length
    if (bytes > max) throw Error('Too large')
    text += decoder.decode(chunk, { stream: true })
  }
  return text + decoder.decode()
}

// One queue per origin, including robots.txt. No cookies, credentials,
// publisher-provided fetch targets, browser impersonation or redirects.
export function downloader({ request = fetch, now = Date.now, wait = sleep } = {}) {
  const hosts = new Map()
  async function fetchOne(host, url, options, timeoutMs = 10000, method = 'GET') {
    if (host.next > now()) {
      if (host.next - now() > 5000) throw Object.assign(Error('Publisher cooldown'), { retry: host.next })
      await wait(host.next - now())
    }
    const res = await request(url, {
      method,
      headers: { 'User-Agent': agent, ...options },
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    })
    host.next = now() + host.delay
    if (res.status === 429 || res.status === 503) {
      const retry = res.headers.get('retry-after')
      const time = retry && /^\d+$/.test(retry) ? now() + Number(retry) * 1000 : Date.parse(retry)
      host.next = Math.max(host.next, Number.isFinite(time) ? time : now() + 300000)
      await res.body?.cancel()
      throw Object.assign(Error('Publisher cooldown'), { retry: host.next })
    }
    return res
  }
  async function get(host, source, cache) {
    const origin = new URL(source.url).origin
    if (!host.rules || host.until <= now()) {
      const path = origin + '/robots.txt'
      const res = await fetchOne(host, path)
      let rules = ''
      if (res.status === 200) {
        rules = await read(res, 512000)
        if (/<\s*(?:!doctype|html|body)/i.test(rules)) throw Error('Invalid robots')
      } else {
        await res.body?.cancel()
        if (![204, 404, 410].includes(res.status)) throw Error('No robots response')
      }
      host.rules = robotsParser(path, rules)
      host.until = now() + 12 * 3600000
      host.delay = Math.max(1200, (host.rules.getCrawlDelay(agent) || 0) * 1000)
      host.next = now() + host.delay
    }
    if (host.rules.isAllowed(source.url, agent) !== true)
      throw Object.assign(Error('Disallowed'), { retry: host.until, blocked: true })
    if (source.checkOnly) {
      const response = await fetchOne(host, source.url, {}, 10000, 'HEAD')
      return response.status
    }
    const headers = {}
    if (cache.etag) headers['If-None-Match'] = cache.etag
    if (cache.modified) headers['If-Modified-Since'] = cache.modified
    const res = await fetchOne(host, source.url, headers, source.timeoutMs)
    if (res.status === 304 && cache.checked && (cache.etag || cache.modified)) return { unchanged: true }
    const type = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
    if (res.status !== 200 || !types[source.format].test(type)) {
      await res.body?.cancel()
      throw Error('Invalid publisher response')
    }
    return {
      body: await read(res, 3000000),
      etag: res.headers.get('etag'),
      modified: res.headers.get('last-modified'),
    }
  }
  return (source, cache) => {
    const origin = new URL(source.url).origin
    if (!hosts.has(origin)) hosts.set(origin, { tail: Promise.resolve(), next: 0, delay: 1200 })
    const host = hosts.get(origin)
    const job = host.tail.then(() => get(host, source, cache))
    host.tail = job.catch(() => {
      host.next = Math.max(host.next, now() + host.delay)
    })
    return job
  }
}
