import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CartRequest } from '../src/cart.js';

const tap = {
  action: 'add-to-cart', separate: true, closeWidth: 48, closeHeight: 48,
  summaryShown: true, confirmed: true,
};

test('閉じる、領域重複、押しにくい表示、条件不明ではカゴ投入の合意を出さない', () => {
  const request = new CartRequest({ minClosePx: 44 });
  for (const [change, reason] of [
    [{ action: 'close' }, 'not-cart-action'],
    [{ separate: false }, 'overlap-or-unknown'],
    [{ closeWidth: 12 }, 'close-target'],
    [{ closeHeight: undefined }, 'close-target'],
    [{ summaryShown: false }, 'summary'],
    [{ confirmed: false }, 'confirmation'],
  ]) {
    assert.equal(request.attempt(10, { ...tap, ...change }), reason);
    assert.equal(request.notice(), null);
    assert.equal(request.localOAE.at(-1).reason, reason);
  }
  assert.equal(request.attempt(20, tap), 'agreed');
});

test('本人の条件を適用し、直後の取消を記録して古い要求を再利用させない', () => {
  const request = new CartRequest({ minClosePx: 48, requireSummary: false });
  assert.equal(request.attempt(50, { ...tap, summaryShown: false }), 'agreed');
  assert.deepEqual(request.notice(), { agreed: true });
  request.revoke(180);
  request.revoke(190);
  assert.equal(request.attempt(200, tap), 'closed');
  assert.deepEqual(request.notice(), { agreed: false });
  const [grant, correction] = request.localOAE;
  assert.equal(correction.corrects, grant.grantId);
  assert.equal(correction.elapsedMs, 130);
  assert.equal(request.localOAE.length, 2);
});

test('時計が戻っても取消を妨げず経過時間は不明とする', () => {
  const request = new CartRequest({ minClosePx: 44 });
  request.attempt(100, tap);
  request.revoke(99);
  assert.deepEqual(request.notice(), { agreed: false });
  assert.equal(request.localOAE.at(-1).elapsedMs, null);
});
