/* 金币记账本 —— 视图模型辅助：把账单记录转成 WXML 可直接渲染的字段 */
'use strict';

const Store = require('./store.js');
const U = require('./util.js');

const FALLBACK = { name: '其他', icon: '📦', color: '#78909C' };

function recordVM(r) {
  const cat = Store.findCategory(r.categoryId) || FALLBACK;
  return {
    id: r.id,
    icon: cat.icon,
    name: cat.name,
    note: r.note || '',
    amountText: U.fmtSigned(r.amount, r.type),
    cls: r.type,
    bg: U.tint(cat.color)
  };
}

function recordsVM(list) {
  return (list || []).map(recordVM);
}

// 分类格子视图模型
function categoryVM(c, selectedId) {
  return {
    id: c.id,
    icon: c.icon,
    name: c.name,
    bg: U.tint(c.color),
    selected: c.id === selectedId
  };
}

module.exports = {
  FALLBACK: FALLBACK,
  recordVM: recordVM,
  recordsVM: recordsVM,
  categoryVM: categoryVM
};
