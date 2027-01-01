// One clock for the painting, scroll, film and local map. A subscription
// lasts one frame. Callers reschedule only while there is something to draw.
let ticket = 0
const queue = new Set()
function wake() {
  if (!ticket && queue.size && !document.hidden) ticket = requestAnimationFrame(flush)
}
function flush(time) {
  ticket = 0
  for (const task of [...queue]) if (queue.delete(task)) task(time)
}
export function frameFor(task) {
  queue.add(task)
  wake()
  return task
}
export function cancelFrame(task) {
  queue.delete(task)
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return wake()
  cancelAnimationFrame(ticket)
  ticket = 0
})
