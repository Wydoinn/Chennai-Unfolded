import assert from 'node:assert/strict'

export const openFilters = (page) => page.click('[data-action=filters]')
export const applyFilters = (page) => page.click('.filter-actions .primary')
export async function chooseFilter(page, selector, value) {
  await openFilters(page)
  await page.selectOption(selector, value)
  await applyFilters(page)
}

// Keep the full catalogue assertions while exercising each progressive batch.
export async function loadResults(page, total) {
  const items = page.locator('#results .tile, #results .directory .listing')
  const more = page.locator('[data-action=show-more]')
  await items.first().waitFor()
  assert.equal(await items.count(), Math.min(24, total))
  for (let shown = 24; shown < total; shown += 24) {
    await more.click()
    assert.equal(await items.count(), Math.min(shown + 24, total))
  }
  assert.equal(await more.count(), 0)
  const ids = await items.evaluateAll((nodes) => nodes.map((node) => node.dataset.story))
  assert.equal(new Set(ids).size, total)
}
