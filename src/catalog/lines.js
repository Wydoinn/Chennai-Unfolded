// CMRL passenger services. Order numbers are stable IDs from
// the station catalog, not station numbers or platform assignments.
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
export const lines = [
  {
    line: 'blue',
    short: ['Blue', 'நீல'],
    sequence: [...range(32, 40).reverse(), ...range(0, 16)],
    color: '#1266af',
    label: ['Blue Line', 'நீல வழித்தடம்'],
  },
  {
    line: 'green',
    short: ['Green', 'பச்சை'],
    sequence: [3, ...range(17, 30), 13, 31],
    color: '#147146',
    label: ['Green Line', 'பச்சை வழித்தடம்'],
  },
  {
    line: 'yellow',
    short: ['Yellow', 'மஞ்சள்'],
    sequence: [...range(41, 50), 28],
    color: '#e7ad10',
    label: ['Yellow Line', 'மஞ்சள் வழித்தடம்'],
  },
]
export function linesAt(order) {
  return lines.filter(({ sequence }) => sequence.includes(order))
}
