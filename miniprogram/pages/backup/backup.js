const Store = require('../../utils/store.js');

Page({
  data: {
    statusBar: 20,
    menuRight: 96,
    text: '',
    count: 0
  },

  onLoad() {
    const app = getApp();
    this.setData({ statusBar: app.globalData.statusBarHeight || 20, menuRight: app.globalData.menuRight || 96 });
  },

  onShow() {
    this.setData({ count: Store.getRecords().length });
  },

  onInput(e) {
    this.setData({ text: e.detail.value });
  },

  pasteCurrent() {
    const json = Store.exportJSON();
    this.setData({ text: json });
    wx.showToast({ title: '已填入当前数据', icon: 'none' });
  },

  importData() {
    const raw = (this.data.text || '').trim();
    if (!raw) {
      wx.showToast({ title: '请先粘贴备份内容', icon: 'none' });
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      wx.showModal({ title: '格式错误', content: '粘贴的内容不是有效的 JSON，请检查后重试。', showCancel: false });
      return;
    }
    if (!parsed || !Array.isArray(parsed.records)) {
      wx.showModal({ title: '格式错误', content: '备份内容缺少 records 字段，无法导入。', showCancel: false });
      return;
    }
    const that = this;
    wx.showModal({
      title: '确认导入？',
      content: '将导入 ' + parsed.records.length + ' 条记录，当前的 ' + Store.getRecords().length + ' 条记录会被覆盖。',
      confirmText: '导入',
      success: function (res) {
        if (!res.confirm) return;
        Store.replaceAll(parsed);
        that.setData({ text: '', count: Store.getRecords().length });
        wx.showToast({ title: '导入成功', icon: 'success' });
      }
    });
  },

  clearInput() {
    this.setData({ text: '' });
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  }
});
