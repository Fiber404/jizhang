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
    const n = Store.getRecords().length;
    wx.setClipboardData({
      data: json,
      success: () => {
        // 系统自带“内容已复制”提示，等它消失再弹说明，避免两层提示叠在一起
        setTimeout(() => {
          wx.showModal({
            title: '备份已复制',
            content: n + ' 条记录已复制到剪贴板。粘贴到备忘录、微信收藏或发给自己即可保存；需要恢复时，在「导入数据」点「从剪贴板导入」即可。',
            showCancel: false,
            confirmText: '知道了'
          });
        }, 1200);
      },
      fail: () => {
        // 万一复制被系统限制，退回手动复制页
        wx.navigateTo({ url: '/pages/backup/backup?mode=export' });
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
