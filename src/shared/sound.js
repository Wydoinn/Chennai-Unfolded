// Filtered noise in two slow, independent swells. No microphone or media requests.
let context
export const surfPlaying = () => context?.state === 'running'

export async function surf(on, onStateChange) {
  if (!on) {
    if (context) await context.suspend()
    return
  }
  if (!context) {
    context = new AudioContext()
    context.addEventListener('statechange', onStateChange)
    const n = context.sampleRate * 6,
      buffer = context.createBuffer(1, n, context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1
    const level = context.createGain()
    level.gain.value = 0
    level.connect(context.destination)
    for (const [freq, rate] of [
      [450, 0.105],
      [1100, 0.16],
    ]) {
      const input = context.createBufferSource(),
        filter = context.createBiquadFilter(),
        gain = context.createGain()
      input.buffer = buffer
      input.loop = true
      filter.frequency.value = freq
      gain.gain.value = 0.12
      const sweep = context.createOscillator(),
        amount = context.createGain()
      sweep.frequency.value = rate
      amount.gain.value = 0.095
      sweep.connect(amount).connect(gain.gain)
      input.connect(filter).connect(gain).connect(level)
      sweep.start()
      input.start(0, rate * 10)
    }
    // Short attack to avoid a click. The audio clock waits for autoplay permission.
    const start = context.currentTime
    level.gain.setValueAtTime(0, start)
    level.gain.linearRampToValueAtTime(0.6, start + 0.055)
  }
  if (context.state !== 'running') await context.resume()
}
