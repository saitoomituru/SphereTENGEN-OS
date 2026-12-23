// 合成の定周期入力。待機・投影・完了を同じ単調時計で計測する。実機の制御周期を指定しない。
import { arch, platform, release } from 'node:os';
import { setTimeout as wait } from 'node:timers/promises';
import { adaptVrem } from '../src/contract.js';
import { Edge } from '../src/edge.js';

const count = 500;
const periodMs = 10;
const edge = new Edge();
edge.control('equip');
edge.control('grant-manual');
const wake = [];
const service = [];
const endToEnd = [];
const jitter = [];
const decisions = {};
const start = performance.now();
let previous;
for (let i = 0; i < count; i++) {
  const due = start + i * periodMs;
  for (let delay = due - performance.now(); delay > 0; delay = due - performance.now()) {
    await wait(delay);
  }
  const begin = performance.now();
  const now = Math.floor(begin - start);
  const tick = edge.advance(now);
  let result = tick;
  if (tick.status === 'ok') {
    const { fact } = adaptVrem({
      adapter: 'vrem-lx/mock-imu@1', seq: i, at: i * periodMs,
      deadline: (i + 1) * periodMs, xyz: [0, 0, 9.8],
    });
    result = await edge.observe(fact);
  }
  const end = performance.now();
  const key = result.reason ?? result.status;
  decisions[key] = (decisions[key] ?? 0) + 1;
  wake.push(begin - due);
  service.push(end - begin);
  endToEnd.push(end - due);
  if (previous !== undefined) jitter.push(Math.abs(begin - previous - periodMs));
  previous = begin;
}

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const quantile = p => +sorted[Math.ceil(p * sorted.length) - 1].toFixed(3);
  return { p50: quantile(0.5), p99: quantile(0.99), maxObserved: quantile(1) };
}

console.log(JSON.stringify({
  scope: 'synthetic-host-only', os: [platform(), release(), arch()], node: process.version,
  count, periodMs, decisions, wakeDelayMs: stats(wake), serviceMs: stats(service),
  absolutePeriodJitterMs: stats(jitter), completionMs: stats(endToEnd),
  deadlineMisses: endToEnd.filter(ms => ms >= periodMs).length,
}, null, 2));
