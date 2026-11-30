/* 金币记账本 —— 图表：缩放算法 + Canvas 2D 绘制（移植自 Web 版 js/charts.js 的 SVG 实现） */
'use strict';

// 折线取值：net = 当日结余（收入-支出），income / expense = 当日收入 / 支出
function lineVal(d, mode) {
  if (mode === 'income') return d.inc;
  if (mode === 'expense') return d.exp;
  return d.inc - d.exp;
}

// 温和缩放：把「工资到账」这类远超平日的孤立极端值压到图顶 / 图底，
// 用剩下真实数据的最大值、最小值定坐标范围，让日常起伏铺满整张图。
function lineScale(data, mode) {
  const list = data || [];
  const vals = list.map(function (d) { return lineVal(d, mode); });
  const info = { vals: vals, top: 0, bottom: 0, upCount: 0, downCount: 0, count: 0, th: 0 };
  if (!vals.length) {
    info.top = 1;
    return info;
  }

  let top = Math.max.apply(null, vals);
  let bottom = Math.min.apply(null, vals);
  const mags = vals
    .map(function (v) { return Math.abs(v); })
    .filter(function (v) { return v > 0; })
    .sort(function (a, b) { return a - b; });

  if (mags.length >= 2) {
    const med = mags[Math.floor((mags.length - 1) / 2)];
    const th = med * 8; // 超过典型值 8 倍，才认定为孤立的极端值
    info.th = th;
    const ups = vals.filter(function (v) { return v > th; });
    const downs = vals.filter(function (v) { return v < -th; });
    if (ups.length || downs.length) {
      const normals = vals.filter(function (v) { return v <= th && v >= -th; });
      const nMax = Math.max(0, Math.max.apply(null, normals));
      const nMin = Math.min(0, Math.min.apply(null, normals));
      info.upCount = ups.length;
      info.downCount = downs.length;
      info.count = ups.length + downs.length;
      if (ups.length) top = nMax > 0 ? nMax * 1.15 : th * 0.5;
      if (downs.length) bottom = nMin < 0 ? nMin * 1.15 : -th * 0.5;
    }
  }
  info.top = Math.max(0, top);
  info.bottom = Math.min(0, bottom);
  if (info.top === info.bottom) info.top = info.bottom + 1;
  return info;
}

// 高亮点在折线图中的横向百分比
function lineHighlightPct(data, hi) {
  const n = (data || []).length;
  if (hi == null || n === 0) return 50;
  const w = 320;
  const padL = 10;
  const iw = 300;
  const x = n <= 1 ? padL + iw / 2 : padL + (iw * hi) / (n - 1);
  return (x / w) * 100;
}

const LINE_COLORS = { net: '#52B9E8', income: '#22A06B', expense: '#2A3B6B' };

// 折线图几何：与 Web 版一致的比例，只是换成 Canvas 绘制
function lineGeometry(W, H, data, mode) {
  const padL = 8;
  const padR = 8;
  const padT = 16;
  const padB = 22;
  const iw = Math.max(1, W - padL - padR);
  const ih = Math.max(1, H - padT - padB);
  const n = data.length;
  const sc = lineScale(data, mode);
  const plot = function (v) { return v > sc.top ? sc.top : (v < sc.bottom ? sc.bottom : v); };

  const range = (sc.top - sc.bottom) || 1;
  const yMin = sc.bottom - range * 0.12;
  const yMax = sc.top + range * 0.12;
  const span = (yMax - yMin) || 1;

  const xOf = function (i) { return n <= 1 ? padL + iw / 2 : padL + (iw * i) / (n - 1); };
  const yOf = function (v) { return padT + ih - (ih * (v - yMin)) / span; };
  const idxAt = function (px) {
    if (n <= 1) return 0;
    const i = Math.round(((px - padL) / iw) * (n - 1));
    return Math.max(0, Math.min(n - 1, i));
  };

  return {
    padL: padL,
    padR: padR,
    padT: padT,
    padB: padB,
    iw: iw,
    ih: ih,
    xOf: xOf,
    yOf: yOf,
    idxAt: idxAt,
    plot: plot,
    scale: sc,
    yMin: yMin,
    yMax: yMax
  };
}

function drawLine(ctx, W, H, data, mode, highlight) {
  const modeKey = mode || 'net';
  const color = LINE_COLORS[modeKey] || LINE_COLORS.net;
  const g = lineGeometry(W, H, data, modeKey);
  const n = data.length;

  ctx.clearRect(0, 0, W, H);

  // 网格
  ctx.strokeStyle = '#EAEEF7';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const gy = Math.round(g.padT + (g.ih * i) / 3) + 0.5;
    ctx.beginPath();
    ctx.moveTo(g.padL, gy);
    ctx.lineTo(W - g.padR, gy);
    ctx.stroke();
  }

  // 零线（净收支出现负值时）
  if (g.yMin < 0) {
    const zy = Math.round(g.yOf(0)) + 0.5;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = '#C6CEE4';
    ctx.beginPath();
    ctx.moveTo(g.padL, zy);
    ctx.lineTo(W - g.padR, zy);
    ctx.stroke();
    ctx.restore();
  }

  if (!n) return g;

  // 折线
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  data.forEach(function (d, i) {
    const px = g.xOf(i);
    const py = g.yOf(g.plot(lineVal(d, modeKey)));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // 数据点 + 被压缩点的三角标记
  data.forEach(function (d, i) {
    const v = lineVal(d, modeKey);
    const px = g.xOf(i);
    const py = g.yOf(g.plot(v));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, 2.6, 0, Math.PI * 2);
    ctx.fill();

    if (v > g.scale.top) {
      ctx.beginPath();
      ctx.moveTo(px, py - 6.5);
      ctx.lineTo(px - 3.2, py - 1.5);
      ctx.lineTo(px + 3.2, py - 1.5);
      ctx.closePath();
      ctx.fill();
    } else if (v < g.scale.bottom) {
      ctx.beginPath();
      ctx.moveTo(px, py + 6.5);
      ctx.lineTo(px - 3.2, py + 1.5);
      ctx.lineTo(px + 3.2, py + 1.5);
      ctx.closePath();
      ctx.fill();
    }
  });

  // X 轴标签（末尾与前一标签太近时去掉前一个，避免挤成一团）
  const step = Math.max(1, Math.ceil(n / 8));
  const idxs = [];
  for (let i = 0; i < n; i += step) idxs.push(i);
  if (idxs[idxs.length - 1] !== n - 1) idxs.push(n - 1);
  for (let k = idxs.length - 1; k > 0; k--) {
    if (g.xOf(idxs[k]) - g.xOf(idxs[k - 1]) < 24) idxs.splice(k - 1, 1);
  }
  ctx.fillStyle = '#7A86A8';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  idxs.forEach(function (i) {
    ctx.fillText(String(data[i].label), g.xOf(i), H - 6);
  });

  // 高亮竖线
  if (highlight != null && highlight >= 0 && highlight < n) {
    const hx = Math.round(g.xOf(highlight)) + 0.5;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#2A3B6B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hx, g.padT);
    ctx.lineTo(hx, g.padT + g.ih);
    ctx.stroke();
    ctx.restore();

    const v = lineVal(data[highlight], modeKey);
    const hy = g.yOf(g.plot(v));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(hx, hy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  return g;
}

// 环形图：items = [{value, color}]
// 小程序里 canvas 是原生组件，放在 scroll-view 里会浮在页面上且不跟随滚动，
// 所以环形图改用 CSS conic-gradient 绘制，这里只负责生成渐变字符串
function donutGradient(items, total) {
  const list = (items || []).filter(function (it) { return it.value > 0; });
  if (!total || total <= 0 || !list.length) return '#EDF0F8';
  const stops = [];
  let acc = 0;
  list.forEach(function (it) {
    const from = (acc / total) * 100;
    acc += it.value;
    const to = (acc / total) * 100;
    stops.push(it.color + ' ' + from.toFixed(2) + '% ' + to.toFixed(2) + '%');
  });
  return 'conic-gradient(' + stops.join(', ') + ')';
}

function drawDonut(ctx, W, H, items, total) {
  const cx = W / 2;
  const cy = H / 2;
  const stroke = Math.round(Math.min(W, H) * 0.13);
  const r = (Math.min(W, H) - stroke) / 2;

  ctx.clearRect(0, 0, W, H);

  ctx.strokeStyle = '#EAEEF7';
  ctx.lineWidth = stroke;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  const list = (items || []).filter(function (it) { return it.value > 0; });
  if (!total || total <= 0) return;

  let start = -Math.PI / 2;
  ctx.lineWidth = stroke;
  ctx.lineCap = 'butt';
  list.forEach(function (it) {
    const frac = it.value / total;
    const end = start + frac * Math.PI * 2;
    ctx.strokeStyle = it.color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, end);
    ctx.stroke();
    start = end;
  });
}

// 获取 canvas 节点并按 DPR 初始化（返回 Promise）
// 首屏刚 setData 完时可能拿不到尺寸，这里带重试
function setupCanvas(scope, selector, attempt) {
  const tryTimes = attempt || 0;
  return new Promise(function (resolve) {
    wx.createSelectorQuery()
      .in(scope)
      .select(selector)
      .fields({ node: true, size: true })
      .exec(function (res) {
        const r = res && res[0];
        if (!r || !r.node || !r.width || !r.height) {
          if (tryTimes < 5) {
            setTimeout(function () {
              setupCanvas(scope, selector, tryTimes + 1).then(resolve);
            }, 60);
            return;
          }
          resolve(null);
          return;
        }
        let dpr = 2;
        try {
          const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
          dpr = info.pixelRatio || 2;
        } catch (e) {
          dpr = 2;
        }
        const node = r.node;
        const cw = Math.max(1, Math.round(r.width));
        const ch = Math.max(1, Math.round(r.height));
        node.width = Math.round(cw * dpr);
        node.height = Math.round(ch * dpr);
        const ctx = node.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        resolve({ node: node, ctx: ctx, width: cw, height: ch, dpr: dpr });
      });
  });
}

module.exports = {
  lineVal: lineVal,
  lineScale: lineScale,
  lineHighlightPct: lineHighlightPct,
  lineGeometry: lineGeometry,
  drawLine: drawLine,
  drawDonut: drawDonut,
  donutGradient: donutGradient,
  setupCanvas: setupCanvas,
  LINE_COLORS: LINE_COLORS
};
