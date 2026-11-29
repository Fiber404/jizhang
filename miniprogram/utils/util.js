/* 金币记账本 —— 工具函数（移植自 Web 版 js/utils.js） */
'use strict';

function pad2(n) {
  return n < 10 ? '0' + n : '' + n;
}

function today() {
  const d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function currentMonth() {
  return today().slice(0, 7);
}

// 'YYYY-MM' -> '2026年3月'
function monthLabel(ym) {
  const parts = String(ym).split('-');
  return parts[0] + '年' + parseInt(parts[1], 10) + '月';
}

function addMonths(ym, delta) {
  const parts = String(ym).split('-').map(Number);
  const d = new Date(parts[0], parts[1] - 1 + delta, 1);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
}

// 金额以「分」为整数存储，避免浮点误差
function fmtMoney(cents) {
  const neg = cents < 0;
  const c = Math.abs(Math.round(cents || 0));
  const yuan = Math.floor(c / 100);
  const fen = c % 100;
  const s = String(yuan).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + pad2(fen);
  return (neg ? '-' : '') + s;
}

function moneySigned(cents) {
  return (cents < 0 ? '-¥' : '¥') + fmtMoney(Math.abs(cents || 0));
}

// 支出 '-' 收入 '+'
function fmtSigned(cents, type) {
  return (type === 'income' ? '+' : '-') + '¥' + fmtMoney(cents);
}

// 键盘输入字符串 -> 分
function strToCents(s) {
  if (!s) return 0;
  const parts = String(s).split('.');
  const int = parseInt(parts[0] || '0', 10) || 0;
  let frac = (parts[1] || '') + '00';
  frac = frac.slice(0, 2);
  return int * 100 + (parseInt(frac, 10) || 0);
}

const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

function weekdayCN(dateStr) {
  const d = new Date(String(dateStr).replace(/-/g, '/') + ' 00:00:00');
  return '周' + WEEK[d.getDay()];
}

// '2026-03-12' -> '3月12日'
function dayLabel(dateStr) {
  const parts = String(dateStr).split('-');
  return parseInt(parts[1], 10) + '月' + parseInt(parts[2], 10) + '日';
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function lastNMonths(n, endYm) {
  const arr = [];
  for (let i = n - 1; i >= 0; i--) arr.push(addMonths(endYm, -i));
  return arr;
}

// 金额紧凑显示：12345 -> 1.2w
function compact(cents) {
  const yuan = (cents || 0) / 100;
  if (yuan >= 10000) return (yuan / 10000).toFixed(1) + 'w';
  if (yuan >= 1000) return (yuan / 1000).toFixed(1) + 'k';
  const r = Math.round(yuan * 10) / 10;
  return r % 1 === 0 ? String(r) : r.toFixed(1);
}

// 圆形头像/图标底色：'#EF5350' -> 'rgba(239,83,80,0.13)'
function tint(hex, alpha) {
  const h = String(hex || '#78909C').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + (alpha == null ? 0.13 : alpha) + ')';
}

module.exports = {
  pad2,
  today,
  currentMonth,
  monthLabel,
  addMonths,
  fmtMoney,
  moneySigned,
  fmtSigned,
  strToCents,
  weekdayCN,
  dayLabel,
  uid,
  lastNMonths,
  compact,
  tint
};
