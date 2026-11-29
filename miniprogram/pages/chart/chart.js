const Store = require('../../utils/store.js');
const U = require('../../utils/util.js');
const Charts = require('../../utils/charts.js');

Page({
  data: {
    statusBar: 20,
    viewMonth: '',
    monthLabel: '',
    // 预算
    budgetShow: false,
    budgetUsedText: '0.00',
    budgetTotalText: '0.00',
    budgetPct: 0,
    budgetOver: false,
    budgetTip: '',
    // 折线图
    lineMode: 'net',
    lineTipFilled: false,
    tipDate: '',
    tipNet: '',
    tipNetCls: 'inc',
    tipInc: '',
    tipExp: '',
    tipClamp: '',
    clampHint: '',
    // 结余卡
    balanceText: '¥0.00',
    balanceCls: 'inc',
    balanceIncome: '0.00',
    balanceExpense: '0.00',
    balanceRate: '',
    // 分类占比
    chartType: 'expense',
    centerLabel: '本月支出',
    centerValue: '0.00',
    legend: [],
    legendEmpty: '本月还没有支出记录',
    // 近 6 个月
    bars: []
  },

  lineData: [],
  lineGeom: null,
  lineCanvas: null,
  donutCanvas: null,
  touchStartX: 0,
  touchMoved: false,

  onLoad() {
    const app = getApp();
    this.setData({
      statusBar: app.globalData.statusBarHeight || 20,
      viewMonth: U.currentMonth()
    });
  },

  onShow() {
    Store.load();
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 });
    }
    this.refresh();
  },

  // ---------- 数据 ----------
  monthLineData(ym) {
    const parts = ym.split('-').map(Number);
    const days = new Date(parts[0], parts[1], 0).getDate();
    const daily = Store.dailyTotalsInMonth(ym);
    const data = [];
    for (let d = 1; d <= days; d++) {
      const dateStr = ym + '-' + U.pad2(d);
      const t = daily[dateStr] || { expense: 0, income: 0 };
      data.push({ label: String(d), date: dateStr, exp: t.expense, inc: t.income });
    }
    return data;
  },

  categoryBreakdown(ym, type) {
    const map = {};
    Store.recordsInMonth(ym).forEach(function (r) {
      if (r.type !== type) return;
      map[r.categoryId] = (map[r.categoryId] || 0) + r.amount;
    });
    return Object.keys(map)
      .map(function (id) {
        const cat = Store.findCategory(id) || { name: '其他', icon: '📦', color: '#78909C' };
        return { id: id, name: cat.name, icon: cat.icon, color: cat.color, value: map[id] };
      })
      .sort(function (a, b) { return b.value - a.value; });
  },

  refresh() {
    const ym = this.data.viewMonth;
    const sum = Store.summary(ym);
    const settings = Store.getSettings();

    // 预算
    let budget = { show: false, usedText: '', totalText: '', pct: 0, over: false, tip: '' };
    if (settings.budget > 0) {
      const pct = Math.round((sum.expense / settings.budget) * 100);
      const over = sum.expense > settings.budget;
      const remain = settings.budget - sum.expense;
      budget = {
        show: true,
        usedText: U.fmtMoney(sum.expense),
        totalText: U.fmtMoney(settings.budget),
        pct: Math.min(pct, 100),
        over: over,
        tip: over
          ? '已超支 ¥' + U.fmtMoney(sum.expense - settings.budget) + '，小账本提醒你省着点花~'
          : (remain > 0 ? '还可花 ¥' + U.fmtMoney(remain) : '预算刚刚好，继续保持~')
      };
    }

    // 折线图数据 + 默认高亮今天
    const lineData = this.monthLineData(ym);
    this.lineData = lineData;
    let hi = lineData.length ? lineData.length - 1 : 0;
    const todayIdx = lineData.findIndex(function (d) { return d.date === U.today(); });
    if (todayIdx >= 0) hi = todayIdx;
    this.highlight = hi;

    const scale = Charts.lineScale(lineData, this.data.lineMode);
    const bits = [];
    if (scale.upCount) bits.push(scale.upCount + ' 天偏高');
    if (scale.downCount) bits.push(scale.downCount + ' 天偏低');
    const clampHint = scale.count > 0
      ? (scale.upCount ? '▲' : '▼') + ' 已压缩 ' + bits.join('、') + '的金额，点按可看真实数字'
      : '';

    // 分类占比
    const type = this.data.chartType;
    const items = this.categoryBreakdown(ym, type);
    const total = type === 'expense' ? sum.expense : sum.income;
    const legend = items.map(function (it) {
      return {
        id: it.id,
        icon: it.icon,
        name: it.name,
        color: it.color,
        pct: (total > 0 ? Math.round((it.value / total) * 100) : 0) + '%',
        value: '¥' + U.fmtMoney(it.value)
      };
    });

    // 近 6 个月趋势
    const months = U.lastNMonths(6, ym);
    const trend = months.map(function (m) { return Store.summary(m); });
    let maxVal = 1;
    trend.forEach(function (t) { maxVal = Math.max(maxVal, t.expense, t.income); });
    const bars = trend.map(function (t, i) {
      return {
        month: parseInt(months[i].slice(5), 10) + '月',
        expH: Math.round((t.expense / maxVal) * 100),
        incH: Math.round((t.income / maxVal) * 100)
      };
    });

    const rate = sum.income > 0 ? Math.round((sum.balance / sum.income) * 100) : null;

    this.setData({
      monthLabel: U.monthLabel(ym),
      budgetShow: budget.show,
      budgetUsedText: budget.usedText,
      budgetTotalText: budget.totalText,
      budgetPct: budget.pct,
      budgetOver: budget.over,
      budgetTip: budget.tip,
      clampHint: clampHint,
      balanceText: U.moneySigned(sum.balance),
      balanceCls: sum.balance >= 0 ? 'inc' : 'exp',
      balanceIncome: U.fmtMoney(sum.income),
      balanceExpense: U.fmtMoney(sum.expense),
      balanceRate: rate === null ? '' : rate + '%',
      centerLabel: type === 'expense' ? '本月支出' : '本月收入',
      centerValue: U.fmtMoney(total),
      legend: legend,
      legendEmpty: '本月还没有' + (type === 'expense' ? '支出' : '收入') + '记录',
      bars: bars,
      lineTipFilled: lineData.length > 0
    }, () => {
      this.updateTip();
      this.ensureLineCanvas(() => this.drawLine());
      this.ensureDonutCanvas();
    });
  },

  updateTip() {
    const d = this.lineData[this.highlight];
    if (!d) {
      this.setData({ lineTipFilled: false });
      return;
    }
    const mode = this.data.lineMode;
    const scale = Charts.lineScale(this.lineData, mode);
    const v = Charts.lineVal(d, mode);
    const clamped = v > scale.top || v < scale.bottom;
    const net = d.inc - d.exp;
    this.setData({
      lineTipFilled: true,
      tipDate: U.dayLabel(d.date) + ' ' + U.weekdayCN(d.date),
      tipNet: U.moneySigned(net),
      tipNetCls: net >= 0 ? 'inc' : 'exp',
      tipInc: U.fmtMoney(d.inc),
      tipExp: U.fmtMoney(d.exp),
      tipClamp: clamped ? (v > scale.top ? '▲' : '▼') + ' 图中已压平' : ''
    });
  },

  // ---------- Canvas ----------
  ensureLineCanvas(cb) {
    if (this.lineCanvas) {
      cb();
      return;
    }
    Charts.setupCanvas(this, '#lineCanvas').then((c) => {
      this.lineCanvas = c;
      if (cb) cb();
    });
  },

  ensureDonutCanvas() {
    if (this.donutCanvas) {
      this.drawDonut();
      return;
    }
    Charts.setupCanvas(this, '#donutCanvas').then((c) => {
      this.donutCanvas = c;
      this.drawDonut();
    });
  },

  drawLine() {
    const c = this.lineCanvas;
    if (!c || !this.lineData.length) return;
    this.lineGeom = Charts.drawLine(c.ctx, c.width, c.height, this.lineData, this.data.lineMode, this.highlight);
  },

  drawDonut() {
    const c = this.donutCanvas;
    if (!c) return;
    const type = this.data.chartType;
    const sum = Store.summary(this.data.viewMonth);
    const total = type === 'expense' ? sum.expense : sum.income;
    const items = this.categoryBreakdown(this.data.viewMonth, type);
    Charts.drawDonut(c.ctx, c.width, c.height, items, total);
  },

  // ---------- 交互 ----------
  switchMonth(e) {
    const delta = parseInt(e.currentTarget.dataset.delta, 10);
    this.setData({ viewMonth: U.addMonths(this.data.viewMonth, delta) });
    this.refresh();
  },

  switchLineMode(e) {
    const mode = e.currentTarget.dataset.mode;
    if (mode === this.data.lineMode) return;
    this.setData({ lineMode: mode }, () => {
      this.updateTip();
      this.drawLine();
    });
  },

  switchChartType(e) {
    const type = e.currentTarget.dataset.type;
    if (type === this.data.chartType) return;
    this.setData({ chartType: type });
    this.refresh();
  },

  onLineStart(e) {
    const t = e.touches && e.touches[0];
    if (!t) return;
    this.touchStartX = t.x;
    this.touchMoved = false;
    this.pickIndex(t.x);
  },

  onLineMove(e) {
    const t = e.touches && e.touches[0];
    if (!t) return;
    if (Math.abs(t.x - this.touchStartX) > 6) this.touchMoved = true;
    this.pickIndex(t.x);
  },

  onLineEnd() {
    if (this.touchMoved) return;
    const d = this.lineData[this.highlight];
    if (!d) return;
    getApp().globalData.jumpDate = d.date;
    wx.switchTab({ url: '/pages/detail/detail' });
  },

  pickIndex(x) {
    if (!this.lineGeom) return;
    const i = this.lineGeom.idxAt(x);
    if (i === this.highlight) return;
    this.highlight = i;
    this.updateTip();
    this.drawLine();
  }
});
