// 合成のカゴ投入1件を対象とする。入力は信頼済みホスト側の観測で、サイトの自己申告は使わない。
export class CartRequest {
  #rule;
  #events = [];
  #state = 'pending';

  constructor({ minClosePx, requireSummary = true }) {
    if (!Number.isFinite(minClosePx) || minClosePx <= 0 || typeof requireSummary !== 'boolean') {
      throw new TypeError('本人の設定を確認してください');
    }
    this.#rule = Object.freeze({ minClosePx, requireSummary });
  }

  get localOAE() { return this.#events.slice(); }

  notice() {
    if (this.#state === 'pending') return null;
    return { agreed: this.#state === 'agreed' };
  }

  #record(at, outcome, detail) {
    this.#events.push(Object.freeze({
      at, outcome, detector: 'os:mock-cart@1', rule: this.#rule, ...detail,
    }));
    if (this.#events.length > 64) this.#events.shift();
  }

  // 条件が整っても、過去のタップを再利用しない。
  attempt(at, observation) {
    if (this.#state !== 'pending') return 'closed';
    if (!Number.isSafeInteger(at) || at < (this.#events.at(-1)?.at ?? 0)) return 'clock';
    const { action, separate, closeWidth, closeHeight, summaryShown, confirmed } = observation ?? {};
    const { minClosePx, requireSummary } = this.#rule;
    let reason;
    if (action !== 'add-to-cart') reason = 'not-cart-action';
    else if (separate !== true) reason = 'overlap-or-unknown';
    else if (![closeWidth, closeHeight].every(n => Number.isFinite(n) && n >= minClosePx)) {
      reason = 'close-target';
    } else if (requireSummary && summaryShown !== true) reason = 'summary';
    else if (confirmed !== true) reason = 'confirmation';
    if (reason) {
      this.#record(at, 'held', { reason });
      return reason;
    }
    this.#state = 'agreed';
    this.#record(at, 'agreed', { grantId: 1 });
    return this.#state;
  }

  revoke(at) {
    if (this.#state !== 'agreed') return;
    const start = this.#events.at(-1).at;
    const valid = Number.isSafeInteger(at) && at >= start;
    this.#state = 'revoked';
    this.#record(valid ? at : null, 'revoked', { corrects: 1, elapsedMs: valid ? at - start : null });
  }
}
