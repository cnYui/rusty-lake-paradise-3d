// Paradise-specific voice & effect recording hook bound to shared WebAudio engine.
import { audio } from '../shared/core/audio.js';
import { state, storage } from '../shared/core/state.js';
import { voices, effects } from './recordings.js';
import { findLine, speakLocal, silenceSpeech } from './dialogue.js';
let readAloud = storage.get('rlp3d.readAloud') === '1'; let currentSpeech = null, speechToken = 0;
const decoded = new Map();
function sample(path, ac, bus, valid, fallback, started) { if (!decoded.has(path)) {
    decoded.set(path, fetch(path).then(r => { if (!r.ok) throw Error(String(r.status)); return r.arrayBuffer(); }).then(d => ac.decodeAudioData(d)).catch(() => null));
  }
  decoded.get(path).then(buf => { if (!valid()) return; if (!buf) return fallback();
    const node = ac.createBufferSource(); node.buffer = buf; node.connect(bus); node.onended = () => node.disconnect();
    node.start(); started?.(node); }); }
function stopVoice() { speechToken++; silenceSpeech(); if (currentSpeech) { currentSpeech.stop(); currentSpeech = null; }
}
state.on('reset', stopVoice); state.on('load', stopVoice); audio.configure({ getReadAloud: () => readAloud,
  setReadAloud(enabled) { readAloud = !!enabled; storage.set('rlp3d.readAloud', readAloud ? '1' : '0');
    if (enabled) window.speechSynthesis?.getVoices(); else silenceSpeech(); }, onStopVoice: stopVoice, onVoice(text) {
    stopVoice(); if (!audio.ac || audio.muted || !audio.volume || audio.engine?.timeScale > 2) return;
    const line = findLine(state.chapter, text); if (!line) return; const token = speechToken, path = voices[line.id];
    const fallback = () => { if (readAloud) speakLocal(line, audio.volume); }; if (!path) return fallback();
    sample(path, audio.ac, audio.busSfx, () => speechToken === token, fallback, n => { currentSpeech = n; }); },
  onSfx(name, synthOnly, ac, bus) { if (synthOnly === true) return false;
    const ch = state.chapter, path = effects[ch + ':' + name] || effects[name]; if (!path) return false;
    sample(path, ac, bus, () => state.chapter === ch, () => audio.sfx(name, true)); return true; }, });
export { audio };
