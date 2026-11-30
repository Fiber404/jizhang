const Store = require('../../utils/store.js');
const U = require('../../utils/util.js');

Page({
  data: {
    statusBar: 20,
    menuRight: 96,
    type: 'expense',
    typeLabel: '支出',
    list: []
  },

  onLoad(options) {
    const app = getApp();
    const type = (options && options.type) === 'income' ? 'income' : 'expense';
    this.setData({
      statusBar: app.globalData.statusBarHeight || 20,
      menuRight: app.globalData.menuRight || 96,
      type: type,
      typeLabel: type === 'income' ? '收入' : '支出'
    });
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const cats = Store.getCategories(this.data.type);
    const list = cats.map(function (c, i) {
      return {
        id: c.id,
        icon: c.icon || '📦',
        name: c.name,
        bg: U.tint(c.color || '#78909C'),
        custom: Store.isCustomCategory(c.id),
        first: i === 0,
        last: i === cats.length - 1
      };
    });
    this.setData({ list: list });
  },

  switchType(e) {
    const type = e.currentTarget.dataset.type;
    if (type === this.data.type) return;
    this.setData({ type: type, typeLabel: type === 'income' ? '收入' : '支出' }, () => this.refresh());
  },

  move(e) {
    const ds = e.currentTarget.dataset;
    Store.moveCategory(this.data.type, ds.id, ds.dir === 'up' ? -1 : 1);
    this.refresh();
  },

  remove(e) {
    const ds = e.currentTarget.dataset;
    const that = this;
    wx.showModal({
      title: '删除分类',
      content: '删除「' + ds.name + '」后，已使用该分类的账单会显示为「其他」，确定删除？',
      confirmText: '删除',
      confirmColor: '#EF5350',
      success: function (res) {
        if (!res.confirm) return;
        Store.deleteCustomCategory(ds.id);
        that.refresh();
        wx.showToast({ title: '已删除', icon: 'success' });
      }
    });
  },

  addNew() {
    wx.navigateTo({ url: '/pages/newcat/newcat?type=' + this.data.type });
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  }
});
