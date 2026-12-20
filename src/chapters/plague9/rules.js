// 第九灾的谜题只依赖可序列化的数据：存档、点击和自动通关共用同一套规则（设计见 docs/plague9_10_design.md）。
export const KNOTS = 5;
export const BARK_SPOT = 3;
export const peckDropsBark = (knot) => knot === BARK_SPOT;
export const GRIND = { bark: 'powder_brown', shell: 'powder_white', blue_stone: 'powder_blue', moon_stone: 'powder_red', bones: 'powder_bone' };
export const grindable = (item) => Object.hasOwn(GRIND, item);
export const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
export const SHADOWS = { powder_brown: 'aries', powder_white: 'libra', powder_blue: 'gemini', powder_red: 'scorpio', powder_bone: 'mother' };
export const signOf = (powder) => SIGNS.indexOf(SHADOWS[powder]);
export const HANDS = ['powder_brown', 'powder_white', 'powder_blue'];
export const DIAL_START = [9, 3, 11];
export const DIAL_ANSWER = HANDS.map(signOf);
export function turnHand(hands, i) {
  if (!Array.isArray(hands) || hands.length !== HANDS.length || !(i in hands)) return null;
  const next = [...hands]; next[i] = (next[i] + 1) % 12; return next; }
export const dialSolved = (hands) => Array.isArray(hands) && hands.length === HANDS.length && hands.every((v, i) => v === DIAL_ANSWER[i]);
export const dialClicks = (from = DIAL_START) => from.map((v, i) => (DIAL_ANSWER[i] - v + 12) % 12);
export const ORRERY_START = { earth: 2, moon: 6 };
export function stepOrrery(o, which) { if (!o || !['earth', 'moon'].includes(which)) return null;
  return { ...o, [which]: (o[which] + 1) % 8 }; }
export const isEclipse = (o) => !!o && o.moon === o.earth;
export const eclipseClicks = (o = ORRERY_START) => (o.earth - o.moon + 8) % 8;
export const CANDLE_START = 0;
export const CANDLE_ANSWER = signOf('powder_red');
export const candleSolved = (at) => at === CANDLE_ANSWER;
