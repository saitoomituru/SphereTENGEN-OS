// 任意のUI検査。配信サーバーの代わりに.demo内の静的ファイルを返す。
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function verify(browser) {
  const page = await browser.newPage({ viewport: { width: 375, height: 760 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  const origin = 'http://127.0.0.1:3030';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      errors.push('unexpected origin');
      return route.abort();
    }
    return route.fulfill({ path: '.demo' + (url.pathname === '/' ? '/index.html' : url.pathname) });
  });
  page.setDefaultTimeout(3000);
  await page.goto(origin);
  const text = id => page.locator('#' + id).innerText();
  const click = id => page.locator('#' + id).click();
  assert.equal(await text('mode'), '未装備');
  assert(await page.evaluate(() => document.body.scrollWidth <= window.innerWidth));
  const undo = page.locator('#revoke');
  assert(await undo.isHidden());
  await click('equip');
  await click('mount');
  await click('assist');
  assert(await undo.isVisible() && await undo.isEnabled());
  assert.match(await text('remaining'), /自動失効まで [1-5] 秒/);
  await click('revoke');
  assert(await undo.isHidden());
  assert.equal(await text('caption'), '許可を取り消しました。');
  assert(await page.locator('#read').isDisabled());
  await click('assist');
  await page.waitForFunction(() => document.querySelector('#reading').textContent !== '—');
  console.log(await text('voice'));
  await click('read');
  assert.match(await text('caption'), /^手動/);
  await click('on');
  assert.equal(await text('mode'), '支援 ON');
  await page.waitForFunction(() => document.querySelector('#caption').textContent.startsWith('支援。'));
  await click('off');
  assert(await undo.isEnabled());
  assert.equal(await text('mode'), '手動');
  await click('read');
  assert.match(await text('caption'), /^手動/);
  await click('link');
  assert.equal(await text('reading'), '—');
  await click('link');
  assert.equal(await text('consent'), '許可なし');
  await click('manual');
  assert(await page.locator('#on').isDisabled());
  await page.waitForFunction(() => document.querySelector('#consent').textContent === '許可なし',
    null, { timeout: 7000 });
  assert.equal(await text('reading'), '—');
  assert(await undo.isHidden());
  assert.equal(await text('remaining'), '');
  assert.deepEqual(errors, []);
  console.log('PASS', browser.version());
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await verify(browser);
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
