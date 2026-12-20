// 用项目已有的文案键匹配说话人，旁白、拾取提示和解谜提示不朗读。
const speakers = {
  david:'david', fatherAsk:'nicholas', fatherAfter:'nicholas', margaret:'margaret',
  soul:'soul', ida:'ida', grandmother:'margaret', uncle:'gerard', uncleWaiting:'gerard',
  father:'nicholas', gerard:'gerard', grandma:'margaret', grandmaAfter:'margaret',
  memoryLine:'soul', gerardWantsGreen:'gerard', gerardWrong:'gerard', gerardDone:'gerard',
  gerardIdle:'gerard', seer:'ida', seerSight:'ida', seerAfter:'ida', memoryTalk:'soul',
  nicholas:'nicholas', davidNotThis:'david', davidAfter:'david', gerardSmell:'gerard',
  faceDone:'ida', shadow:'soul', elizabeth:'ida', vision:'nicholas',
};
const lines = new Map();
export function registerDialogue(chapter, strings) {
  function walk(value, key, role, quoted) {
    if (typeof value === 'object' && value) {
      for (const [id, v] of Object.entries(value)) walk(v, key+'.'+id, role || id, quoted);
    } else if (typeof value === 'string') {
      const speech = value.match(/“([^”]+)”/)?.[1] || (!quoted && value);
      if (speech) lines.set(chapter+':'+value,{ id: chapter+':'+key, role, speech });
    }
  }
  for (const [key, value] of Object.entries(strings)) {
    const role = speakers[key];
    if (key === 'people' || key === 'peopleAfter') walk(value,key,null,true);
    else if (role && !(chapter === 'plague5' && key === 'father') && !(chapter === 'plague9' && key === 'shadow'))
      walk(value,key,role,['plague8','plague9','plague10'].includes(chapter));
  }
}
export const findLine = (chapter, text) => lines.get(chapter+':'+text);

let utterance;
export function silenceSpeech() {
  if (utterance) { window.speechSynthesis?.cancel(); utterance = null; }
}
export function speakLocal(line, volume) {
  const synth = window.speechSynthesis;
  if (!synth || !volume) return;
  const local = synth.getVoices().filter(v => v.localService && /^zh(-|_)/i.test(v.lang));
  const voice = local.find(v => /CN/i.test(v.lang)) || local[0];
  if (!voice) return;
  const spoken = new SpeechSynthesisUtterance(line.speech);
  spoken.voice = voice; spoken.lang = voice.lang; spoken.volume = volume;
  const [rate,pitch] = ({nicholas:[.89,.74],gerard:[1,.8],margaret:[.84,.92],ida:[1.03,1.14],david:[1.1,.97],soul:[.82,.87]})[line.role] || [1,1];
  spoken.rate = rate; spoken.pitch = pitch;
  spoken.onend = spoken.onerror = () => { if (utterance === spoken) utterance = null; };
  utterance = spoken; synth.speak(spoken);
}
