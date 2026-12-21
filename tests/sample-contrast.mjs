// Compare nominal text against the actual background under the glyphs.
// Use matching screenshots of the same paused scene, with and without its text.
export async function sampleContrast(lab, info, actual, back) {
  return await lab.evaluate(
    async ({ info, actual, back }) => {
      const load = async (key) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + key
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const ctx = c.getContext('2d')
        ctx.drawImage(img, 0, 0)
        return { data: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }
      }
      const a = await load(actual),
        bg = await load(back)
      const lum = (rgb) =>
        rgb.slice(0, 3).reduce((total, c, i) => {
          const v = c / 255
          return (
            total + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
          )
        }, 0) + 0.05
      return Object.fromEntries(
        info.map(({ s, rect: [x, y, r, f], color }) => {
          const results = [],
            fg = lum(color)
          for (let i = Math.floor(y); i < f; i++)
            for (let j = Math.floor(x); j < r; j++) {
              const id = (i * a.w + j) * 4
              const rgb = Array.from(bg.data.slice(id, id + 3))
              if (rgb.some((c, k) => Math.abs(c - a.data[id + k]) > 30)) {
                const v = lum(rgb)
                results.push(Math.max(v, fg) / Math.min(v, fg))
              }
            }
          results.sort((a, b) => a - b)
          return [s, Number(results[0]?.toFixed(2))]
        }),
      )
    },
    { info, actual: actual.toString('base64'), back: back.toString('base64') },
  )
}
