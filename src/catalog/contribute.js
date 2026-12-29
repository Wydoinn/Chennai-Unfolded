import { byId } from './content.js'
import { t, get, save } from '../shared/ui.js'
import { topics, proposal, sameProposal } from '../shared/submission.js'
export function contribution(id = '') {
  return `<details class="fold"><summary>${id ? t('Suggest a correction', 'திருத்தம் பரிந்துரைக்க') : t('Suggest a place or event', 'இடம் அல்லது நிகழ்ச்சியைப் பரிந்துரைக்க')}</summary>
 <p>${t('Include a public source and what changed. Omit personal data and sensitive locations. Prepare a file for the editor. If online review is available, you can also send it here. Nothing is sent or published automatically.', 'மாற்றத்தையும் பொது ஆதாரத்தையும் குறிப்பிடுங்கள். தனிப்பட்ட தகவல்களையும் பாதுகாக்கப்பட்ட இடங்களையும் தவிருங்கள். ஆசிரியருக்கான கோப்பைத் தயாரிக்கவும். இணையவழி ஆய்வு வசதி இருந்தால் இங்கேயே அனுப்பலாம். தானாக அனுப்பவோ வெளியிடவோ மாட்டோம்.')}</p>
 <form data-proposal="${id}"><div class="fields"><label>${t('Type', 'வகை')}<select name="topic">${Object.entries(
   topics,
 )
   .filter(([k]) => (id ? k !== 'new' : ['new', 'event'].includes(k)))
   .map(([k, v]) => `<option value="${k}">${t(...v)}</option>`)
   .join('')}</select></label>
 <label>${t('Public HTTPS source', 'பொது HTTPS ஆதாரம்')}<input type="url" required maxlength="400" name="evidence"></label>
 <label>${t('Details · 20–800 characters', 'விவரம் · 20–800 எழுத்துகள்')}<textarea name="detail" rows="4" required minlength="20" maxlength="800"></textarea></label></div><input name="company" hidden autocomplete="off" tabindex="-1">
 <button class="outline">${t('Prepare review file', 'கோப்பைத் தயாரிக்க')}</button><div role="status"></div></form></details>`
}
document.addEventListener('submit', async (event) => {
  const form = event.target
  if (!form.matches('[data-proposal]')) return
  event.preventDefault()
  const row = proposal({ ...Object.fromEntries(new FormData(form)), place: form.dataset.proposal }, byId)
  const status = form.lastElementChild
  if (!row) {
    status.textContent = t(
      'Check the public source and use plain text without links.',
      'ஆதாரத்தைச் சரிபார்த்து விவரத்தில் இணைப்புகள் இல்லாமல் எழுதுங்கள்.',
    )
    return
  }
  const previous = form.querySelector('a[download]')
  const last = get('review-time', 0)
  if (form.previous && sameProposal(row, form.previous) && previous) return
  if (previous) URL.revokeObjectURL(previous.href)
  if (Date.now() - last < 15000) {
    status.textContent = t('Wait 15 seconds between files.', '15 விநாடிகள் காத்திருக்கவும்.')
    return
  }
  form.previous = row
  save('review-time', Date.now())
  const a = document.createElement('a')
  a.textContent = t('Download JSON for manual review', 'ஆய்வுக்கான JSON கோப்பைப் பதிவிறக்கு')
  a.download = 'chennai-suggestion.json'
  a.href = URL.createObjectURL(new Blob([JSON.stringify(row)], { type: 'application/json' }))
  a.className = 'inline'
  const message = document.createElement('p')
  message.textContent = t(
    'Share the file privately with the editor through your agreed channel.',
    'நீங்கள் ஒப்புக்கொண்ட தனிப்பட்ட வழியில் ஆசிரியருக்குக் கோப்பை அனுப்புங்கள்.',
  )
  status.replaceChildren(a, message)
  if (!navigator.onLine) return
  try {
    const ready = await fetch('./healthz', { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    if (!ready.ok || !(await ready.json()).review || !a.isConnected) return
  } catch {
    return
  }
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'primary'
  button.textContent = t('Send to editor for review', 'ஆசிரியர் ஆய்வுக்கு அனுப்பு')
  message.textContent = t(
    'Only the selected place, type, text and source link will go to the private review queue.',
    'தேர்ந்தெடுத்த இடம், வகை, விவரம், ஆதார இணைப்பு மட்டும் தனிப்பட்ட ஆய்வுப் பட்டியலுக்குச் செல்லும்.',
  )
  button.onclick = async () => {
    button.disabled = true
    try {
      const result = await fetch('./api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(row),
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      })
      if (result.status !== 202) throw Error()
      message.textContent = t(
        'Received for review. Nothing has been published.',
        'ஆய்வுக்குப் பெறப்பட்டது. எதுவும் வெளியிடப்படவில்லை.',
      )
      button.remove()
    } catch {
      button.disabled = false
      message.textContent = t(
        'Delivery unconfirmed. Try later or share the file privately.',
        'பெற்றது உறுதியாகவில்லை. பிறகு முயலுங்கள் அல்லது கோப்பைத் தனியாக அனுப்புங்கள்.',
      )
    }
  }
  status.append(button)
})

function clear(form) {
  const file = form.querySelector('a[download]')
  if (file) URL.revokeObjectURL(file.href)
  form.lastElementChild.replaceChildren()
  form.previous = null
}
document.addEventListener('input', ({ target }) => {
  const form = target.closest('form[data-proposal]')
  if (form) clear(form)
})
document.addEventListener(
  'close',
  ({ target }) => {
    target.querySelectorAll?.('form[data-proposal]').forEach(clear)
  },
  true,
)
