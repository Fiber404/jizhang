const Store = require('../../utils/store.js');
const U = require('../../utils/util.js');

Page({
  data: {
    statusBar: 20,
    menuRight: 96,
    budgetText: '未设置',
    version: '3.0',
    recordCount: 0
  },

  onLoad() {
    const app = getApp();
    this.setData({
      statusBar: app.globalData.statusBarHeight || 20,
      menuRight: app.globalData.menuRight || 96,
      version: app.globalData.version || '3.0'
    });
  },

  onShow() {
    Store.load();
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 4 });
    }
    const s = Store.getSettings();
    this.setData({
      budgetText: s.budget > 0 ? '¥' + U.fmtMoney(s.budget) : '未设置',
      recordCount: Store.getRecords().length
    });
  },

  goCategory() {
    wx.navigateTo({ url: '/pages/category/category?type=expense' });
  },

  goBudget() {
    const s = Store.getSettings();
    const cur = s.budget > 0 ? String(s.budget / 100) : '';
    wx.showModal({
      title: '每月预算',
      editable: true,
      placeholderText: '输入每月支出预算（元）',
      content: cur,
      confirmText: '保存',
      success: (res) => {
        if (!res.confirm) return;
        const val = parseFloat(res.content);
        if (isNaN(val) || val < 0) {
          wx.showToast({ title: '请输入有效金额', icon: 'none' });
          return;
        }
        Store.setSettings({ budget: Math.round(val * 100) });
        wx.showToast({ title: '预算已保存', icon: 'success' });
        this.onShow();
      }
    });
  },

  exportData() {
    const json = Store.exportJSON();
    const date = U.today().replace(/-/g, '');
    wx.setClipboardData({
      data: json,
      success: () => {
        wx.showModal({
          title: '已复制备份内容',
          content: '备份 JSON（' + Store.getRecords().length + ' 条记录，' + date + '）已复制到剪贴板，粘贴到笔记或发给自己保存即可。',
          showCancel: false,
          confirmText: '知道了'
        });
      },
      fail: () => {
        wx.showToast({ title: '复制失败', icon: 'none' });
      }
    });
  },

  goBackup() {
    wx.navigateTo({ url: '/pages/backup/backup' });
  },

  clearAll() {
    wx.showModal({
      title: '清空全部数据？',
      content: '所有记账记录和设置都将被删除，且无法恢复。',
      confirmText: '清空',
      confirmColor: '#EF5350',
      success: (res) => {
        if (!res.confirm) return;
        Store.clearAll();
        wx.showToast({ title: '已清空', icon: 'success' });
        this.onShow();
      }
    });
  }
});
