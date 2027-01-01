// Game state: flags, inventory, selection, current view, achievements + localStorage saves.
export const MAX_SLOTS = 12;
export const COLUMN_SLOTS = 6; let _prefix = (typeof window !== 'undefined' && window.__RL_PREFIX) || 'rlp3d.';
export function setStoragePrefix(p) { _prefix = p; if (typeof window !== 'undefined') window.__RL_PREFIX = p; }
export function getStoragePrefix() { return (typeof window !== 'undefined' && window.__RL_PREFIX) || _prefix; }
const SAVE_VERSION = 2; const getStore = () => (typeof window !== 'undefined' && window.__RLP_STORE) || window.localStorage;
function lsGet(key) { try { return getStore().getItem(key); } catch { return null; }
}
let storageBroken = false; let profileMem = null; let profileDirty = false;
function lsSet(key, val) {
  try { getStore().setItem(key, val); storageBroken = false; return true; } catch { storageBroken = true; return false; }
}
function lsDel(key) { try { getStore().removeItem(key); } catch {  }
}
const listeners = new Map();
export const state = { chapter: null, flags: {}, inventory: [], selected: null, view: null, achievements: [], saving: true,
  flag(key) { return this.flags[key]; }, setFlag(key, value = true) { const old = this.flags[key];
    if (old === value) return; this.flags[key] = value; this.emit('flag', { key, value, old }); },
  has(itemId) { return this.inventory.includes(itemId); },
  count(itemId) { return this.inventory.filter((i) => i === itemId).length; }, give(itemId) { if (!itemId) return false;
    if (this.inventory.length >= MAX_SLOTS) { console.warn(`[state] inventory full (${MAX_SLOTS}); cannot add ${itemId}`);
      return false; }
    this.inventory.push(itemId); this.emit('inventory', { type: 'give', id: itemId, index: this.inventory.length - 1 });
    return true; }, take(itemId) { const idx = this.inventory.indexOf(itemId); if (idx < 0) return false;
    this.inventory.splice(idx, 1);
    if (this.selected === itemId && !this.inventory.includes(itemId)) this._setSelected(null);
    this.emit('inventory', { type: 'take', id: itemId, index: idx }); return true; }, replace(oldId, newId) {
    const idx = this.inventory.indexOf(oldId); if (idx < 0) return this.give(newId); this.inventory[idx] = newId;
    if (this.selected === oldId) this._setSelected(null);
    this.emit('inventory', { type: 'replace', id: newId, old: oldId, index: idx }); return true; }, select(itemIdOrNull) {
    const id = itemIdOrNull && this.inventory.includes(itemIdOrNull) ? itemIdOrNull : null;
    if (id === this.selected) return; this._setSelected(id); }, _setSelected(id) { this.selected = id;
    this.emit('select', id); }, achieve(id, meta = {}) { if (!id || this.achievements.includes(id)) return false;
    this.achievements.push(id); const p = readProfile(); const old = p.ach[id]; p.ach[id] = {
      t: (old && old.t) || Date.now(),
      zh: meta.zh || (old && old.zh) || id, en: meta.en || (old && old.en) || '', ch: meta.ch || (old && old.ch) || null, };
    writeProfile(p); this.emit('achievement', id); return true; },
  extra() { return JSON.parse(JSON.stringify(readProfile().more || {})); },
  storeExtra(more) { const p = readProfile(); p.more = more; writeProfile(p); }, convertAwards(entries) {
    const p = readProfile(); const old = Object.keys(p.ach).filter(k => /^node[0-9]+$/.test(k)); if (!old.length) return;
    for (const k of old) delete p.ach[k]; Object.assign(p.ach, entries); writeProfile(p); },
  allAchievements() { return Object.keys(readProfile().ach); },
  achievementHistory() { return JSON.parse(JSON.stringify(readProfile().ach)); }, markCleared(chapterId) {
    if (!chapterId) return false; const p = readProfile(); if (p.cleared[chapterId]) return false;
    p.cleared[chapterId] = { t: Date.now() }; writeProfile(p); this.emit('cleared', { chapter: chapterId }); return true; },
  isCleared(chapterId) { return !!readProfile().cleared[chapterId]; },
  clearedAt(chapterId) { const c = readProfile().cleared[chapterId]; return c ? c.t || 0 : null; },
  lastChapter() { return lsGet((getStoragePrefix() + "last")) || null; }, storageOk() { const st = getStore();
    if (st && typeof st.ok === 'function') { try { return st.ok(); } catch { return false; } }
    try { const k = getStoragePrefix() + 'probe'; st.setItem(k, '1'); st.removeItem(k); return true; } catch { return false; }
  }, setView(id) { if (this.view === id) return; const old = this.view; this.view = id; this.emit('view', { id, old }); },
  on(evt, fn) { if (!listeners.has(evt)) listeners.set(evt, new Set()); listeners.get(evt).add(fn);
    return () => listeners.get(evt)?.delete(fn); }, emit(evt, data) { const set = listeners.get(evt); if (!set) return;
    for (const fn of [...set]) {
      try { fn(data); } catch (err) { console.error(`[state] listener for '${evt}' failed`, err); }
    } }, save() { if (!this.chapter || !this.saving) return false; const data = {
      v: SAVE_VERSION, chapter: this.chapter, flags: this.flags, inventory: this.inventory,
      view: this.view, achievements: this.achievements, savedAt: Date.now(), }; let json;
    try { json = JSON.stringify(data); } catch (err) { console.error('[state] save failed', err); return false; }
    if (profileDirty && profileMem) writeProfile(profileMem);
    lsSet((getStoragePrefix() + "last"), this.chapter); return lsSet((getStoragePrefix() + "save.") + this.chapter, json);
  }, peekSave(chapterId) { const raw = chapterId ? lsGet((getStoragePrefix() + "save.") + chapterId) : null;
    if (!raw) return null; try { const data = JSON.parse(raw);
      return data && typeof data === 'object' && data.v === SAVE_VERSION ? data : null; } catch { return null; } },
  load(chapterId = this.chapter) { if (!chapterId) return false; const data = this.peekSave(chapterId);
    if (!data) return false; this.chapter = chapterId;
    this.flags = data.flags && typeof data.flags === 'object' ? { ...data.flags } : {};
    this.inventory = Array.isArray(data.inventory) ? data.inventory.slice(0, MAX_SLOTS) : []; this.selected = null;
    this.view = typeof data.view === 'string' ? data.view : null;
    this.achievements = Array.isArray(data.achievements) ? [...data.achievements] : [];
    this.emit('load', { chapter: chapterId }); this.emit('inventory', { type: 'load' }); this.emit('select', null);
    return true; }, hasSave(chapterId) { return !!this.peekSave(chapterId); }, reset(chapterId = this.chapter) {
    if (chapterId) lsDel((getStoragePrefix() + "save.") + chapterId); this.chapter = chapterId || null; this.flags = {};
    this.inventory = []; this.selected = null; this.view = null; this.achievements = [];
    this.emit('reset', { chapter: chapterId }); this.emit('inventory', { type: 'reset' }); this.emit('select', null); },
  wipeAll() { try { const keys = []; for (let i = 0; i < getStore().length; i++) { const k = getStore().key(i);
        if (k && (k.startsWith((getStoragePrefix() + "save.")) || k === (getStoragePrefix() + "achievements") || k === (getStoragePrefix() + "profile") || k === (getStoragePrefix() + "last"))) keys.push(k);
      }
      keys.forEach(lsDel); } catch {  }
    profileMem = null; profileDirty = false; this.reset(this.chapter); }, snapshot() {
    return { chapter: this.chapter, flags: { ...this.flags }, inventory: [...this.inventory], selected: this.selected, view: this.view, achievements: [...this.achievements] };
  }, };
function readProfile() {
  if ((storageBroken || profileDirty) && profileMem) return profileMem;
  let p = null; const raw = lsGet((getStoragePrefix() + "profile"));
  if (raw) { try { p = JSON.parse(raw); } catch { p = null; } }
  if (!p || typeof p !== 'object') { p = migrateLegacy();
    if (Object.keys(p.ach).length || Object.keys(p.cleared).length) {
      profileDirty = !lsSet((getStoragePrefix() + "profile"), JSON.stringify(p));
    }
  }
  if (!p.ach || typeof p.ach !== 'object') p.ach = {}; if (!p.cleared || typeof p.cleared !== 'object') p.cleared = {};
  profileMem = p; return p; }
function writeProfile(p) { profileMem = p; const ok = lsSet((getStoragePrefix() + "profile"), JSON.stringify(p)); profileDirty = !ok; return ok; }
function migrateLegacy() { const p = { v: 1, ach: {}, cleared: {} }; try {
    const old = JSON.parse(lsGet((getStoragePrefix() + "achievements")) || '[]');
    if (Array.isArray(old)) for (const id of old) if (typeof id === 'string') p.ach[id] = { t: 0, zh: id, en: '', ch: null };
  } catch {  }
  try { for (let i = 0; i < getStore().length; i++) { const k = getStore().key(i);
      if (!k || !k.startsWith((getStoragePrefix() + "save."))) continue;
      const id = k.slice((getStoragePrefix() + "save.").length); const data = JSON.parse(getStore().getItem(k));
      if (data && data.flags && data.flags[`${id}_complete`]) p.cleared[id] = { t: data.savedAt || 0 }; }
  } catch {  }
  return p; }
export const storage = { get: lsGet, set: lsSet, del: lsDel };
