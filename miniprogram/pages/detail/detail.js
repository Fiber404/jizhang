const Store = require('../../utils/store.js');
const U = require('../../utils/util.js');
const V = require('../../utils/view.js');

Page({
  data: {
    statusBar: 20,
    menuRight: 96,
    viewMonth: '',
    monthLabel: '',
    weekLabels: ['一', '二', '三', '四', '五', '六', '日'],
    cells: [],
    selectedDate: '',
    selTitle: '',
    selRecords: []
  },

  onLoad() {
    const app = getApp();
    this.setData({
      statusBar: app.globalData.statusBarHeight || 20,
      menuRight: app.globalData.menuRight || 96,
      viewMonth: U.currentMonth(),
      selectedDate: U.today()
    });
  },

  onShow() {
    Store.load();
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    // 从图表页点击某天跳进来时会带上 selectedDate
    const app = getApp();
    if (app.globalData.jumpDate) {
      const d = app.globalData.jumpDate;
      app.globalData.jumpDate = '';
      this.setData({ selectedDate: d, viewMonth: String(d).slice(0, 7) });
    }
    this.refresh();
  },

  refresh() {
    const ym = this.data.viewMonth;
    const daily = Store.dailyTotalsInMonth(ym);
    const today = U.today();
    const parts = ym.split('-').map(Number);
    const first = new Date(parts[0], parts[1] - 1, 1);
    const startWeekday = (first.getDay() + 6) % 7; // 周一为一周第一天
    const days = new Date(parts[0], parts[1], 0).getDate();

    let selDate = this.data.selectedDate;
    if (!selDate || selDate.slice(0, 7) !== ym) selDate = today.slice(0, 7) === ym ? today : ym + '-01';

    const cells = [];
    for (let i = 0; i < startWeekday; i++) cells.push({ key: 'e' + i, empty: true });
    for (let d = 1; d <= days; d++) {
      const dateStr = ym + '-' + U.pad2(d);
      const t = daily[dateStr] || { expense: 0, income: 0 };
      cells.push({
        key: dateStr,
        empty: false,
        day: d,
        date: dateStr,
        isToday: dateStr === today,
        selected: dateStr === selDate,
        expText: t.expense > 0 ? U.compact(t.expense) : '',
        incText: t.income > 0 ? U.compact(t.income) : ''
      });
    }

    const selSum = Store.dailyTotal(selDate);
    const selRecords = Store.recordsOnDate(selDate);

    this.setData({
      monthLabel: U.monthLabel(ym),
      cells: cells,
      selectedDate: selDate,
      selTitle: U.dayLabel(selDate) + ' ' + U.weekdayCN(selDate) +
        ' · 支出 ¥' + U.fmtMoney(selSum.expense) +
        ' · 收入 ¥' + U.fmtMoney(selSum.income),
      selRecords: V.recordsVM(selRecords)
    });
  },

  shiftMonth(e) {
    const delta = parseInt(e.currentTarget.dataset.delta, 10);
    this.setData({ viewMonth: U.addMonths(this.data.viewMonth, delta) });
    this.refresh();
  },

  pickDay(e) {
    const date = e.currentTarget.dataset.date;
    if (!date) return;
    this.setData({ selectedDate: date });
    this.refresh();
  },

  addForDate() {
    const app = getApp();
    app.globalData.addDate = this.data.selectedDate;
    wx.switchTab({ url: '/pages/add/add' });
  },

  openRecord(e) {
    wx.navigateTo({ url: '/pages/record/record?id=' + e.currentTarget.dataset.id });
  }
});
