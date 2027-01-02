// Separate the market print at its natural edges. The street, flowers and
// auto share a single decoded image, even though they pass at different speeds.
const print = (layer, file = 'market') =>
  `<img class="${layer}" data-preview="./images/art/prints/${file}.webp" alt="" decoding="async">`

export function street() {
  return `<div class="street" aria-hidden="true">
    <div class="street-stage">
      <i class="street-sun"></i>
      ${print('station-print', 'central')}
      ${print('arcade')}${print('market-goers')}
      ${print('auto-print')}${print('flowers')}
    </div>
  </div>`
}
