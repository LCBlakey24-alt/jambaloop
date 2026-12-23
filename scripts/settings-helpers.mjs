// Choosing a game opens its settings page first (22 December 2026). Every browser check that chooses a game goes
// through that page with these helpers, the way a captain does: the page, then its big button.

/** The settings page is open on this screen: returns its form. */
export async function settingsPage(page, timeout = 15000) {
  const form = page.locator('#dialog.settings-page[open] .settings-form');
  await form.waitFor({ timeout });
  return form;
}

/** Press "Play with these settings" and wait for the page to close. `change` can alter the form first. */
export async function playWithSettings(page, change) {
  const form = await settingsPage(page);
  await change?.(form);
  await form.locator('.settings-foot [type="submit"]').click();
  await page.locator('#dialog.settings-page[open]').waitFor({ state: 'detached', timeout: 15000 });
}

/** Choose the game in the middle of this screen's carousel. */
export async function chooseGame(page, change) {
  await page.locator('[data-action="picker-play"]').click();
  await playWithSettings(page, change);
}

/** Open More options, if it is closed. */
export async function showMoreOptions(page) {
  const more = page.locator('.settings-page [data-more-settings]');
  if (await more.getAttribute('aria-expanded') !== 'true') await more.click();
}

/** The TV opens on its own front page: a logo and one button. "See the games" there shows the full shelf. A laptop
 * that is not a TV opens on the shelf itself. */
export async function showShelf(tv) {
  await tv.locator('.brand-intro').waitFor({ state: 'detached', timeout: 20000 }).catch(() => {});
  const browse = tv.locator('.tv-home [data-action="tv-browse"]'), card = tv.locator('.carousel-card[aria-current="true"]');
  await browse.or(card).first().waitFor({ timeout: 20000 });
  if (await browse.isVisible()) await browse.click();
  await card.waitFor({ timeout: 15000 });
}

/** "Host game night" opens a waiting room. The party can start once somebody is in it: "Start the party" on the TV. */
export async function startParty(tv) {
  await tv.locator('[data-gather-tv]').waitFor({ timeout: 15000 });
  await tv.locator('[data-gather-tv] [data-action="party-start"]:not([disabled])').click({ timeout: 15000 });
  await tv.locator('[data-gather-tv]').waitFor({ state: 'detached', timeout: 15000 });
}

// The TV's ready screen has two pages: the game itself, and More (practice, captain, computer players, the join link
// and Game Night). "Back" on More returns to the ready screen.
export async function openMore(tv) {
  await tv.locator('.ready-tv [data-action="lobby-page"][data-page="more"]').click();
  await tv.locator('.more-tv').waitFor({ timeout: 5000 });
}
export async function closeMore(tv) {
  await tv.locator('.more-tv > header [data-action="lobby-page"]').click();
  await tv.locator('.ready-tv').waitFor({ timeout: 5000 });
}

/** The TV's last page: past the podium countdown to the full results. Returns the rows of the standings. */
export async function fullResults(tv) {
  await tv.locator('.host-screen[data-phase="finished"]').waitFor({ timeout: 20_000 });
  const skip = tv.locator('[data-action="ceremony-skip"]');
  if (await skip.isVisible()) await skip.click({ timeout: 5000 }).catch(() => {});
  await tv.locator('#post-ceremony .results').waitFor({ timeout: 10_000 });
  return tv.locator('.results > .ranking > li');
}

/** Wait for the fonts and every entrance animation, so that a page is measured where it comes to rest. */
export async function settled(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const ending = animation => { const end = animation.effect?.getComputedTiming().endTime; return Number.isFinite(end) && end <= 3000; };
    await Promise.race([Promise.all(document.getAnimations().filter(ending).map(animation => animation.finished.catch(() => {}))),
      new Promise(done => setTimeout(done, 3500))]);
  });
}

/** Put away this player's own awards, which open over their results one at a time. */
export async function putAwayAwards(phone, wait = 2500) {
  const award = phone.locator('#award-moment[open] [data-award-close]');
  await award.waitFor({ timeout: wait }).catch(() => {});
  for (let left = 8; left && await award.isVisible(); left--) {
    await award.click({ timeout: 5000 }).catch(() => {});
    await phone.waitForTimeout(150);
  }
}

/** A phone's results are one screen; every score, the answers and the Game Night are in the "All results" box. */
export async function openAllResults(phone) {
  await phone.locator('[data-action="phone-results"]').first().waitFor({ timeout: 15_000 });
  await putAwayAwards(phone);
  await phone.locator('[data-action="phone-results"]').first().click();
  const box = phone.locator('#dialog[open] #dialog-content');
  await box.waitFor({ timeout: 5000 });
  return box;
}
