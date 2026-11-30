/* 小程序数据层 / 图表算法 的 Node 端逻辑测试（mock 掉 wx 存储 API） */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// ---- mock wx ----
const memory = new Map();
globalThis.wx = {
  getStorageSync: (k) => (memory.has(k) ? memory.get(k) : ''),
  setStorageSync: (k, v) => memory.set(k, v),
  getWindowInfo: () => ({ pixelRatio: 2, screenWidth: 375, safeArea: { bottom: 780 } }),
  showToast: () => {},
  showModal: () => {}
};

const Store = require('../miniprogram/utils/store.js');
const U = require('../miniprogram/utils/util.js');
const Charts = require('../miniprogram/utils/charts.js');

let pass = 0;
const fails = [];
function check(name, cond, extra) {
  if (cond) pass++;
  else fails.push(name + (extra ? ' => ' + JSON.stringify(extra) : ''));
}
function eq(name, actual, expected) {
  check(name, JSON.stringify(actual) === JSON.stringify(expected), { actual, expected });
}

// 1. 空库
Store.load();
eq('初始记录为空', Store.getRecords().length, 0);
eq('默认支出分类数', Store.getCategories('expense').length, 18);
eq('默认收入分类数', Store.getCategories('income').length, 8);

// 2. 记账
const today = U.today();
const ym = today.slice(0, 7);
Store.addRecord({ id: U.uid(), type: 'expense', amount: 1250, categoryId: 'food', note: '午饭', date: today, createdAt: Date.now() });
Store.addRecord({ id: U.uid(), type: 'expense', amount: 500, categoryId: 'transport', note: '', date: today, createdAt: Date.now() });
Store.addRecord({ id: U.uid(), type: 'income', amount: 1500000, categoryId: 'salary', note: '工资', date: ym + '-15', createdAt: Date.now() });

eq('记录总数', Store.getRecords().length, 3);
const sum = Store.summary(ym);
eq('本月支出合计(分)', sum.expense, 1750);
eq('本月收入合计(分)', sum.income, 1500000);
eq('本月结余(分)', sum.balance, 1500000 - 1750);
eq('今日支出', Store.dailyTotal(today).expense, 1750);
eq('今日记录数', Store.recordsOnDate(today).length, 2);

// 3. 自定义分类
const cid = Store.addCustomCategory('expense', '奶茶', '🧋', '#EC407A');
check('自定义分类已加入', Store.getCategories('expense').some((c) => c.id === cid));
check('isCustomCategory 命中', Store.isCustomCategory(cid) === true);
check('findCategory 命中自定义', Store.findCategory(cid).name === '奶茶');
// 顺序：新加的分类会排在 categoryOrder 里，因而出现在最前面；这里测「下移一位」
const listBefore = Store.getCategories('expense').map((c) => c.id);
const idxBefore = listBefore.indexOf(cid);
Store.moveCategory('expense', cid, 1);
const idxAfter = Store.getCategories('expense').map((c) => c.id).indexOf(cid);
eq('下移一位', idxAfter, idxBefore + 1);
Store.deleteCustomCategory(cid);
check('删除后不再存在', !Store.getCategories('expense').some((c) => c.id === cid));

// 4. 预算 + 设置持久化
Store.setSettings({ budget: 500000 });
eq('预算已保存', Store.getSettings().budget, 500000);
Store.load();
eq('重新 load 后预算还在', Store.getSettings().budget, 500000);

// 5. 图表缩放：工资日被压平，日常起伏能铺满
const days = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5)), 0).getDate();
const lineData = [];
for (let d = 1; d <= days; d++) {
  const date = ym + '-' + U.pad2(d);
  if (d === 15) lineData.push({ label: String(d), date, exp: 0, inc: 1500000 });
  else if (d === 6) lineData.push({ label: String(d), date, exp: 0, inc: 2000 });
  else if (d === 22) lineData.push({ label: String(d), date, exp: 0, inc: 1500 });
  else if (d === 27) lineData.push({ label: String(d), date, exp: 500000, inc: 0 });
  else lineData.push({ label: String(d), date, exp: (d % 7 + 1) * 1000, inc: 0 });
}
const netScale = Charts.lineScale(lineData, 'net');
check('net 识别出 1 天偏高', netScale.upCount === 1, netScale);
check('net 识别出 1 天偏低', netScale.downCount === 1, netScale);
check('net 坐标顶部远小于工资日金额', netScale.top < 1500000 / 2, netScale.top);
check('net 坐标包含 0', netScale.top >= 0 && netScale.bottom <= 0, netScale);

const incScale = Charts.lineScale(lineData, 'income');
check('income 只压平工资日', incScale.upCount === 1 && incScale.downCount === 0, incScale);
check('income 顶部远小于 15000 元', incScale.top < 750000, incScale.top);

const expScale = Charts.lineScale(lineData, 'expense');
check('expense 只压平 5000 元那天', expScale.upCount === 1 && expScale.downCount === 0, expScale);

// 三种模式几何各不相同（对应「切换失效」回归）
const g1 = Charts.lineGeometry(320, 160, lineData, 'net');
const g2 = Charts.lineGeometry(320, 160, lineData, 'income');
const g3 = Charts.lineGeometry(320, 160, lineData, 'expense');
const py1 = lineData.map((d, i) => Math.round(g1.yOf(g1.plot(Charts.lineVal(d, 'net')))));
const py2 = lineData.map((d, i) => Math.round(g2.yOf(g2.plot(Charts.lineVal(d, 'income')))));
const py3 = lineData.map((d, i) => Math.round(g3.yOf(g3.plot(Charts.lineVal(d, 'expense')))));
check('net / income / expense 折线不完全相同', JSON.stringify(py1) !== JSON.stringify(py2) && JSON.stringify(py2) !== JSON.stringify(py3));
check('折线点均在画布内', py1.every((y) => y >= 0 && y <= 160) && py3.every((y) => y >= 0 && y <= 160));
eq('idxAt 边界钳制(左)', g1.idxAt(-100), 0);
eq('idxAt 边界钳制(右)', g1.idxAt(9999), lineData.length - 1);

// 6. 导出 / 导入
const json = Store.exportJSON();
const parsed = JSON.parse(json);
eq('导出记录数', parsed.records.length, 3);
Store.clearAll();
eq('清空后为 0', Store.getRecords().length, 0);
Store.replaceAll(parsed);
eq('导入后恢复 3 条', Store.getRecords().length, 3);
eq('导入后预算恢复', Store.getSettings().budget, 500000);

// 7. 环形图画法（conic-gradient，替代 canvas）
eq(
  'donutGradient 两段',
  Charts.donutGradient([{ value: 3000, color: '#52B9E8' }, { value: 7000, color: '#EF5350' }], 10000),
  'conic-gradient(#52B9E8 0.00% 30.00%, #EF5350 30.00% 100.00%)'
);
eq('donutGradient 空数据兜底', Charts.donutGradient([], 0), '#EDF0F8');
eq('donutGradient 全零兜底', Charts.donutGradient([{ value: 0, color: '#52B9E8' }], 0), '#EDF0F8');

// 8. 金额工具
eq('strToCents 12.5', U.strToCents('12.5'), 1250);
eq('strToCents 0.07', U.strToCents('0.07'), 7);
eq('strToCents 空串', U.strToCents(''), 0);
eq('fmtMoney 1250', U.fmtMoney(1250), '12.50');
eq('moneySigned 负', U.moneySigned(-350), '-¥3.50');
eq('fmtSigned 收入', U.fmtSigned(500, 'income'), '+¥5.00');

console.log(`通过 ${pass} 项`);
if (fails.length) {
  console.log('失败 ' + fails.length + ' 项:');
  for (const f of fails) console.log(' - ' + f);
  process.exitCode = 1;
} else {
  console.log('全部通过 ✓');
}
