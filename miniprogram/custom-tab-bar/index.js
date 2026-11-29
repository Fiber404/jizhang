/* 自定义 tabBar：5 个页签，中间「记一笔」凸起圆钮 */
Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/today/today', text: '今日', icon: '☀️' },
      { pagePath: '/pages/detail/detail', text: '明细', icon: '📅' },
      { pagePath: '/pages/add/add', text: '记一笔', icon: '＋', center: true },
      { pagePath: '/pages/chart/chart', text: '图表', icon: '📈' },
      { pagePath: '/pages/mine/mine', text: '我的', icon: '👤' }
    ]
  },

  methods: {
    onTap(e) {
      const index = e.currentTarget.dataset.index;
      const item = this.data.list[index];
      if (!item) return;
      if (index === this.data.selected) return;
      wx.switchTab({
        url: item.pagePath,
        success: () => {
          this.setData({ selected: index });
        }
      });
    }
  }
});
