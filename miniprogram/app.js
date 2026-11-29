const Store = require('./utils/store.js');

App({
  onLaunch() {
    Store.load();
    let safeBottom = 0;
    let statusBarHeight = 20;
    try {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const safeArea = info.safeArea;
      if (safeArea && info.screenHeight) {
        safeBottom = Math.max(0, info.screenHeight - safeArea.bottom);
      }
      if (info.statusBarHeight) statusBarHeight = info.statusBarHeight;
    } catch (e) {
      safeBottom = 0;
    }
    this.globalData.safeBottom = safeBottom;
    this.globalData.statusBarHeight = statusBarHeight;
  },

  globalData: {
    safeBottom: 0,
    statusBarHeight: 20,
    version: '3.0',
    appName: '金币记账本',
    tip: '小账本陪你一起记账~'
  }
});
