import { get, save, t, href, name, toast } from '../shared/ui.js'
import { cleanLists, escapeHTML as esc } from '../shared/core.js'
import { byId } from './content.js'
import { visited } from './cards.js'
export let lists = cleanLists(get('lists', []))
export function mergeLists(incoming) {
  const combined = cleanLists([...lists, ...incoming])
  const skipped = incoming.some(
    (l) => !combined.some((c) => c.title === l.title && l.ids.every((id) => c.ids.includes(id))),
  )
  lists = combined
  save('lists', lists)
  return skipped
}
export function listPicker(id) {
  return `<details class="fold"><summary>${t('Add to a personal list', 'என் பட்டியலில் சேர்')}</summary>
 <form id="list-form" data-id="${id}"><div class="fields"><label>${t('New or existing list name', 'புதிய அல்லது ஏற்கெனவே உள்ள பட்டியலின் பெயர்')}<input name="title" maxlength="48" required list="my-lists"><datalist id="my-lists">${lists.map((l) => `<option value="${esc(l.title)}"></option>`).join('')}</datalist></label></div>
 <button class="outline">${t('Save to list', 'பட்டியலில் சேமி')}</button></form></details>`
}
export function personal() {
  const explored = new Set(
    [...visited]
      .map((id) => byId.get(id))
      .filter((p) => !p.line)
      .map((p) => p.en.area),
  )
  return `<details class="fold" id="personal"><summary>${t('My lists', 'என் பட்டியல்கள்')} · ${lists.length} / 20</summary>
 <p>${t('Open a place to create a list or add to one. Sharing includes only the selected pins.', 'பட்டியல் உருவாக்க அல்லது அதில் சேர்க்க ஓர் இடத்தைத் திறக்கவும். தேர்ந்தெடுத்த இடங்கள் மட்டும் பகிரப்படும்.')}</p>
 ${lists
   .map(
     (
       l,
       i,
     ) => `<h3>${esc(l.title)}</h3>${l.ids.map((id) => `<div class="row"><button class="inline" data-story="${id}">${name(byId.get(id))}</button><button data-unlist="${i}" data-id="${id}" class="inline">${t('Remove', 'நீக்கு')}</button></div>`).join('')}
 <div class="row">${l.ids.length ? href('map', t('Map', 'வரைபடம்'), 'outline', '&amp;overview=1&amp;pins=' + l.ids.join(',')) + `<button class="outline" data-list-share="${i}">${t('Share pins', 'இடங்களைப் பகிர்')}</button>` : `<button data-unlist="${i}" class="outline">${t('Delete empty list', 'காலிப் பட்டியலை நீக்கு')}</button>`}</div>`,
   )
   .join('')}</details>
 <p id="explored">${t('Visited', 'பார்த்தவை')} · ${visited.size} · ${explored.size} ${t('neighbourhoods', 'பகுதிகள்')}</p>`
}
export function registerLists(share) {
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'list-form') return
    e.preventDefault()
    const rows = cleanLists([{ title: e.target.elements.title.value, ids: [e.target.dataset.id] }])
    const problem = !rows.length || mergeLists(rows)
    document.querySelector('#feedback').textContent = problem
      ? t('Check the name and 20-list limit', 'பெயர், பட்டியல் வரம்பைச் சரிபாருங்கள்')
      : t('Saved to list', 'பட்டியலில் சேமித்தோம்')
    if (!problem) sync()
  })
  function sync() {
    const node = document.querySelector('#personal')
    if (!node) return
    const open = node.open
    document.querySelector('#explored').remove()
    node.outerHTML = personal()
    document.querySelector('#personal').open = open
  }
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const { unlist, listShare, id, action } = button.dataset
    if (action === 'visited') sync()
    if (listShare !== undefined) share('?view=map&overview=1&pins=' + lists[listShare].ids.join(','))
    if (unlist !== undefined) {
      const row = lists[unlist]
      if (id) row.ids = row.ids.filter((v) => v !== id)
      else if (!row.ids.length) lists.splice(Number(unlist), 1)
      save('lists', lists)
      sync()
      document.querySelector('#personal summary').focus()
      toast(t('List updated', 'பட்டியல் மாறியது'))
    }
  })
}
