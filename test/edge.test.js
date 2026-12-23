import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { adaptVrem, checkFact, project, policy } from '../src/contract.js';
import { Edge } from '../src/edge.js';
import { replay } from '../src/replay.js';

const sample = (seq = 1, at = 0, deadline = at + 200) => ({
  adapter: 'vrem-lx/mock-imu@1', seq, at, deadline, xyz: [0, 1, 9.8],
});
const frame = (...args) => adaptVrem(sample(...args)).fact;
const voice = { capability: 'voice.readout' };

function equipped(grant = 'grant-assist') {
  const edge = new Edge();
  for (const action of ['equip', 'mount', grant]) assert.equal(edge.control(action).status, 'ok');
  return edge;
}

async function assisting() {
  const edge = equipped();
  assert.equal((await edge.observe(frame())).status, 'ok');
  assert.equal(edge.control('on').status, 'ok');
  return edge;
}

test('FQueryで観測を射影し、未知のFAM拡張を保持して実行権限から分離', async () => {
  const fact = { ...frame(), vendor: { action: 'on', ad: 'private-marker' } };
  const before = structuredClone(fact);
  const q = await project(fact);
  assert.equal(q.lambdaStatus, 'satisfied');
  assert.equal(q.pluginStatus, 'not-requested');
  assert.equal(q.transportStatus, 'not-started');
  assert.equal(q.value, 9.8);
  const edge = equipped();
  assert.equal((await edge.observe(fact)).status, 'ok');
  assert.equal(edge.state.mode, 'manual');
  assert.equal(edge.manual(voice).text, '手動。合成加速度 Z は 9.8 メートル毎秒毎秒。');
  assert.deepEqual(fact, before);
});

for (const [reason, change] of [
  ['fam-base', f => delete f.Q],
  ['profile', f => f['∇φ'].fam_ref += '-vendor'],
  ['scope', f => f.ψ.normativeState.scope = 'public'],
  ['scope', f => f.ψ.normativeState.capability = 'actuate'],
  ['provenance', f => f.ψ.selfState.subject = 'other'],
  ['provenance', f => f.ψ.causalTrace.source = 'cloud'],
  ['provenance', f => f.ψ.causalTrace.quality = 'unknown'],
  ['measurement', f => f.ψ.selfState.frame = 'world'],
  ['measurement', f => f.ψ.selfState.unit = 'g'],
  ['measurement', f => f.ψ.selfState.acceleration.x = Infinity],
  ['measurement', f => f.ψ.selfState.acceleration.z = 'ad'],
  ['timestamp', f => f.ψ.causalTrace.at = 1],
  ['timestamp', f => f.ψ.causalTrace.seq = 0.5],
  ['deadline', f => f.ψ.normativeState.deadline = 0],
]) {
  test('入力保留 ' + reason + ' ' + change, async () => {
    const edge = equipped();
    const fact = frame();
    change(fact);
    assert.deepEqual(await edge.observe(fact), { status: 'LAST_ORDER', reason });
    assert.equal(edge.manual(voice).reason, 'no-fresh-sample');
    assert.equal((await edge.observe(frame())).status, 'ok');
  });
}

test('旧規格を推定せず、ドライバーからの権限追加を拒否', () => {
  for (const adapter of ['VREML1', 'VREM L2', 'QCP-7G.v1.0']) {
    assert.equal(adaptVrem({ ...sample(), adapter }).error, 'unknown-adapter');
  }
  assert.equal(adaptVrem({ ...sample(), action: 'on' }).error, 'bad-sample');
  assert.equal(adaptVrem({ ...sample(), xyz: [0] }).error, 'bad-sample');
});

test('装備・Spirits装着・許諾・支援ONは独立', async () => {
  const edge = new Edge();
  edge.control('mount');
  assert.equal(edge.state.mode, 'unarmed');
  assert.equal(edge.control('grant-assist').reason, 'unavailable');
  edge.control('equip');
  assert.equal((await edge.observe(frame())).reason, 'unavailable');
  edge.control('grant-manual');
  await edge.observe(frame());
  assert.equal(edge.control('on').reason, 'assist-denied');
  assert.equal(edge.manual(voice).status, 'local');
  edge.control('grant-assist');
  assert.equal(edge.control('on').reason, 'no-fresh-sample');
  await edge.observe(frame(2));
  edge.control('on');
  edge.control('unmount');
  assert.equal(edge.state.mode, 'manual');
  assert.equal(edge.control('on').reason, 'assist-denied');
  assert.equal(edge.manual(voice).status, 'local');
  edge.control('mount');
  assert.equal(edge.state.mode, 'manual');
});

test('外部提案と不許可の介入は入力やモードを変更できない', async () => {
  const edge = await assisting();
  const before = edge.state;
  for (const capability of ['vision', 'paywall', 'ad', 'actuator', 'biometric', 'export']) {
    assert.equal(edge.manual({ capability }).reason, 'capability-denied');
  }
  assert.equal(edge.manual({ ...voice, text: 'vendor' }).reason, 'capability-denied');
  for (const payload of ['off', 'revoke', voice, frame(), { port: 'local', payload: 'on' }]) {
    assert.deepEqual(edge.external(payload), { status: 'LAST_ORDER', reason: 'external-denied' });
  }
  assert.deepEqual(edge.state, before);
});

test('支援割込の間隔はOFF/ONでリセットせず、本人の手動要求は独立', async () => {
  const edge = await assisting();
  assert.match((await edge.observe(frame(2))).text, /^支援/);
  edge.control('off');
  assert.equal(edge.manual(voice).status, 'local');
  edge.control('on');
  for (let t = 100; t < policy.interruptGapMs; t += 100) {
    edge.advance(t);
    assert.equal((await edge.observe(frame(t, t))).reason, 'budget');
  }
  edge.advance(policy.interruptGapMs);
  assert.equal((await edge.observe(frame(1000, 1000))).status, 'local');
});

for (const action of ['disconnect', 'revoke', 'unequip', 'off', 'unmount']) {
  test('非同期投影中の解除 ' + action, async () => {
    const edge = await assisting();
    const pending = edge.observe(frame(2));
    edge.control(action);
    assert.equal((await pending).reason, 'superseded');
    assert.notEqual(edge.state.mode, 'assist');
    if (!['off', 'unmount'].includes(action)) assert.equal(edge.state.consent, false);
  });
}

test('到着順逆転、時刻巻戻しと投影中の期限切れ', async () => {
  const edge = await assisting();
  edge.advance(20);
  const old = edge.observe(frame(2, 10));
  const latest = edge.observe(frame(3, 20));
  assert.equal((await old).reason, 'superseded');
  assert.equal((await latest).status, 'local');
  assert.equal((await edge.observe(frame(4, 19))).reason, 'out-of-order');
  const late = edge.observe(frame(5, 20, 25));
  edge.advance(25);
  assert.equal((await late).reason, 'late');
  assert.equal(edge.advance(24).reason, 'clock');
  assert.equal(edge.state.consent, false);
});

test('再接続時に支援や旧許諾は復帰せず、失効以前の観測も再利用しない', async () => {
  const edge = await assisting();
  edge.control('disconnect');
  edge.control('connect');
  assert.equal(edge.control('on').reason, 'assist-denied');
  assert.equal(edge.manual(voice).reason, 'no-fresh-sample');
  edge.advance(10);
  edge.control('grant-assist');
  assert.equal((await edge.observe(frame())).reason, 'replayed');
  assert.equal((await edge.observe(frame(2))).reason, 'pre-consent');
  assert.equal((await edge.observe(frame(3, 10))).status, 'ok');
});

test('鮮度・期限・監視・許諾の境界値、Spirits OFF中も監視する', async () => {
  assert.equal(checkFact(frame(), policy.maxAgeMs, -1), null);
  assert.equal(checkFact(frame(), policy.maxAgeMs + 1, -1), 'stale');
  const edge = await assisting();
  edge.control('off');
  await edge.observe(frame(2, 0, 10));
  edge.advance(10);
  assert.equal(edge.manual(voice).reason, 'no-fresh-sample');
  assert.equal(edge.advance(policy.watchdogMs).reason, 'watchdog');
  assert.equal(edge.state.consent, false);
  const idle = equipped();
  assert.equal(idle.advance(policy.grantMs).reason, 'expired');
  assert.equal(idle.state.consent, false);
});

test('同時に失効しても切断を優先', async () => {
  const events = ['equip', 'grant-assist', 'disconnect'].map((payload, i) => ({
    now: i === 2 ? policy.grantMs : 0, port: 'local', payload,
  }));
  const last = (await replay(events)).at(-1);
  assert.equal(last.reason, 'expired');
  assert.equal(last.connected, false);
});

test('台本の再現性と最小ログ。生値・読み上げ文・入力データは記録しない', async () => {
  const events = JSON.parse(readFileSync(new URL('../fixtures/watch.json', import.meta.url)));
  const spoken = [];
  const records = await replay(events, text => spoken.push(text));
  assert.deepEqual(records, await replay(events));
  assert.deepEqual(spoken.map(s => s.split('。')[0]), ['手動', '支援', '手動']);
  assert.deepEqual(records.map(r => r.reason).filter(Boolean), [
    'budget', 'external-denied', 'assist-denied', 'replayed', 'unknown-adapter', 'stale', 'watchdog',
  ]);
  assert.doesNotMatch(JSON.stringify(records), /9\.[678]|xyz|overlay|合成|mock-imu/);
});

test('ON前に受け取った観測で支援割込を開始しない', async () => {
  const edge = equipped();
  await edge.observe(frame());
  const pending = edge.observe(frame(2));
  edge.control('on');
  assert.equal((await pending).status, 'ok');
  assert.equal((await edge.observe(frame(3))).status, 'local');
});

test('投影中の時刻より古い後続入力は先行処理を上書きしない', async () => {
  const edge = await assisting();
  edge.advance(20);
  const pending = edge.observe(frame(2, 20));
  assert.equal((await edge.observe(frame(3, 10))).reason, 'out-of-order');
  assert.equal((await pending).status, 'local');
});

test('SDK向け公開例はdriverから組み立てたTrionと一致する', () => {
  const events = JSON.parse(readFileSync(new URL('../fixtures/watch.json', import.meta.url)));
  const example = JSON.parse(readFileSync(new URL('../fixtures/trion.json', import.meta.url)));
  const first = events.find(e => e.port === 'driver');
  assert.deepEqual(adaptVrem(first.payload).fact, example);
  assert.equal(checkFact(example, first.now, -1), null);
});

test('外部の帰責判定が保留中でもローカルの支援・解除を妨げない', async () => {
  const edge = equipped();
  await edge.observe(frame());
  const pending = { liability: 'pending', action: 'suspend' };
  assert.equal(edge.external(pending).reason, 'external-denied');
  assert.equal(edge.control('on').status, 'ok');
  const observation = edge.observe(frame(2));
  edge.external(pending);
  assert.equal((await observation).status, 'local');
  assert.equal(edge.control('off').status, 'ok');
  assert.equal(edge.state.mode, 'manual');
});

test('合意サインと検出器を機器別に固定し、通知にローカルOAEを含めない', () => {
  const config = { protocol: 'switch@2', config: 'pair-A@3', detector: 'model:mock@4', assist: 'tap' };
  const edge = new Edge(config);
  config.detector = 'changed';
  edge.control('equip');
  edge.advance(10);
  assert.equal(edge.control('grant-assist').status, 'LAST_ORDER');
  edge.external({ sign: 'tap', detector: 'cloud' });
  assert.deepEqual(edge.localOAE, []);
  assert.equal(edge.agreementNotice('assist'), null);
  assert.equal(edge.control('tap').status, 'ok');
  assert.deepEqual(edge.localOAE, [{
    grantId: 1, at: 10, protocol: 'switch@2', config: 'pair-A@3', detector: 'model:mock@4',
    sign: 'tap', scope: 'assist', outcome: 'agreed',
  }]);
  assert.deepEqual(edge.agreementNotice('assist'), { agreed: true });
  assert.equal(edge.agreementNotice('manual'), null);
  edge.control('revoke');
  assert.equal(edge.agreementNotice('assist'), null);
  assert.equal(edge.localOAE[1].corrects, 1);
  assert.throws(() => new Edge({ assist: 'off' }), TypeError);
});

test('合意の記録はローカルに限定し、失効後は通知を生成しない', async () => {
  const edge = equipped('grant-manual');
  assert.deepEqual(edge.agreementNotice('manual'), { agreed: true });
  edge.advance(policy.grantMs);
  assert.equal(edge.agreementNotice('manual'), null);
  let history;
  const events = JSON.parse(readFileSync(new URL('../fixtures/watch.json', import.meta.url)));
  const receipts = await replay(events, undefined, records => { history = records; });
  assert.deepEqual(history.map(r => r.scope), ['assist', 'manual']);
  assert.equal(history[0].detector, 'app:tengen-replay@1');
  assert.doesNotMatch(JSON.stringify(receipts), /detector|protocol|pair@/);
});

test('誘導による誤承認をOS側で訂正し、外部からの再提示や遅着で復活させない', async () => {
  const edge = await assisting();
  const prior = edge.agreementNotice('assist');
  const pending = edge.observe(frame(2));
  edge.control('revoke');
  assert.equal((await pending).reason, 'superseded');
  assert.equal(edge.external(prior).reason, 'external-denied');
  assert.equal(edge.control('on').reason, 'assist-denied');
  assert.equal(edge.agreementNotice('assist'), null);
  assert.deepEqual(edge.correctionNotice(1), { agreed: false });
  assert.equal(edge.correctAgreement(1).status, 'ok');
  assert.deepEqual(edge.localOAE.map(e => e.outcome), ['agreed', 'revoked']);
});

test('失効後の訂正は該当する合意だけに適用し新しい許可を守る', () => {
  const edge = equipped();
  edge.advance(policy.grantMs);
  edge.control('grant-manual');
  assert.equal(edge.correctAgreement(999).reason, 'unknown-grant');
  assert.equal(edge.correctAgreement(1).status, 'ok');
  assert.deepEqual(edge.agreementNotice('manual'), { agreed: true });
  assert.equal(edge.correctionNotice(2), null);
  assert.equal(edge.localOAE.at(-1).corrects, 1);
});

test('取消表示用の残り時間は期限直前まで正で、失効・撤回時はゼロ', () => {
  const edge = equipped();
  assert.equal(edge.remainingGrantMs, policy.grantMs);
  edge.advance(policy.grantMs - 1);
  assert.equal(edge.remainingGrantMs, 1);
  edge.advance(policy.grantMs);
  assert.equal(edge.remainingGrantMs, 0);
  edge.control('grant-manual');
  edge.control('revoke');
  assert.equal(edge.remainingGrantMs, 0);
});
