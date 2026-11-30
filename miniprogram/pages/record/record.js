const Store = require('../../utils/store.js');
const U = require('../../utils/util.js');

Page({
  data: {
    statusBar: 20,
    menuRight: 96,
    found: false,
    icon: '',
    bg: '',
    name: '',
    amountText: '',
    cls: 'expense',
    note: '',
    dateText: '',
    id: ''
  },

  onLoad(options) {
    const app = getApp();
    this.setData({
      statusBar: app.globalData.statusBarHeight || 20,
      menuRight: app.globalData.menuRight || 96,
      id: (options && options.id) || ''
    });
    this.refresh();
  },

  refresh() {
    const r = Store.getRecord(this.data.id);
    if (!r) {
      this.setData({ found: false });
      return;
    }
    const cat = Store.findCategory(r.categoryId) || { name: '其他', icon: '📦', color: '#78909C' };
    this.setData({
      found: true,
      icon: cat.icon,
      bg: U.tint(cat.color),
      name: cat.name,
      amountText: U.fmtSigned(r.amount, r.type),
      cls: r.type,
      note: r.note || '',
      dateText: U.dayLabel(r.date) + ' ' + U.weekdayCN(r.date)
    });
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  },

  edit() {
    getApp().globalData.editId = this.data.id;
    wx.switchTab({ url: '/pages/add/add' });
  },

  remove() {
    const id = this.data.id;
    wx.showModal({
      title: '删除这条记录？',
      content: '删除后无法恢复。',
      confirmText: '删除',
      confirmColor: '#EF5350',
      success: (res) => {
        if (!res.confirm) return;
        Store.deleteRecord(id);
        wx.showToast({ title: '已删除', icon: 'success' });
        setTimeout(function () {
          wx.navigateBack({ delta: 1 });
        }, 500);
      }
    });
  }
});
