import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { adaptVrem, exact } from './contract.js';
import { Edge } from './edge.js';

// ファイル全体は信頼済みの合成テスト台本。端子の選択をpayloadに委ねない。
export async function replay(events, onLocal = () => {}, onLocalOAE) {
  const edge = new Edge({ detector: 'app:tengen-replay@1' });
  const receipts = [];
  for (const event of events) {
    if (!exact(event, ['now', 'port', 'payload'])) throw new Error('不正な台本');
    const { now, port, payload } = event;
    let result = edge.advance(now);
    // 失効・時計異常と同時でも解除操作は落とさない。
    if (result.status !== 'ok' && port === 'local'
        && ['off', 'unmount', 'unequip', 'disconnect', 'revoke'].includes(payload)) {
      edge.control(payload);
    }
    if (result.status === 'ok') {
      switch (port) {
        case 'local': result = edge.control(payload); break;
        case 'manual': result = edge.manual(payload); break;
        case 'driver': {
          const { fact, error } = adaptVrem(payload);
          result = error ? { status: 'LAST_ORDER', reason: error } : await edge.observe(fact);
          break;
        }
        case 'external': result = edge.external(payload); break;
        case 'tick': break;
        default: throw new Error('未定義の端子');
      }
    }
    const { text, ...decision } = result;
    if (text) onLocal(text);
    receipts.push({ ...edge.state, ...decision });
  }
  onLocalOAE?.(edge.localOAE);
  return receipts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = process.argv.slice(2).find(arg => arg !== '--present') ?? new URL('../fixtures/watch.json', import.meta.url);
  const events = JSON.parse(readFileSync(source, 'utf8'));
  const present = process.argv.includes('--present') ? text => console.error(text) : undefined;
  for (const receipt of await replay(events, present)) console.log(JSON.stringify(receipt));
}
