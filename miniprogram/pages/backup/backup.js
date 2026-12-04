const Store = require('../../utils/store.js');

Page({
  data: {
    statusBar: 20,
    menuRight: 96,
    mode: 'import',
    text: '',
    count: 0
  },

  onLoad(options) {
    const app = getApp();
    const mode = options && options.mode === 'export' ? 'export' : 'import';
    this.setData({
      statusBar: app.globalData.statusBarHeight || 20,
      menuRight: app.globalData.menuRight || 96,
      mode: mode
    });
    if (mode === 'export') {
      // 导出模式：直接把备份 JSON 展示出来，用户长按全选复制（不调用剪贴板接口）
      this.setData({ text: Store.exportJSON(), count: Store.getRecords().length });
    }
  },

  onShow() {
    this.setData({ count: Store.getRecords().length });
  },

  onInput(e) {
    this.setData({ text: e.detail.value });
  },

  // 一键：读取剪贴板里的备份内容并直接导入
  pasteFromClipboard() {
    const that = this;
    wx.getClipboardData({
      success: function (res) {
        const txt = (res.data || '').trim();
        if (!txt) {
          wx.showToast({ title: '剪贴板是空的', icon: 'none' });
          return;
        }
        that.setData({ text: txt });
        that.importData();
      },
      fail: function () {
        wx.showToast({ title: '读取剪贴板失败', icon: 'none' });
      }
    });
  },

  // 一键：把当前账目复制到剪贴板（导出页用）
  copyOut() {
    wx.setClipboardData({
      data: Store.exportJSON(),
      success: function () {
        wx.showModal({
          title: '备份已复制',
          content: '粘贴到备忘录、微信收藏或发给自己即可保存。',
          showCancel: false,
          confirmText: '知道了'
        });
      }
    });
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
