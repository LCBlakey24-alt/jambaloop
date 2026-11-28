// Exercise native touchscreen coordinates. A live server can replace a timed
// question between reading its options and tapping; never count an expired one.
import assert from 'node:assert/strict';

export async function touchRaceAnswer(page, choose, lastId) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const current = await page.waitForFunction(previous => {
      const question = document.querySelector('.race-question[data-question-id]');
      const id = Number(question?.dataset.questionId);
      return id && id !== previous && question.querySelector('[data-race-option]:enabled') ? id : false;
    }, lastId ?? 0, {timeout:15000});
    const id = await current.jsonValue();
    await current.dispose();
    const choice = await choose(id);
    if (!choice) continue;
    const point = await page.evaluate(({id, index}) => {
      const button = document.querySelector('.race-question[data-question-id="'+id+'"] [data-race-option="'+index+'"]:enabled');
      if (!button) return null;
      const box = button.getBoundingClientRect();
      const x = box.left + box.width / 2, y = box.top + box.height / 2;
      return button.contains(document.elementFromPoint(x,y)) ? {x,y} : null;
    }, {id, index:choice.index});
    if (!point) continue;
    // Subscribe before sending the touch, and verify the submitted id and option.
    const [response] = await Promise.all([
      page.waitForResponse(r => r.request().method()==='POST' && r.url().endsWith('/race-answer'), {timeout:6000}),
      page.touchscreen.tap(point.x, point.y),
    ]);
    const sent = response.request().postDataJSON();
    if (response.status()===409 && sent.questionId===id) continue;
    if (response.status() !== 204) assert.fail('Race answer HTTP '+response.status()+': '+await response.text());
    assert.equal(Number(sent.questionId),id,'The contacted tile belonged to the visible question');
    assert.equal(sent.option,choice.index,'The touched tile reached the server');
    return {id, ...choice};
  }
  assert.fail('No playable race question accepted a touch in 30 seconds');
}
