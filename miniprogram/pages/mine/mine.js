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
    // 不调用剪贴板接口：改为在「导出数据」页里展示 JSON，由用户长按自行复制
    wx.navigateTo({ url: '/pages/backup/backup?mode=export' });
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
