/**
 * Sound comes on by itself with the first press on the TV (22 December 2026), so a check that needs it makes sure it is
 * on rather than flipping it: pressing the button of a TV that is already playing would turn it off.
 */
export async function soundOn(page) {
  const button = page.locator('[data-action="sound"]').first();
  await button.waitFor({ state: 'attached', timeout: 15000 });
  if (await button.getAttribute('aria-pressed') !== 'true') await button.evaluate(element => element.click());
  await page.waitForFunction(() => document.querySelector('[data-action="sound"]')?.getAttribute('aria-pressed') === 'true', null, { timeout: 15000 });
}
