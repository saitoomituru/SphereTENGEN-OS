// 実装対象はローカルの合成データ。旧VREM L1/L2の対応付けは未確定。
import edgeProfile from '../profiles/edge.json' with { type: 'json' };
import readout from '../profiles/readout.ref-fam.json' with { type: 'json' };
import { isFamJsonRecord, validateFamJson }
  from '../.vendor/SphereOS-Atlantis/vendor/FQuery/packages/fam-core/dist/index.js';
import { Q, evaluateQ }
  from '../.vendor/SphereOS-Atlantis/vendor/FQuery/packages/core/dist/index.js';

export const policy = Object.freeze(edgeProfile);
for (const key of ['maxAgeMs', 'grantMs', 'watchdogMs', 'interruptGapMs']) {
  if (!Number.isSafeInteger(policy[key]) || policy[key] <= 0) throw new Error('時刻設定エラー ' + key);
}
const method = structuredClone(readout);
if (!isFamJsonRecord(method) || method.kind !== 'refFAM'
    || method.fam_id + '@' + method.revision_id !== policy.method
    || method.ψ !== policy.profile || method.λ !== 'local-voice-text'
    || method.Q.authority !== 'none' || method.Q.unknown !== 'last-order') {
  throw new Error('refFAMの版または用途が一致しません');
}

export const time = n => Number.isSafeInteger(n) && n >= 0;
export function exact(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
}

// 模擬driverの出力をTrionの三要素へ写像する。呼出元から権限を引き継がない。
export function adaptVrem(event) {
  if (event?.adapter !== 'vrem-lx/mock-imu@1') return { error: 'unknown-adapter' };
  if (!exact(event, ['adapter', 'seq', 'at', 'deadline', 'xyz'])
      || !Array.isArray(event.xyz) || event.xyz.length !== 3) return { error: 'bad-sample' };
  const [x, y, z] = event.xyz;
  return { fact: {
    ψ: {
      selfState: { subject: policy.subject, acceleration: { x, y, z }, unit: 'm/s²', frame: 'device' },
      causalTrace: { source: policy.source, seq: event.seq, at: event.at, quality: 'synthetic' },
      normativeState: { scope: policy.scope, deadline: event.deadline, capability: 'imu.read' },
    },
    '∇φ': { fam_ref: policy.method },
    λ: 'observation',
    Q: { profile: policy.profile, evidence: 'fixture' },
  } };
}

// 4軸以外のFAM拡張は保持。機器入力の型と用途はTENGEN側で別途判定する。
export function checkFact(fact, now, lastSeq) {
  if (!validateFamJson(fact).valid) return 'fam-base';
  if (fact.Q?.profile !== policy.profile || fact.Q.evidence !== 'fixture'
      || fact['∇φ']?.fam_ref !== policy.method || fact.λ !== 'observation') return 'profile';
  const { selfState: s, causalTrace: t, normativeState: n } = fact.ψ ?? {};
  if (s?.subject !== policy.subject || t?.source !== policy.source
      || t.quality !== 'synthetic') return 'provenance';
  if (n?.scope !== policy.scope || n.capability !== 'imu.read') return 'scope';
  if (s.unit !== 'm/s²' || s.frame !== 'device'
      || !exact(s.acceleration, ['x', 'y', 'z'])
      || !Object.values(s.acceleration).every(Number.isFinite)) return 'measurement';
  if (![now, t.seq, t.at, n.deadline].every(time) || t.at > now) return 'timestamp';
  if (t.seq <= lastSeq) return 'replayed';
  if (now >= n.deadline) return 'deadline';
  if (now - t.at > policy.maxAgeMs) return 'stale';
  return null;
}

// methodはローカル固定。入力側から任意のqueryやpluginは選べない。
export async function project(fact) {
  const query = Q({ kind: 'literal', value: fact }, {
    queryId: policy.method,
    operations: [{ kind: 'select', path: method['∇φ'].path }],
    goal: { lambdaRef: method.λ, verifierRef: method.Q.verifier },
  });
  return evaluateQ(query, {
    verifiers: {
      'finite-device-z': value => ({
        satisfied: Number.isFinite(value) && value === fact.ψ.selfState.acceleration.z,
        evidenceRefs: [policy.source],
      }),
    },
  });
}
