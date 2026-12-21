import test from 'node:test'
import assert from 'node:assert/strict'
import { titles } from '../src/cinema/titles.js'

test('Film captions and cuts follow the scrubber, including pause, rewind and reduced motion', () => {
  const line = { style: {} },
    veil = { style: {} }
  const cue = titles({ querySelector: (selector) => (selector === '.film-line' ? line : veil) })
  for (const [position, playing, reduced, caption, cover] of [
    [0, true, false, 0, 1],
    [3, true, false, 1, 0],
    [7, true, false, 0, 0],
    [8, true, false, 0, 1],
    [0, false, false, 1, 0],
    [8, true, true, 1, 0],
    [3, true, false, 1, 0],
  ]) {
    cue(position, playing, reduced)
    assert.equal(line.style.opacity, caption)
    assert.equal(veil.style.opacity, cover)
  }
})
