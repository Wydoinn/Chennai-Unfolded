// The scrubber drives each eight-second shot, including its caption and cut.
// No independent animation clock needs to be suspended or rewound.
const progress = (time, start, duration) => Math.min(1, Math.max(0, (time - start) / duration))

export function titles(stage) {
  const line = stage.querySelector('.film-line')
  const veil = stage.querySelector('.film-veil')
  return (second, playing, reduce) => {
    const time = playing && !reduce ? second : 3
    const rise = (1 - progress(time, 0.28, 0.85)) ** 3
    line.style.transform = 'translateY(' + 10 * rise + 'px)'
    line.style.opacity = 1 - rise - progress(time, 5.55, 0.6) ** 2
    veil.style.opacity = (1 - progress(time, 0, 0.45)) ** 2 + progress(time, 7.6, 0.4) ** 2
  }
}
