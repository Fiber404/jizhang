const Store = require('../../utils/store.js');

Page({
  data: {
    statusBar: 20,
    menuRight: 96,
    type: 'expense',
    typeLabel: '支出',
    name: '',
    icon: '🧋',
    color: '#4D6BFE',
    icons: [],
    colors: [],
    canSave: false
  },

  onLoad(options) {
    const app = getApp();
    const type = (options && options.type) === 'income' ? 'income' : 'expense';
    this.setData({
      statusBar: app.globalData.statusBarHeight || 20,
      menuRight: app.globalData.menuRight || 96,
      type: type,
      typeLabel: type === 'income' ? '收入' : '支出',
      icons: Store.PRESET_ICONS,
      colors: Store.PRESET_COLORS
    });
  },

  onName(e) {
    const name = e.detail.value;
    this.setData({ name: name, canSave: name.trim().length > 0 });
  },

  pickIcon(e) {
    this.setData({ icon: e.currentTarget.dataset.icon });
  },

  pickColor(e) {
    this.setData({ color: e.currentTarget.dataset.color });
  },

  save() {
    const name = (this.data.name || '').trim();
    if (!name) {
      wx.showToast({ title: '请输入分类名称', icon: 'none' });
      return;
    }
    const dup = Store.getCategories(this.data.type).some(function (c) {
      return c.name === name;
    });
    if (dup) {
      wx.showToast({ title: '该分类已存在', icon: 'none' });
      return;
    }
    Store.addCustomCategory(this.data.type, name, this.data.icon, this.data.color);
    wx.showToast({ title: '已添加', icon: 'success' });
    setTimeout(function () {
      wx.navigateBack({ delta: 1 });
    }, 500);
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  }
});
