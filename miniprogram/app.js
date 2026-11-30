const Store = require('./utils/store.js');

App({
  onLaunch() {
    Store.load();
    let safeBottom = 0;
    let statusBarHeight = 20;
    let windowWidth = 375;
    let menuRight = 96;
    try {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const safeArea = info.safeArea;
      if (safeArea && info.screenHeight) {
        safeBottom = Math.max(0, info.screenHeight - safeArea.bottom);
      }
      if (info.statusBarHeight) statusBarHeight = info.statusBarHeight;
      if (info.windowWidth) windowWidth = info.windowWidth;
    } catch (e) {
      safeBottom = 0;
    }
    // 右上角胶囊按钮（... ⊙）会把自绘顶栏的右侧内容盖住，按胶囊位置留出右侧空白
    try {
      const m = wx.getMenuButtonBoundingClientRect();
      if (m && m.left > 0) {
        menuRight = Math.max(64, Math.ceil(windowWidth - m.left) + 8);
      }
    } catch (e) {
      menuRight = 96;
    }
    this.globalData.safeBottom = safeBottom;
    this.globalData.statusBarHeight = statusBarHeight;
    this.globalData.menuRight = menuRight;
  },

  globalData: {
    safeBottom: 0,
    statusBarHeight: 20,
    menuRight: 96,
    version: '3.0',
    appName: '金币记账本',
    tip: '小账本陪你一起记账~'
  }
});
