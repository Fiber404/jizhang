/* 金币记账本 —— 数据层：分类 + 本地持久化（移植自 Web 版 js/store.js） */
'use strict';

// 预设图标库（供自定义分类选择）
const PRESET_ICONS = [
  '🍜', '🍚', '🍔', '🍕', '🍣', '🍰', '☕', '🧋', '🍺', '🥤',
  '🍎', '🥦', '🥩', '🐟', '🦐', '🍞', '🥐', '🍇',
  '🚌', '🚕', '🚗', '🚇', '✈️', '🚲', '🛵', '🚄',
  '🛍️', '👕', '👟', '💄', '🎁', '👜',
  '🏠', '🔌', '💡', '🚿', '🧻', '🛏️',
  '💊', '🏥', '💉', '🦷',
  '📚', '🎓', '✏️', '🎹',
  '📱', '💻', '🎮', '🎵', '🎬', '🎤', '📷',
  '🐕', '🐈', '🐰', '🐹',
  '🏋️', '⚽', '🏀', '🎾', '🏊',
  '💰', '💵', '💳', '📈', '🏦', '🧧', '💎', '🪙',
  '💼', '🛠️', '📦', '🌟', '❤️', '🌱', '🎉', '🍼'
];

const PRESET_COLORS = [
  '#4D6BFE', '#29B6F6', '#26A69A', '#43A047', '#66BB6A',
  '#FFB300', '#F4511E', '#EF5350', '#EC407A', '#9C6ADE',
  '#5C6BC0', '#8D6E63', '#78909C', '#00ACC1'
];

const DEFAULT_CATEGORIES = {
  expense: [
    { id: 'food', name: '餐饮', icon: '🍜', color: '#4D6BFE' },
    { id: 'coffee', name: '咖啡', icon: '☕', color: '#8D6E63' },
    { id: 'fruit', name: '水果', icon: '🍎', color: '#EF5350' },
    { id: 'transport', name: '交通', icon: '🚌', color: '#29B6F6' },
    { id: 'shopping', name: '购物', icon: '🛍️', color: '#EC407A' },
    { id: 'clothes', name: '服饰', icon: '👕', color: '#F06292' },
    { id: 'entertain', name: '娱乐', icon: '🎮', color: '#9C6ADE' },
    { id: 'housing', name: '居住', icon: '🏠', color: '#26A69A' },
    { id: 'utility', name: '水电', icon: '💡', color: '#FFB300' },
    { id: 'medical', name: '医疗', icon: '💊', color: '#EF5350' },
    { id: 'education', name: '教育', icon: '📚', color: '#5C6BC0' },
    { id: 'comm', name: '通讯', icon: '📱', color: '#4D6BFE' },
    { id: 'daily', name: '日用', icon: '🧴', color: '#8D6E63' },
    { id: 'pet', name: '宠物', icon: '🐕', color: '#FFA726' },
    { id: 'travel', name: '旅行', icon: '✈️', color: '#42A5F5' },
    { id: 'fitness', name: '健身', icon: '🏋️', color: '#66BB6A' },
    { id: 'gift', name: '人情', icon: '🧧', color: '#F4511E' },
    { id: 'other_e', name: '其他', icon: '📦', color: '#78909C' }
  ],
  income: [
    { id: 'salary', name: '工资', icon: '💰', color: '#43A047' },
    { id: 'bonus', name: '奖金', icon: '💎', color: '#F4511E' },
    { id: 'invest', name: '理财', icon: '📈', color: '#00897B' },
    { id: 'parttime', name: '兼职', icon: '💼', color: '#3949AB' },
    { id: 'redpacket', name: '红包', icon: '🧧', color: '#D81B60' },
    { id: 'rent', name: '房租', icon: '🏠', color: '#26A69A' },
    { id: 'interest', name: '利息', icon: '🏦', color: '#00ACC1' },
    { id: 'other_i', name: '其他', icon: '💵', color: '#78909C' }
  ]
};

// 存储键沿用 Web 版，方便未来做数据互通
const KEY = 'jingyu-chazhang-v1';

function emptyData() {
  return {
    records: [],
    settings: { budget: 0, customCategories: [], categoryOrder: { expense: [], income: [] } }
  };
}

let data = emptyData();

function normalize(raw) {
  const next = raw && typeof raw === 'object' ? raw : {};
  const d = Object.assign(emptyData(), next);
  d.records = Array.isArray(d.records) ? d.records : [];
  d.settings = Object.assign({ budget: 0, customCategories: [], categoryOrder: {} }, d.settings || {});
  d.settings.customCategories = Array.isArray(d.settings.customCategories) ? d.settings.customCategories : [];
  d.settings.categoryOrder = Object.assign({ expense: [], income: [] }, d.settings.categoryOrder || {});
  if (!Array.isArray(d.settings.categoryOrder.expense)) d.settings.categoryOrder.expense = [];
  if (!Array.isArray(d.settings.categoryOrder.income)) d.settings.categoryOrder.income = [];
  return d;
}

function load() {
  try {
    const raw = wx.getStorageSync(KEY);
    data = normalize(raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : emptyData());
  } catch (e) {
    data = emptyData();
  }
  return data;
}

function save() {
  try {
    wx.setStorageSync(KEY, data);
  } catch (e) {
    console.error('保存失败', e);
  }
}

function getRecords() {
  return data.records;
}

function sortByDateDesc(list) {
  return list.slice().sort(function (a, b) {
    if (a.date === b.date) return (b.createdAt || 0) - (a.createdAt || 0);
    return a.date < b.date ? 1 : -1;
  });
}

function recordsInMonth(ym) {
  return sortByDateDesc(data.records.filter(function (r) {
    return String(r.date).slice(0, 7) === ym;
  }));
}

function recordsOnDate(dateStr) {
  return data.records
    .filter(function (r) { return r.date === dateStr; })
    .sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
}

function summary(ym) {
  let expense = 0;
  let income = 0;
  data.records.forEach(function (r) {
    if (String(r.date).slice(0, 7) !== ym) return;
    if (r.type === 'expense') expense += r.amount;
    else income += r.amount;
  });
  return { expense: expense, income: income, balance: income - expense };
}

function dailyTotal(dateStr) {
  let expense = 0;
  let income = 0;
  data.records.forEach(function (r) {
    if (r.date !== dateStr) return;
    if (r.type === 'expense') expense += r.amount;
    else income += r.amount;
  });
  return { expense: expense, income: income };
}

// 每日收支汇总（用于日历 / 折线图）
function dailyTotalsInMonth(ym) {
  const map = {};
  data.records.forEach(function (r) {
    if (String(r.date).slice(0, 7) !== ym) return;
    const d = map[r.date] || (map[r.date] = { expense: 0, income: 0 });
    if (r.type === 'expense') d.expense += r.amount;
    else d.income += r.amount;
  });
  return map;
}

// ---------- 分类 ----------
function getCategories(type) {
  const base = (DEFAULT_CATEGORIES[type] || []).slice();
  const custom = data.settings.customCategories.filter(function (c) { return c.type === type; });
  const all = base.concat(custom);
  const order = data.settings.categoryOrder[type] || [];
  if (!order.length) return all;
  const byId = {};
  all.forEach(function (c) { byId[c.id] = c; });
  const sorted = [];
  order.forEach(function (id) { if (byId[id]) sorted.push(byId[id]); });
  all.forEach(function (c) { if (sorted.indexOf(c) === -1) sorted.push(c); });
  return sorted;
}

function findCategory(id) {
  const types = ['expense', 'income'];
  for (let i = 0; i < types.length; i++) {
    const hit = getCategories(types[i]).filter(function (c) { return c.id === id; })[0];
    if (hit) return hit;
  }
  return null;
}

function isCustomCategory(id) {
  return data.settings.customCategories.some(function (c) { return c.id === id; });
}

function addCustomCategory(type, name, icon, color) {
  const id = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  data.settings.customCategories.push({ id: id, type: type, name: name, icon: icon, color: color });
  if (!data.settings.categoryOrder[type]) data.settings.categoryOrder[type] = [];
  data.settings.categoryOrder[type].push(id);
  save();
  return id;
}

function deleteCustomCategory(id) {
  data.settings.customCategories = data.settings.customCategories.filter(function (c) { return c.id !== id; });
  ['expense', 'income'].forEach(function (t) {
    data.settings.categoryOrder[t] = (data.settings.categoryOrder[t] || []).filter(function (x) { return x !== id; });
  });
  save();
}

// 移动分类顺序（direction: -1 上移, 1 下移）
function moveCategory(type, id, direction) {
  const order = data.settings.categoryOrder[type] || [];
  getCategories(type).forEach(function (c) { if (order.indexOf(c.id) === -1) order.push(c.id); });
  const i = order.indexOf(id);
  const j = i + direction;
  if (i === -1 || j < 0 || j >= order.length) return;
  const tmp = order[i];
  order[i] = order[j];
  order[j] = tmp;
  data.settings.categoryOrder[type] = order;
  save();
}

// ---------- 记录 CRUD ----------
function addRecord(rec) {
  data.records.push(rec);
  save();
}

function updateRecord(id, patch) {
  const r = data.records.filter(function (x) { return x.id === id; })[0];
  if (r) Object.assign(r, patch);
  save();
}

function deleteRecord(id) {
  data.records = data.records.filter(function (x) { return x.id !== id; });
  save();
}

function getRecord(id) {
  return data.records.filter(function (x) { return x.id === id; })[0];
}

// ---------- 设置 ----------
function getSettings() {
  return data.settings;
}

function setSettings(patch) {
  Object.assign(data.settings, patch);
  save();
}

function replaceAll(next) {
  data = normalize(next);
  save();
}

function clearAll() {
  data = emptyData();
  save();
}

function exportJSON() {
  return JSON.stringify(data, null, 2);
}

module.exports = {
  PRESET_ICONS: PRESET_ICONS,
  PRESET_COLORS: PRESET_COLORS,
  DEFAULT_CATEGORIES: DEFAULT_CATEGORIES,
  load: load,
  save: save,
  getRecords: getRecords,
  recordsInMonth: recordsInMonth,
  recordsOnDate: recordsOnDate,
  summary: summary,
  dailyTotal: dailyTotal,
  dailyTotalsInMonth: dailyTotalsInMonth,
  getCategories: getCategories,
  findCategory: findCategory,
  isCustomCategory: isCustomCategory,
  addCustomCategory: addCustomCategory,
  deleteCustomCategory: deleteCustomCategory,
  moveCategory: moveCategory,
  addRecord: addRecord,
  updateRecord: updateRecord,
  deleteRecord: deleteRecord,
  getRecord: getRecord,
  getSettings: getSettings,
  setSettings: setSettings,
  replaceAll: replaceAll,
  clearAll: clearAll,
  exportJSON: exportJSON
};
