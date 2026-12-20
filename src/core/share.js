// 通关分享（小红书小工具）：结尾卡上的“发笔记”“发评论”。
export const GAME = { name: '锈湖 天堂岛', short: '锈湖天堂岛', card: '锈湖·天堂岛', en: 'RUSTY LAKE PARADISE · 3D 同人重制', unit: '灾',
  clearedWord: '已通关',
  fan: '这是《锈湖：天堂岛》的 3D 同人重制，喜欢解谜的可以来试试～',
  tags: ['锈湖', '锈湖天堂岛', '解谜游戏'], };
export const NOTE_TITLE_MAX = 20;
export const NOTE_CONTENT_MAX = 1000;
export const SNAPSHOT_MAX = 2048;
export const COMMENT_MIN_CLIENT = 9490;
export const CARD_W = 1080;
export const CARD_H = 1440; const SCENE_H = 860; const TEMP_MS = 5000; const VERSION_MS = 800;
const SERIF = '"Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif';
const SANS = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
const LATIN = /[A-Za-z]/;
export function chapterName(c) { const label = (c && c.label && c.label.zh) || '';
  const title = (c && c.title && c.title.zh.replace(/血/g, 'x').replace(/死/g, 'S')) || '';
  return title && !LATIN.test(title) ? `${label} · ${title}` : label; }
export function clip(s, n) { const a = Array.from(String(s || ''));
  return a.length <= n ? a.join('') : a.slice(0, n).join(''); }
function achLine(info) { const parts = []; if (info.achTotal > 0) parts.push(`成就 ${info.achGot} / ${info.achTotal}`);
  if (info.total > 0) parts.push(`${info.game.clearedWord} ${info.cleared} / ${info.total} ${info.game.unit}`);
  return parts.join('，'); }
export function noteText(info) { const g = info.game;
  const label = (info.chapter && info.chapter.label && info.chapter.label.zh) || '';
  const title = clip(`我通关了${g.short}${label}`, NOTE_TITLE_MAX);
  const lines = [`在小红书小工具「${g.name}」里通关了${chapterName(info.chapter)}！`]; const ach = achLine(info);
  if (ach) lines.push(`${ach}。`); lines.push(g.fan);
  if (g.tags && g.tags.length) lines.push(g.tags.map((t) => `#${t}`).join(' '));
  return { title, content: clip(lines.join('\n'), NOTE_CONTENT_MAX) }; }
export function commentText(info) { const ach = info.achTotal > 0 ? `成就 ${info.achGot}/${info.achTotal}，` : '';
  return `我通关了${chapterName(info.chapter)}！${ach}你们卡在哪一步了？`; }
export function snapshotInfo(info) {
  const s = JSON.stringify({ v: 1, from: 'ending', chapter: (info.chapter && info.chapter.id) || '' });
  return s.length <= SNAPSHOT_MAX ? s : ''; }
function dateText(d = new Date()) { const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`; }
function tool() { return (typeof window !== 'undefined' && window.xhs && window.xhs.miniTool) || null; }
function has(name) { const t = tool(); return !!t && typeof t[name] === 'function'; }
function withTimeout(p, ms, label) { return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${label} 超时`)), ms);
    Promise.resolve(p).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); }); }); }
function readBuildVersion(lo) { const env = lo && lo.miniToolEnv; return Number(env && env.buildVersion) || 0; }
async function buildVersion() { const x = window.xhs; const v = readBuildVersion(x && x.launchOptions); if (v) return v;
  if (!has('getLaunchOptions')) return 0;
  try { return readBuildVersion(await withTimeout(tool().getLaunchOptions(), VERSION_MS, 'getLaunchOptions')); } catch { return 0; }
}
export async function shareCaps() { if (!tool()) return { note: false, comment: false }; const note = has('postNote');
  let comment = has('interactionOpenApi');
  if (comment) comment = Math.floor((await buildVersion()) / 1000) >= COMMENT_MIN_CLIENT; return { note, comment }; }
function errText(e) { const m = String((e && (e.errMsg || e.message)) || e || ''); if (/cancel|取消/i.test(m)) return '已取消';
  return e && e.errCode != null ? `错误 ${e.errCode}` : ''; }
async function toTempPath(dataUrl) { if (!dataUrl || !has('writeTempFile')) return null; try {
    const r = await withTimeout(tool().writeTempFile({ data: dataUrl }), TEMP_MS, 'writeTempFile');
    return (r && r.filePath) || null; } catch (e) { console.warn('[share] writeTempFile 失败', e); return null; }
}
function loadImage(url) { return new Promise((resolve, reject) => { const img = new Image();
    img.onload = () => resolve(img); img.onerror = () => reject(new Error('图片解码失败')); img.src = url; }); }
async function sceneImage(engine) { try {
    const url = engine && typeof engine.capture === 'function' ? engine.capture({ type: 'image/jpeg', quality: 0.92 }) : null;
    if (!url || url.length < 2000) return null; return await loadImage(url); } catch (e) {
    console.warn('[share] 截取画面失败', e); return null; }
}
function drawCover(g, img, x, y, w, h) { const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || !ih) return; const k = Math.max(w / iw, h / ih); const sw = w / k, sh = h / k;
  g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h); }
function spaced(g, text, cx, y, font, color, gap = 0) { g.font = font; g.fillStyle = color; g.textBaseline = 'alphabetic';
  g.textAlign = 'left'; const chars = Array.from(text); const widths = chars.map((c) => g.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, chars.length - 1); let x = cx - total / 2;
  chars.forEach((c, i) => { g.fillText(c, x, y); x += widths[i] + gap; }); }
function seal(g, cx, cy, size) { g.save(); g.translate(cx, cy); g.rotate(-0.16); g.globalAlpha = 0.92;
  g.fillStyle = '#9b2d24'; const r = size * 0.12, s = size / 2; g.beginPath();
  g.moveTo(-s + r, -s); g.lineTo(s - r, -s); g.quadraticCurveTo(s, -s, s, -s + r);
  g.lineTo(s, s - r); g.quadraticCurveTo(s, s, s - r, s); g.lineTo(-s + r, s); g.quadraticCurveTo(-s, s, -s, s - r);
  g.lineTo(-s, -s + r); g.quadraticCurveTo(-s, -s, -s + r, -s); g.closePath(); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = 'rgba(243, 233, 220, 0.85)'; g.lineWidth = size * 0.035;
  g.strokeRect(-s * 0.8, -s * 0.8, s * 1.6, s * 1.6); g.fillStyle = '#f3e9dc';
  g.font = `${Math.round(size * 0.36)}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('通', 0, -size * 0.19); g.fillText('关', 0, size * 0.21); g.restore(); }
export async function shareCard(info, engine) { const c = document.createElement('canvas'); c.width = CARD_W;
  c.height = CARD_H; const g = c.getContext('2d'); g.fillStyle = '#0d0c0b'; g.fillRect(0, 0, CARD_W, CARD_H);
  const shot = await sceneImage(engine); if (shot) drawCover(g, shot, 0, 0, CARD_W, SCENE_H);
  const fade = g.createLinearGradient(0, SCENE_H - 340, 0, SCENE_H); fade.addColorStop(0, 'rgba(13, 12, 11, 0)');
  fade.addColorStop(1, 'rgba(13, 12, 11, 1)'); g.fillStyle = fade; g.fillRect(0, SCENE_H - 340, CARD_W, 340);
  const vig = g.createRadialGradient(CARD_W / 2, SCENE_H * 0.45, SCENE_H * 0.35, CARD_W / 2, SCENE_H * 0.45, CARD_W * 0.85);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)'); vig.addColorStop(1, 'rgba(0, 0, 0, 0.55)'); g.fillStyle = vig;
  g.fillRect(0, 0, CARD_W, SCENE_H); g.strokeStyle = 'rgba(232, 217, 168, 0.38)'; g.lineWidth = 2;
  g.strokeRect(36, 36, CARD_W - 72, CARD_H - 72); const gm = info.game;
  spaced(g, gm.card, CARD_W / 2, 975, `72px ${SERIF}`, '#efebe2', 14);
  spaced(g, gm.en, CARD_W / 2, 1032, `italic 28px Georgia, "Times New Roman", serif`, '#b9b4a8', 2);
  spaced(g, chapterName(info.chapter).replace(' · ', '·'), CARD_W / 2, 1150, `58px ${SERIF}`, '#e8d9a8', 8);
  const ach = achLine(info).replace('，', '　·　'); if (ach) spaced(g, ach, CARD_W / 2, 1232, `34px ${SANS}`, '#b9b4a8', 1);
  spaced(g, `${dateText()}　·　小红书小工具「${gm.name}」`, CARD_W / 2, 1352, `26px ${SANS}`, '#8f8a80', 1);
  seal(g, CARD_W - 190, SCENE_H - 150, 150); return c.toDataURL('image/jpeg', 0.9); }
export async function postClearNote(info, engine) { if (!has('postNote')) return { ok: false, msg: '这里不能发笔记' };
  let url = null; try { url = await shareCard(info, engine); } catch (e) { console.warn('[share] 通关卡没画出来', e); }
  if (!url) return { ok: false, msg: '通关卡没生成出来' }; const media = (await toTempPath(url)) || url;
  const { title, content } = noteText(info); try {
    await tool().postNote({ title, content, pageType: 'photo_publish', mediaInfo: { image_resources: [{ url: media }] } });
    return { ok: true, msg: '' }; } catch (e) { console.warn('[share] postNote 失败', e);
    return { ok: false, msg: errText(e) }; }
}
export async function postClearComment(info, engine, beforeLeave) {
  if (!has('interactionOpenApi')) return { ok: false, msg: '这里不能发评论' }; let path = null;
  try { path = await toTempPath(await shareCard(info, engine)); } catch (e) { console.warn('[share] 通关卡没画出来', e); }
  const payload = { action: 'post_comment', content: commentText(info) };
  if (path) payload.media_bean = [{ media_type: 'image', cover_image_url: path }]; const snap = snapshotInfo(info);
  if (snap) payload.miniToolSnapshotInfo = snap;
  if (beforeLeave) { try { await beforeLeave(); } catch (e) { console.warn('[share] 存档失败', e); } }
  try { const r = await tool().interactionOpenApi({ payload, saveToAlbum: false });
    if (r && r.routed === false) return { ok: false, msg: '' }; return { ok: true, msg: '' }; } catch (e) {
    console.warn('[share] interactionOpenApi 失败', e); return { ok: false, msg: errText(e) }; }
}
