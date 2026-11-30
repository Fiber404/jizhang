const Store = require('../../utils/store.js');
const U = require('../../utils/util.js');
const V = require('../../utils/view.js');

const TIPS = [
  '今天还没有记录，小账本在等你~',
  '记下一笔，离小目标更进一步 ✨',
  '小账本提醒你：好好记账哦~',
  '省下的钱，攒成小金库~'
];

Page({
  data: {
    statusBar: 20,
    menuRight: 96,
    tabIndex: 0,
    dateLabel: '',
    weekday: '',
    expenseText: '0.00',
    incomeText: '0.00',
    balanceText: '¥0.00',
    records: [],
    tip: TIPS[0]
  },

  onLoad() {
    const app = getApp();
    this.setData({
      statusBar: app.globalData.statusBarHeight || 20,
      menuRight: app.globalData.menuRight || 96,
      tip: TIPS[Math.floor(Math.random() * TIPS.length)]
    });
  },

  onShow() {
    Store.load();
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    this.refresh();
  },

  refresh() {
    const today = U.today();
    const sum = Store.dailyTotal(today);
    const records = Store.recordsOnDate(today);
    this.setData({
      dateLabel: U.dayLabel(today),
      weekday: U.weekdayCN(today),
      expenseText: U.fmtMoney(sum.expense),
      incomeText: U.fmtMoney(sum.income),
      balanceText: U.moneySigned(sum.income - sum.expense),
      records: V.recordsVM(records)
    });
  },

  goAdd() {
    wx.switchTab({ url: '/pages/add/add' });
  },

  openRecord(e) {
    wx.navigateTo({ url: '/pages/record/record?id=' + e.currentTarget.dataset.id });
  }
});
