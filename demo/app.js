import { Edge } from './src/edge.js';
import { adaptVrem } from './src/contract.js';
import { localVoice } from './src/voice.js';

const edge = new Edge({ detector: 'app:tengen-meter@1' });
const voice = localVoice(window.speechSynthesis, window.SpeechSynthesisUtterance);
const el = id => document.getElementById(id);
const now = () => Math.floor(performance.now());
let seq = 0;
let assistAllowed = false;

function draw() {
  const s = edge.state;
  el('mode').textContent = { unarmed: '未装備', manual: '手動', assist: '支援 ON' }[s.mode];
  el('mode').dataset.assist = s.mode === 'assist';
  el('equip').textContent = s.skill ? 'Skill を外す' : 'Skill 装備';
  el('mount').textContent = s.spirits ? 'Spirits を外す' : 'Spirits 装着';
  el('link').textContent = s.connected ? '模擬切断' : '再接続';
  el('manual').disabled = el('assist').disabled = !s.connected || !s.skill;
  el('read').disabled = !s.consent;
  el('on').disabled = !s.consent || !s.spirits || !assistAllowed || s.mode === 'assist';
  el('consent').textContent = !s.connected ? '切断中' : !s.consent ? '許可なし'
    : assistAllowed ? '手動・支援を許可中' : '手動のみ許可中';
  el('revoke').disabled = !s.consent;
  const remaining = s.consent ? '自動失効まで ' + Math.ceil(edge.remainingGrantMs / 1000) + ' 秒' : '';
  if (el('remaining').textContent !== remaining) el('remaining').textContent = remaining;
  if (!s.consent) el('reading').textContent = '—';
}

function stop(label) {
  voice.cancel();
  el('caption').textContent = label;
}

function present(result) {
  if (result.status === 'local') {
    el('caption').textContent = result.text;
    if (el('audio').checked) voice.speak(result.text);
  } else if (result.reason === 'no-fresh-sample') {
    el('caption').textContent = '新しい観測を待っています。';
  }
}

function advance() {
  const t = now();
  if (edge.advance(t).status !== 'ok') stop('許可が失効しました。');
  return t;
}

async function update() {
  const t = advance();
  if (edge.state.consent) {
    const z = Math.round((9.8 + Math.sin(t / 700)) * 10) / 10;
    const { fact } = adaptVrem({
      adapter: 'vrem-lx/mock-imu@1', seq: ++seq, at: t, deadline: t + 100, xyz: [0, 0, z],
    });
    const result = await edge.observe(fact);
    if (result.status === 'ok' || result.status === 'local' || result.reason === 'budget') {
      el('reading').textContent = z.toFixed(1);
      present(result);
    }
  }
  draw();
}

const actions = {
  equip: s => s.skill ? 'unequip' : 'equip',
  mount: s => s.spirits ? 'unmount' : 'mount',
  link: s => s.connected ? 'disconnect' : 'connect',
  manual: () => 'grant-manual', assist: () => 'grant-assist',
  on: () => 'on', off: () => 'off', revoke: () => 'revoke',
};
for (const [id, action] of Object.entries(actions)) {
  el(id).onclick = () => {
    advance();
    const op = action(edge.state);
    const hadConsent = edge.state.consent;
    const decision = edge.control(op);
    if (op.startsWith('grant-')) assistAllowed = op === 'grant-assist';
    if (op === 'revoke') stop(hadConsent
      ? '許可を取り消しました。' : '許可は失効しました。');
    else stop(op === 'off' ? '支援を解除しました。' : '—');
    present(decision);
    draw();
  };
}
el('read').onclick = () => {
  advance();
  present(edge.manual({ capability: 'voice.readout' }));
  draw();
};
function checkVoice() {
  const ready = voice.available();
  el('audio').disabled = !ready;
  el('voice').textContent = ready ? '端末内の日本語音声で読む' : '端末内の日本語音声なし ・ 文字のみ';
  if (!ready) el('audio').checked = false;
}
el('audio').onchange = () => voice.cancel();
window.speechSynthesis?.addEventListener('voiceschanged', checkVoice);
function revoke() {
  edge.control('revoke');
  stop('許可を取り消しました。');
  draw();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) revoke(); });
window.addEventListener('pagehide', revoke);
checkVoice();
draw();
setInterval(update, 50);
