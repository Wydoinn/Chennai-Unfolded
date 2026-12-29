import { t } from '../shared/ui.js'
// Links to editorial place pages. Stop coordinates remain independent.
export const connections = {
  rail: {
    MAS: 'central',
    MS: 'station-egmore',
    MSB: 'chennai-beach',
    TBM: 'tambaram',
    RPM: 'port',
    ENR: 'ennore-station',
    MKK: 'rail-kodambakkam',
    WST: 'rail-washermanpet',
    PRGD: 'rail-perungudi',
    TYMR: 'rail-tiruvanmiyur',
    INDR: 'rail-indira',
    MSF: 'rail-fort',
    MCPK: 'rail-chepauk',
    VJM: 'rail-vyasarpadi',
    TNP: 'rail-tondiarpet',
    PER: 'rail-perambur',
    ABU: 'rail-ambattur',
    AVD: 'rail-avadi',
    PV: 'rail-pallavaram',
    CMP: 'rail-chromepet',
    SP: 'rail-saidapet',
    VLCY: 'rail-velachery',
    MTMY: 'rail-thirumayilai',
    MCPT: 'rail-chintadripet',
    MLHS: 'rail-light-house',
  },
  bus: {
    S00473: 'bus',
    S01315: 'manali-bus',
    SM1620: 'mogappair-bus',
    S00680: 'poonamallee-bus',
    S00436: 'kelambakkam-bus',
    SM10028: 'sholinganallur-bus',
  },
}
export const transportLink = Object.fromEntries(
  Object.entries(connections).flatMap(([mode, stops]) =>
    Object.entries(stops).map(([code, id]) => [id, '&amp;section=' + mode + '&amp;stop=' + code]),
  ),
)

export function connectionsPanel(ids, otherMode) {
  return (otherMode ? [otherMode] : ['rail', 'bus'])
    .map(
      (mode) =>
        `<details class="fold" data-transit="${mode}" data-${otherMode ? 'origin' : 'days'}="${ids}"><summary>${mode === 'rail' ? t('Nearby rail & MRTS', 'அருகிலுள்ள ரயில் நிலையங்கள்') : t('Nearby MTC routes', 'அருகிலுள்ள பேருந்துத் தடங்கள்')}</summary><div>${t('Loading…', 'ஏற்றம்…')}</div></details>`,
    )
    .join('')
}
