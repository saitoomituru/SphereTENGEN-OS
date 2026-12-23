import { checkFact, exact, policy, project, time } from './contract.js';

const hold = reason => ({ status: 'LAST_ORDER', reason });
const ok = Object.freeze({ status: 'ok' });

// 信頼境界はreplayホスト。時刻・操作はローカル専用で、外部端子は能力を持たない。
export class Edge {
  #now = 0;
  #equipped = false;
  #mounted = false;
  #assist = false;
  #connected = true;
  #grantStart = 0;
  #expires = 0;
  #autoAllowed = false;
  #frame;
  #lastSeq = -1;
  #lastAt = -1;
  #nextInterrupt = 0;
  #generation = 0;

  #agreement;
  #history = [];
  #grantId = 0;

  // ホストが本人・機器の組ごとに固定する。外部入力から検出器名を受け取らない。
  constructor({
    protocol = 'local-control@1', config = 'synthetic-pair@1',
    detector = 'app:tengen-control@1', manual = 'grant-manual', assist = 'grant-assist',
  } = {}) {
    if (![protocol, config, detector, manual, assist].every(v => typeof v === 'string' && v.trim())
        || manual === assist || [manual, assist].some(v =>
          ['equip', 'unequip', 'mount', 'unmount', 'on', 'off', 'connect', 'disconnect', 'revoke'].includes(v))) {
      throw new TypeError('合意サインの設定が不正です');
    }
    this.#agreement = Object.freeze({ protocol, config, detector, manual, assist });
  }

  get localOAE() {
    return this.#history.slice();
  }

  // 要求の対象は呼出側で固定。通知は観測済みの事実だけで、実行権限を持たない。
  agreementNotice(scope) {
    if (!this.state.consent || scope !== (this.#autoAllowed ? 'assist' : 'manual')) return null;
    return { agreed: true };
  }

  get remainingGrantMs() {
    return Math.max(0, this.#expires - this.#now);
  }

  get state() {
    return {
      skill: this.#equipped, spirits: this.#mounted,
      mode: this.#assist ? 'assist' : this.#equipped ? 'manual' : 'unarmed',
      connected: this.#connected, consent: this.#expires > this.#now,
    };
  }

  #record(sign, scope) {
    const { protocol, config, detector } = this.#agreement;
    this.#history.push(Object.freeze({
      grantId: ++this.#grantId, at: this.#now, protocol, config, detector, sign, scope, outcome: 'agreed',
    }));
    if (this.#history.length > 64) this.#history.shift();
  }

  // このEdge内で対象を指定。期限切れ後も訂正でき、後続の合意には波及しない。
  correctAgreement(grantId) {
    const grant = this.#history.find(e => e.grantId === grantId && e.outcome === 'agreed');
    if (!grant) return hold('unknown-grant');
    if (this.#history.some(e => e.corrects === grantId)) return ok;
    if (grantId === this.#grantId) this.#clear();
    this.#history.push(Object.freeze({
      at: this.#now, elapsedMs: this.#now - grant.at, corrects: grantId, outcome: 'revoked', detector: 'os:local-control@1',
    }));
    if (this.#history.length > 64) this.#history.shift();
    return ok;
  }

  correctionNotice(grantId) {
    return this.#history.some(e => e.corrects === grantId && e.outcome === 'revoked')
      ? { agreed: false } : null;
  }

  #clear() {
    this.#generation++;
    this.#assist = false;
    this.#expires = 0;
    this.#autoAllowed = false;
    this.#frame = undefined;
  }

  // 模擬時計。Spirits OFFでも失効・無通信の監視を続ける。
  advance(now) {
    if (!time(now) || now < this.#now) {
      this.#clear();
      return hold('clock');
    }
    this.#now = now;
    if (this.#expires && now >= this.#expires) {
      this.#clear();
      return hold('expired');
    }
    if (this.#frame && now - this.#frame.at >= policy.watchdogMs) {
      this.#clear();
      return hold('watchdog');
    }
    return ok;
  }

  control(action) {
    switch (action) {
      case 'equip': this.#equipped = true; break;
      case 'unequip': this.#equipped = false; this.#clear(); break;
      case 'mount': this.#mounted = true; break;
      case 'unmount': this.#mounted = false; this.control('off'); break;
      case 'off': this.#assist = false; this.#generation++; break;
      case 'disconnect': this.#connected = false; this.#clear(); break;
      case 'connect': this.#connected = true; break;
      case 'revoke':
        if (this.state.consent) return this.correctAgreement(this.#grantId);
        this.#clear();
        break;
      case this.#agreement.manual:
      case this.#agreement.assist:
        if (!this.#equipped || !this.#connected) return hold('unavailable');
        this.#clear();
        this.#grantStart = this.#now;
        this.#expires = this.#now + policy.grantMs;
        this.#autoAllowed = action === this.#agreement.assist;
        this.#record(action, this.#autoAllowed ? 'assist' : 'manual');

        break;
      case 'on':
        if (!this.#mounted || !this.#autoAllowed) return hold('assist-denied');
        if (!this.#frame || this.#expiredFrame()) return hold('no-fresh-sample');
        this.#assist = true;
        break;
      default: return hold('unknown-control');
    }
    return ok;
  }

  external() {
    return hold('external-denied');
  }

  #expiredFrame() {
    return this.#now >= this.#frame.deadline || this.#now - this.#frame.at > policy.maxAgeMs;
  }

  async observe(input) {
    if (!this.#connected || !this.#equipped || !this.#expires) return hold('unavailable');
    const fact = structuredClone(input);
    const error = checkFact(fact, this.#now, this.#lastSeq);
    if (error) return hold(error);
    const { seq, at } = fact.ψ.causalTrace;
    const { deadline } = fact.ψ.normativeState;
    if (at < this.#grantStart) return hold('pre-consent');
    if (at < this.#lastAt) return hold('out-of-order');
    this.#lastSeq = seq;
    this.#lastAt = at;
    const automatic = this.#assist;
    const generation = ++this.#generation;
    const result = await project(fact);
    // Qの完了前にOFF、切断、後続観測などがあれば古い提案を破棄する。
    if (generation !== this.#generation) return hold('superseded');
    if (result.controlStatus !== 'result' || result.semanticStatus !== 'satisfied'
        || result.lambdaStatus !== 'satisfied') return hold('unresolved');
    if (this.#now >= deadline || this.#now - at > policy.maxAgeMs) return hold('late');
    this.#frame = { at, deadline, z: result.value };
    if (!automatic || !this.#assist) return ok;
    return this.#present(true);
  }

  // 手動要求と自動割込を分離。自由文・視界表示・生体・駆動・転送の経路は作らない。
  manual(request) {
    if (!exact(request, ['capability']) || request.capability !== 'voice.readout') {
      return hold('capability-denied');
    }
    return this.#present(false);
  }

  #present(automatic) {
    if (!this.#frame || this.#expiredFrame()) return hold('no-fresh-sample');
    if (automatic && this.#now < this.#nextInterrupt) return hold('budget');
    if (automatic) this.#nextInterrupt = this.#now + policy.interruptGapMs;
    const mode = automatic ? '支援' : '手動';
    return { status: 'local', text: `${mode}。合成加速度 Z は ${this.#frame.z} メートル毎秒毎秒。` };
  }
}
