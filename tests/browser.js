import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

export async function testBrowser(url) {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } })
    page.setDefaultTimeout(5000)
    const click = name => page.getByRole('button', { name, exact: true }).click()
    await page.goto(url)
    await click('New task')
    await page.getByLabel('Task title').fill('Read a chapter')
    await page.getByLabel('Notes (optional)').fill('Chapter two')
    await click('Add task')
    await click('Edit task')
    await page.getByLabel('Task title').fill('Read the book')
    await click('Save changes')
    await page.getByText('Read the book').waitFor()
    await page.getByRole('checkbox').click()
    await page.locator('[aria-checked=true]').waitFor()
    await page.reload()
    await page.locator('[aria-checked=true]').waitFor()
    assert.equal(await page.evaluate(() => document.body.scrollWidth), 375)
    const other = await browser.newPage()
    await other.goto(url)
    await other.getByText('Your list is empty').waitFor()
    await click('Open')
    await page.getByText('No open tasks').waitFor()
    await click('Done')
    await page.getByLabel('Search tasks').fill('unmatched')
    await page.getByText('No matching tasks').waitFor()
    await page.getByLabel('Search tasks').fill('chapter')
    page.on('dialog', dialog => dialog.accept())
    await click('Delete task')
    await page.getByText('No matching tasks').waitFor()
    await page.reload()
    await page.getByText('Your list is empty').waitFor()
    console.log('Chrome mobile CRUD, search, filters, persistence and isolation passed')
  } finally {
    await browser.close()
  }
}
