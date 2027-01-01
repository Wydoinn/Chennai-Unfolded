// A single, original ink drawing. The windows and arches repeat like a block print.
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
export function street() {
  return `<div class="street" aria-hidden="true"><svg viewBox="0 0 1380 154" preserveAspectRatio="xMidYMax slice">
    <g fill="#b86437" opacity=".34">${repeat(34, (i) => `<rect x="${i * 43}" y="${68 + 30 * Math.sin(i * 4)}" width="44" height="112"/>`)}</g>
    <g class="frontage" stroke="currentColor" stroke-width="2" fill="var(--morning)">
    ${repeat(
      12,
      (i) => `<g transform="translate(${(i - 1) * 138} ${[38, 14, 45, 29][i % 4]})">
    <path d="M0 130V18H138V130M0 24H138M-2 65H140V70H-2ZM12 18V10H46Q69 -8 92 10H126V18"/>
    ${repeat(5, (j) => `<path transform="translate(${j * 26 + 8} 0)" d="M0 60V42a9 9 0 1 1 18 0V60ZM9 33V60M0 44H18M0 126V88a9 9 0 0 1 18 0V126M4 94H14V126H4Z"/>`)}</g>`,
    )}
    </g>
    <path stroke="currentColor" stroke-width="6" d="M0 149H1380"/>
    <g class="tram" stroke="#092f32" stroke-width="3"><path fill="#cf512b" d="M3 127V85Q4 75 15 75H154Q163 75 168 89L177 110V136H3Z"/>
    ${repeat(7, (i) => `<rect x="${10 + i * 20}" y="83" width="16" height="24" rx="2" fill="#ffe6af"/>`)}
    <path fill="#ffe6af" d="M150 83H162L173 107H150Z"/><path stroke="#ffe6af" d="M4 118H176"/>
    ${repeat(2, (i) => `<circle cx="${32 + 109 * i}" cy="135" r="10" fill="#ffe6af" stroke-width="7"/>`)}</g>
  </svg></div>`
}
