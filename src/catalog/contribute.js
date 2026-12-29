import { byId } from './content.js'
import { t, get, save } from '../shared/ui.js'
import { topics, proposal, sameProposal } from '../shared/submission.js'
export function contribution(id = '') {
  return `<details class="fold"><summary>${id ? t('Suggest a correction', 'திருத்தம் பரிந்துரைக்க') : t('Suggest a place or event', 'இடம் அல்லது நிகழ்ச்சியைப் பரிந்துரைக்க')}</summary>
 <p>${t('Include a public source and what changed. Omit personal data and sensitive locations. Download the review file and send it to the guide editor through your agreed channel. Nothing is submitted or published automatically.', 'மாற்றத்தையும் பொது ஆதாரத்தையும் குறிப்பிடுங்கள். தனிப்பட்ட தகவல்களையும் பாதுகாக்கப்பட்ட இடங்களையும் தவிருங்கள். கோப்பைப் பதிவிறக்கி நீங்கள் ஒப்புக்கொண்ட வழியில் ஆசிரியருக்கு அனுப்புங்கள். தானாக அனுப்பவோ வெளியிடவோ மாட்டோம்.')}</p>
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
document.addEventListener('submit', (event) => {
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
  const last = get('review-time', 0)
  if (Date.now() - last < 15000) {
    status.textContent = t('Wait 15 seconds between files.', '15 விநாடிகள் காத்திருக்கவும்.')
    return
  }
  if (form.previous && sameProposal(row, form.previous)) {
    status.textContent = t('Already prepared. Use the download link.', 'கோப்பு ஏற்கெனவே தயாரானது.')
    return
  }
  form.previous = row
  save('review-time', Date.now())
  const a = document.createElement('a')
  a.textContent = t('Download JSON for manual review', 'ஆய்வுக்கான JSON கோப்பைப் பதிவிறக்கு')
  a.download = 'chennai-suggestion.json'
  a.href = URL.createObjectURL(new Blob([JSON.stringify(row)], { type: 'application/json' }))
  a.className = 'inline'
  a.onclick = () =>
    setTimeout(() => {
      URL.revokeObjectURL(a.href)
      a.remove()
      form.previous = null
    }, 1000)
  status.replaceChildren(a)
})
