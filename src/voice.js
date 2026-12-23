// 利用者が選んだ場合だけ端末内の日本語音声に接続する。外部音声へのフォールバックはしない。
export function localVoice(synth, Utterance) {
  const find = () => synth?.getVoices().find(v => v.localService && /^ja(-|$)/i.test(v.lang));
  return {
    available: () => Boolean(Utterance && find()),
    cancel: () => synth?.cancel(),
    speak(text) {
      const voice = find();
      if (!voice || !Utterance || synth.speaking || synth.pending) return false;
      const message = new Utterance(text);
      message.voice = voice;
      message.lang = voice.lang;
      synth.speak(message);
      return true;
    },
  };
}
