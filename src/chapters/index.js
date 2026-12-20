// 十灾入口与成就目录，通关后按顺序开放。
// requires: 前置章节 id。没通关前置章节时，菜单里这一章是锁着的（通关记录存在本机，见 src/core/progress.js）；
//   通关一章后会自动接着进入下一章（ui.ending 的“进入下一灾”）。前五灾严格按顺序：第二灾要先通关第一灾，第三灾要先通关第一、二灾，
//   第四灾要先通关第一到第三灾，第五灾要先通关第一到第四灾（requires 写成数组：全部通关才解锁，菜单提示会指到第一个没通关的前置章节）。
// achievements: 这一章的成就表（标题菜单的成就面板按章节列出）。没写的章节，解锁过的成就仍会出现在“其他章节”里。
import { ACHIEVEMENTS as ACH1, T as T1 } from './plague1/text.js';
import { ACHIEVEMENTS as ACH2, T as T2 } from './plague2/text.js';
import { ACHIEVEMENTS as ACH3, T as T3 } from './plague3/text.js';
import { ACHIEVEMENTS as ACH4, T as T4 } from './plague4/text.js';
import { ACHIEVEMENTS as ACH5, T as T5 } from './plague5/text.js';

import { ACHIEVEMENTS as ACH6, T as T6 } from './plague6/text.js';
import { ACHIEVEMENTS as ACH7, T as T7 } from './plague7/text.js';
import { ACHIEVEMENTS as ACH8, T as T8 } from './plague8/text.js';
import { ACHIEVEMENTS as ACH9, T as T9 } from './plague9/text.js';
import { ACHIEVEMENTS as ACH10, T as T10 } from './plague10/text.js';

export const CHAPTERS = [
  { number: 1, id: 'plague1', label: { zh: '第一灾', en: 'Plague I' }, title: { zh: 'x灾', en: 'x' }, achievements: ACH1, strings: T1, load: () => import('./plague1/index.js') },
  { number: 2, id: 'plague2', label: { zh: '第二灾', en: 'Plague II' }, title: { zh: '蛙灾', en: 'Frogs' }, achievements: ACH2, strings: T2, requires: 'plague1', load: () => import('./plague2/index.js') },
  { number: 3, id: 'plague3', label: { zh: '第三灾', en: 'Plague III' }, title: { zh: '蚊灾和虱灾', en: 'Gnats & Lice' }, achievements: ACH3, strings: T3, requires: ['plague1', 'plague2'], load: () => import('./plague3/index.js') },
  { number: 4, id: 'plague4', label: { zh: '第四灾', en: 'Plague IV' }, title: { zh: '蝇灾', en: 'Flies' }, achievements: ACH4, strings: T4, requires: ['plague1', 'plague2', 'plague3'], load: () => import('./plague4/index.js') },
  { number: 5, id: 'plague5', label: { zh: '第五灾', en: 'Plague V' }, title: { zh: '疫灾', en: 'Pestilence' }, achievements: ACH5, strings: T5, requires: ['plague1', 'plague2', 'plague3', 'plague4'], load: () => import('./plague5/index.js') },
  { number: 6, id: 'plague6', label: { zh: '第六灾', en: 'Plague VI' }, title: { zh: '疹灾', en: 'Boils' }, achievements: ACH6, strings: T6, requires: ['plague1', 'plague2', 'plague3', 'plague4', 'plague5'], load: () => import('./plague6/index.js') },
  { number: 7, id: 'plague7', label: { zh: '第七灾', en: 'Plague VII' }, title: { zh: '雹灾', en: 'Hail' }, achievements: ACH7, strings: T7, requires: ['plague1', 'plague2', 'plague3', 'plague4', 'plague5', 'plague6'], load: () => import('./plague7/index.js') },
  { number: 8, id: 'plague8', label: { zh: '第八灾', en: 'Plague VIII' }, title: { zh: '蝗灾', en: 'Locusts' }, achievements: ACH8, strings: T8, requires: ['plague1', 'plague2', 'plague3', 'plague4', 'plague5', 'plague6', 'plague7'], load: () => import('./plague8/index.js') },
  { number: 9, id: 'plague9', label: { zh: '第九灾', en: 'Plague IX' }, title: { zh: '夜灾', en: 'Darkness' }, achievements: ACH9, strings: T9, requires: ['plague1', 'plague2', 'plague3', 'plague4', 'plague5', 'plague6', 'plague7', 'plague8'], load: () => import('./plague9/index.js') },
  { number: 10, id: 'plague10', label: { zh: '第十灾', en: 'Plague X' }, title: { zh: '长子之死', en: 'Death of the Firstborn' }, achievements: ACH10, strings: T10, requires: ['plague1', 'plague2', 'plague3', 'plague4', 'plague5', 'plague6', 'plague7', 'plague8', 'plague9'], load: () => import('./plague10/index.js') },
];
