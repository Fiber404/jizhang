const Store = require('../../utils/store.js');
const U = require('../../utils/util.js');
const V = require('../../utils/view.js');

Page({
  data: {
    statusBar: 20,
    menuRight: 96,
    type: 'expense',
    cats: [],
    selectedCategory: '',
    amountStr: '',
    amountText: '0.00',
    note: '',
    date: '',
    editingId: '',
    keypad: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']
  },

  onLoad(options) {
    const app = getApp();
    this.setData({
      statusBar: app.globalData.statusBarHeight || 20,
      menuRight: app.globalData.menuRight || 96,
      date: U.today()
    });
    if (options && options.id) {
      const r = Store.getRecord(options.id);
      if (r) {
        this.setData({
          editingId: r.id,
          type: r.type,
          selectedCategory: r.categoryId,
          amountStr: this.centsToInput(r.amount),
          amountText: this.amountDisplay(r.amount, true),
          note: r.note || '',
          date: r.date
        });
      }
    }
    this.renderCats();
    wx.setNavigationBarTitle({ title: this.data.editingId ? '编辑记账' : '记一笔' });
  },

  onShow() {
    Store.load();
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
    const app = getApp();
    // 从「账单详情」页点「编辑」跳过来（tabBar 页无法带参数，用 globalData 传 id）
    if (app.globalData.editId) {
      const r = Store.getRecord(app.globalData.editId);
      app.globalData.editId = '';
      if (r) this.loadForEdit(r);
      return;
    }
    if (app.globalData.addDate) {
      this.setData({ date: app.globalData.addDate, editingId: '', amountStr: '', amountText: '0.00', note: '' });
      app.globalData.addDate = '';
    }
    if (this.data.editingId) {
      const r = Store.getRecord(this.data.editingId);
      if (!r) {
        // 记录已被删除，回到新增状态
        this.setData({ editingId: '', amountStr: '', amountText: '0.00', note: '', date: U.today() });
      }
    }
    this.renderCats();
  },

  loadForEdit(r) {
    this.setData({
      editingId: r.id,
      type: r.type,
      selectedCategory: r.categoryId,
      amountStr: this.centsToInput(r.amount),
      amountText: this.amountDisplay(r.amount, true),
      note: r.note || '',
      date: r.date
    }, () => this.renderCats());
  },

  renderCats() {
    const cats = Store.getCategories(this.data.type).map(function (c) {
      return V.categoryVM(c, this.data.selectedCategory);
    }, this);
    this.setData({ cats: cats });
  },

  // ---------- 表单 ----------
  switchType(e) {
    const type = e.currentTarget.dataset.type;
    if (type === this.data.type) return;
    this.setData({ type: type, selectedCategory: '' }, () => this.renderCats());
  },

  pickCategory(e) {
    this.setData({ selectedCategory: e.currentTarget.dataset.id }, () => this.renderCats());
  },

  onNote(e) {
    this.setData({ note: e.detail.value });
  },

  onDate(e) {
    this.setData({ date: e.detail.value });
  },

  openCatMgr() {
    wx.navigateTo({ url: '/pages/category/category?type=' + this.data.type });
  },

  // ---------- 数字键盘 ----------
  pressKey(e) {
    const key = e.currentTarget.dataset.key;
    let s = this.data.amountStr;
    if (key === 'back') {
      s = s.slice(0, -1);
    } else if (key === '.') {
      if (s.indexOf('.') === -1) s = s === '' ? '0.' : s + '.';
    } else {
      if (s === '0') s = key;
      else s += key;
      const dot = s.indexOf('.');
      if (dot !== -1 && s.length - dot - 1 > 2) s = s.slice(0, -1);
      if (s.replace('.', '').length > 10) s = s.slice(0, -1);
    }
    this.setData({ amountStr: s, amountText: this.amountDisplay(s) });
  },

  amountDisplay(value, isCents) {
    let s = value;
    if (isCents) {
      const cents = value;
      const yuan = Math.floor(cents / 100);
      const fen = cents % 100;
      s = fen === 0 ? String(yuan) : yuan + '.' + (fen < 10 ? '0' + fen : String(fen));
    }
    return s === '' ? '0.00' : String(s);
  },

  centsToInput(cents) {
    if (!cents) return '';
    const yuan = Math.floor(cents / 100);
    const fen = cents % 100;
    if (fen === 0) return String(yuan);
    const frac = (fen < 10 ? '0' + fen : String(fen)).replace(/0+$/, '');
    return yuan + '.' + frac;
  },

  // ---------- 保存 ----------
  save() {
    const cents = U.strToCents(this.data.amountStr);
    if (cents <= 0) {
      wx.showToast({ title: '请输入金额', icon: 'none' });
      return;
    }
    if (!this.data.selectedCategory) {
      wx.showToast({ title: '请选择一个分类', icon: 'none' });
      return;
    }
    const date = this.data.date || U.today();
    const payload = {
      type: this.data.type,
      amount: cents,
      categoryId: this.data.selectedCategory,
      note: (this.data.note || '').trim(),
      date: date
    };

    if (this.data.editingId) {
      Store.updateRecord(this.data.editingId, payload);
      wx.showToast({ title: '已更新', icon: 'success' });
    } else {
      payload.id = U.uid();
      payload.createdAt = Date.now();
      Store.addRecord(payload);
      wx.showToast({ title: '已记一笔', icon: 'success' });
    }

    const app = getApp();
    app.globalData.jumpDate = date;
    this.setData({
      editingId: '',
      amountStr: '',
      amountText: '0.00',
      note: '',
      date: U.today(),
      selectedCategory: ''
    });
    this.renderCats();

    setTimeout(function () {
      wx.switchTab({ url: '/pages/today/today' });
    }, 500);
  }
});
