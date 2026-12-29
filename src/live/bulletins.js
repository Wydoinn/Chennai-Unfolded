import { mtc, southern } from '../catalog/fieldwork.js'
import { t, link, icon, href } from '../shared/ui.js'
import { updatesFor } from './events.js'
const metroSource = 'https://chennaimetrorail.org/press-release/'
import { sources } from '../catalog/content.js'

export function transport() {
  return `<div class="transport-links">
 ${link('https://chennaimetrorail.org/time-table/', t('Train timetable', 'ரயில் அட்டவணை'))}
 ${link(sources.metro, t('Fares & journey planner', 'கட்டணமும் பயணத் திட்டமும்'))}
 ${href('map', icon('Map', 17) + t('Metro map', 'மெட்ரோ வரைபடம்'), 'inline', '&amp;layer=metro')}
 ${href('atlas', icon('Route', 17) + t('Lines & interchanges', 'வழித்தடங்களும் சந்திப்புகளும்'), 'inline', '&amp;section=metro')}
 ${link(mtc, t('MTC bus schedule', 'மாநகரப் பேருந்து நேரம்'))}${link(southern, t('Suburban rail & MRTS', 'புறநகர் மற்றும் பறக்கும் ரயில்'))}
 </div>${updatesFor('metro')}${link(metroSource, t('CMRL announcements', 'மெட்ரோ அறிவிப்புகள்'))}`
}
export function bulletins() {
  return `<div class="bulletins">
    <section><h2>${t('Local reports', 'உள்ளூர் செய்திகள்')}</h2><p>${t('Publication dates only. Check the source for changes.', 'இவை வெளியீட்டுத் தேதிகள். மாற்றங்களுக்கு மூலத்தைப் பார்க்கவும்.')}</p>
    ${updatesFor('reports')}</section>
    <section><h2>${t('Plan a visit', 'வருகைத் தகவல்')}</h2><p>${t('Regular hours and fees may change on holidays.', 'விடுமுறையில் நேரமும் கட்டணமும் மாறலாம்.')}</p>${updatesFor('visits')}</section></div>`
}
export function directories() {
  const links = [
    ['https://www.bapasi.com/', 'Chennai Book Fair'],
    ['https://mausam.imd.gov.in/chennai/', 'IMD Chennai'],
    ['https://incois.gov.in/site/services/hwa.jsp', 'INCOIS'],
    ['https://mychennaicity.in/chennai-local-events', 'mychennaicity.in'],
    ['https://musicacademymadras.in/conference-concerts/', 'Music Academy'],
    ['https://kalakshetra.in/others/programs-events/', 'Kalakshetra'],
    ['https://dakshinachitra.net/events/', 'DakshinaChitra'],
    ['https://www.bhavanschennai.org/events_news.php', 'Bharatiya Vidya Bhavan'],
    ['https://www.indian-heritage.org/musicseason/sch.html', 'Indian Heritage'],
    ['https://www.chennaidecemberseason.com/', 'Chennai December Season'],
    ['https://karnatikbuzz.com/', 'Karnatik Buzz'],
    ['https://themadrasday.in/', 'Madras Day'],
    ['https://www.madrasinherited.in/heritage-walks', 'Madras Inherited'],
    ['https://hrce.tn.gov.in/hrcehome/hrce-festival-calendar.php', 'Tamil Nadu temple festivals'],
    ['https://www.tamilnadutourism.tn.gov.in/events', 'Tamil Nadu Tourism'],
    ['https://chennaicorporation.gov.in/gcc/', 'Greater Chennai Corporation'],
    ['https://chennai.nic.in/category/press-release/', 'Chennai District'],
  ]
  return `<details class="publisher-list"><summary>${t('Browse publisher calendars and notices', 'நிகழ்ச்சி நிரல்களும் அறிவிப்புகளும்')}</summary><div class="row">${links.map(([url, name]) => link(url, name)).join('')}</div></details>`
}

export function seasons() {
  return `<details class="publisher-list"><summary>${t('Annual festivals & seasonal notes', 'ஆண்டு விழாக்களும் பருவ நிகழ்ச்சிகளும்')}</summary>
 <p>${t('Seasonal guide only. Check each edition for dates, tickets and venue changes.', 'பருவ வழிகாட்டி மட்டும். ஆண்டுதோறும் தேதிகள், இடம், நுழைவுச் சீட்டு விவரங்களை உறுதிப்படுத்துங்கள்.')}</p>
 <p>${link('https://www.tn.gov.in/about_tn.php', t('Pongal', 'பொங்கல்'))} · ${t('January harvest festival. Check holiday closures before a museum visit.', 'ஜனவரி அறுவடைத் திருநாள். அருங்காட்சியக விடுமுறைகளைச் சரிபாருங்கள்.')}</p>
 <p>${link('https://themadrasday.in/', t('Madras Day', 'சென்னை தினம்'))} · ${t('Follow the organisers for heritage walks and talks.', 'மரபு நடைப்பயணங்கள், உரைகளுக்கான அறிவிப்புகளைப் பாருங்கள்.')}</p>
 <p>${href('atlas', t('Margazhi', 'மார்கழி'), 'inline', '&amp;collection=season')} · ${t('For concerts and dance, compare sabha programmes and booking windows.', 'இசை, நடன நிகழ்ச்சிகளுக்குச் சபைகளின் நிரலையும் முன்பதிவு நேரத்தையும் ஒப்பிடுங்கள்.')}</p></details>`
}
