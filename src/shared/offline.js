import { t, toast } from './ui.js'

export const offlineControls =
  () => `<details class="fold" id="offline-files"><summary>${t('Offline guide', 'இணையமில்லா வழிகாட்டி')}</summary>
 <p>${t('Installation keeps the guide, thumbnail images and street graphs here. Large photos load on demand. Videos, new bulletins and online map tiles need a connection.', 'வழிகாட்டி, சிறுபடங்கள், சாலைத் தரவு இங்கு சேமிக்கப்படும். பெரிய படங்கள் தேவைக்கேற்ப ஏறும். காணொளிகள், புதிய அறிவிப்புகள், இணைய வரைபடத்திற்கு இணைப்பு தேவை.')}</p>
 <div class="row"><button class="outline" data-offline="check">${t('Check for updates', 'புதுப்பிப்பைச் சரிபார்')}</button><button class="outline" data-offline="clear">${t('Clear large photos', 'பெரிய படங்களை நீக்கு')}</button></div><small role="status"></small></details>`
async function manage(node, action) {
  const status = node.lastElementChild
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    if (!registration?.active || !navigator.serviceWorker.controller) throw Error()
    if (action === 'check') {
      await registration.update()
      toast(
        t(
          'Update check finished. Reload to use an installed update.',
          'சரிபார்ப்பு முடிந்தது. புதிய பதிப்பைப் பயன்படுத்த மீண்டும் ஏற்றுங்கள்.',
        ),
      )
    }
    const scope = new URL(registration.scope)
    let photos = 0,
      installed = false
    for (const key of await caches.keys()) {
      if (!key.startsWith('chennai-unfolded:' + scope.pathname + ':')) continue
      const cache = await caches.open(key)
      installed ||= !!(await cache.match(new URL('index.html', scope).href))
      for (const req of await cache.keys()) {
        if (!req.url.startsWith(new URL('images/places/atlas-', scope).href)) continue
        if (action === 'clear') await cache.delete(req)
        else photos++
      }
    }
    if (!installed) throw Error()
    status.textContent = t('Installed · large photos', 'நிறுவப்பட்டது · பெரிய படங்கள்') + ' ' + photos
  } catch {
    status.textContent = t(
      'Could not verify offline storage or updates. Check your connection and storage permissions.',
      'சேமிப்பை அல்லது புதுப்பிப்பை உறுதிப்படுத்த இயலவில்லை. இணைப்பையும் அனுமதியையும் சரிபாருங்கள்.',
    )
  }
}
document.addEventListener(
  'toggle',
  ({ target }) => {
    if (target.id === 'offline-files' && target.open) void manage(target)
  },
  true,
)
document.addEventListener('click', ({ target }) => {
  const button = target.closest('[data-offline]')
  if (button) void manage(button.closest('details'), button.dataset.offline)
})

document.addEventListener(
  'toggle',
  async ({ target }) => {
    if (!target.open) return
    if (target.hasAttribute('data-transit')) {
      try {
        await (await import('../transit/screen.js')).plan(target)
      } catch {
        target.querySelector('div').textContent = t('Routes unavailable.', 'தடங்கள் கிடைக்கவில்லை.')
      }
      return
    }
    if (!target.hasAttribute('data-buses')) return
    try {
      await (await import('../planner/bus-panel.js')).buses(target)
    } catch {
      target.querySelector('[data-bus-output]').textContent = t(
        'Bus lookup unavailable.',
        'பேருந்துத் தகவல் கிடைக்கவில்லை.',
      )
    }
  },
  true,
)
