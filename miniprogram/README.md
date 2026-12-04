# 金币记账本 · 微信小程序版

把 Web / 安卓版的功能（今日、日历明细、记一笔、图表、分类管理、导出导入）移植成原生微信小程序，
**不需要任何后端**，数据存在 `wx.setStorageSync` 本机存储里。

## 一、导入微信开发者工具（3 步）

1. 打开 **微信开发者工具** → 左侧选「小程序」→ 点 **+（导入项目）**。
2. 「目录」选择**本文件夹**（`miniprogram`，里面能看到 `project.config.json`）。
3. 「AppID」这一栏已经预填好了你的 AppID **`wxffbbeca3b4f92d0c`**（写在 `project.config.json` 里），直接用即可；
   想临时给没权限的人看效果，可以改成「测试号」或 `touristappid`（游客模式，不能真机预览/上传）。

点「导入」后工具会自动编译（无 npm 依赖），直接就能看到「今日」页。

> 如果没有开发者工具：到 [微信官方下载页](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html) 下「稳定版 Stable Build」。

## 二、目录结构

```
miniprogram/
├── project.config.json     开发者工具项目配置（appid / miniprogramRoot / setting）
├── app.js                  全局：启动时读本地数据、取状态栏高度
├── app.json                页面注册 + 自定义 tabBar + 自定义导航栏
├── app.wxss                全局样式（配色变量、卡片、日历、列表等）
├── sitemap.json
├── custom-tab-bar/         自定义 tabBar：5 个页签，中间「记一笔」凸起圆钮
├── images/mascot.png       小账本吉祥物（420×439，65 KB）
├── utils/
│   ├── store.js            数据层：分类 + 记账 CRUD + 预算（wx.getStorageSync）
│   ├── util.js             金额（分）/ 日期 / 格式化工具
│   ├── charts.js           折线图、环形图的 Canvas 2D 绘制 + 极端值自适应缩放
│   └── view.js             把记录 / 分类转成 WXML 直接可用的视图模型
└── pages/
    ├── today/              今日：支出/收入/结余 + 今日账单
    ├── detail/             明细：月历 + 某天账单 + 补记
    ├── add/                记一笔：分类可滑动，键盘与保存固定在底部
    ├── chart/              图表：预算、收支走势、本月结余、分类占比、近 6 月
    ├── mine/               我的：分类管理、预算、导出/导入、清空
    ├── record/             单条账单详情（可编辑 / 删除）
    ├── category/           分类管理（排序、删除自定义分类）
    ├── newcat/             新增自定义分类（图标 + 颜色）
    └── backup/             导入数据（粘贴 JSON 恢复）
```

## 三、和 Web / 安卓版的对照

| 功能 | Web / 安卓版 | 小程序版 |
| --- | --- | --- |
| 本地存储 | `localStorage` `jingyu-chazhang-v1` | `wx.getStorageSync`，**同一个 key**，数据模型完全一致 |
| 页面切换 | 单页 5 tab | 5 个 tabBar 页 + 4 个二级页 |
| 图表 | SVG 折线 / 环形 | Canvas 2D（`type="2d"` + dpr 适配） |
| 导出数据 | 下载 `.json` 文件 | 一键复制到剪贴板（需在隐私指引声明「读取你的剪切板」） |
| 导入数据 | 选文件读取 | 粘贴 JSON 到「导入数据」页 |
| 预算设置 | 输入框 | `wx.showModal({ editable: true })` |

预算、极端值（工资日）自适应压平折线、三类折线切换、本月结余等逻辑都与 v3.0 一致。

## 四、打包成可导入的 zip

仓库根目录执行（或直接用现成的 `金币记账本-小程序.zip`）：

```bash
node tools/pack-miniprogram.mjs
```

会生成 `金币记账本-小程序.zip`，解压后把里面的 `金币记账本小程序` 文件夹按上面第一步导入即可。

## 五、自检

```bash
node tools/check-miniprogram.mjs      # JSON 合法 / 页面文件齐全 / WXML 标签闭合 / 图片引用 / 包体大小
node tools/check-bindings.mjs         # WXML 数据绑定 与 JS data/setKeys 是否对得上
```

两个脚本都不依赖任何 npm 包。

## 六、已知限制

- 小程序 AppID 已写成 `wxffbbeca3b4f92d0c`，导入后就是你的小程序项目；首次导入开发者工具需要你扫码登录该小程序的管理员/开发者微信。
- 没有云开发后端：数据只在本机，卸载小程序或清缓存会丢，建议定期用「导出数据」备份。
- 「导出数据」= 一键把备份内容复制到剪贴板（粘贴到备忘录/收藏即可），「导入数据」= 一键从剪贴板读取并恢复；因为用到 `wx.setClipboardData` / `wx.getClipboardData`，**必须在微信后台「用户隐私保护指引」里勾选并声明「读取你的剪切板」**（用途写“导出/导入本地账目备份，仅在你点击按钮时读取，不上传”），否则调用会返回 `fail api scope is not declared in the privacy agreement`，提审时也必须选「采集用户隐私」。
- 图表用的是 `canvas type="2d"`，需要基础库 **2.9.0+**；开发者工具默认基础库都满足。
