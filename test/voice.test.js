import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localVoice } from '../src/voice.js';

test('ローカル日本語音声がなければ文字だけに留める', () => {
  const synth = {
    getVoices: () => [{ lang: 'ja-JP', localService: false }, { lang: 'en', localService: true }],
    speak: () => assert.fail('端末外に渡さない'),
  };
  assert.equal(localVoice(synth, String).speak('手動'), false);
  assert.equal(localVoice(undefined, undefined).available(), false);
});

test('発話の多重キューを避け、解除時は停止を要求する', () => {
  const calls = [];
  const voice = { lang: 'ja-JP', localService: true };
  const synth = {
    getVoices: () => [voice],
    speak: message => calls.push(message.voice),
    cancel: () => calls.push('cancel'),
  };
  const output = localVoice(synth, String);
  assert.equal(output.available(), true);
  assert.equal(output.speak('支援'), true);
  synth.pending = true;
  assert.equal(output.speak('支援'), false);
  output.cancel();
  assert.deepEqual(calls, [voice, 'cancel']);
});
