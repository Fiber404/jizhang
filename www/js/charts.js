/* 金币记账本 —— SVG 图表 & 鲸鱼娘吉祥物 */
'use strict';

const Charts = (function () {
  // 环形图：items = [{value, color}]，total 为总和
  function donut(items, total, size) {
    size = size || 190;
    const stroke = Math.round(size * 0.13);
    const r = (size - stroke) / 2;
    const c = size / 2;
    const circ = 2 * Math.PI * r;

    let parts = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#EAEEF7" stroke-width="${stroke}"/>`;

    let offset = 0;
    (items || []).forEach((it) => {
      const frac = total > 0 ? it.value / total : 0;
      if (frac <= 0) return;
      const dash = Math.max(frac * circ - 1.6, 1);
      parts += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${it.color}" stroke-width="${stroke}"
        stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${c} ${c})" stroke-linecap="butt"/>`;
      offset += frac * circ;
    });

    return `<svg viewBox="0 0 ${size} ${size}" width="100%" height="100%">${parts}</svg>`;
  }

  // 折线图的取值：net = 当日结余（收入-支出），income / expense = 当日收入 / 支出
  function lineVal(d, mode) {
    if (mode === 'income') return d.inc;
    if (mode === 'expense') return d.exp;
    return d.inc - d.exp;
  }

  // 温和缩放：把「工资到账」这类远超平日的孤立极端值压到图顶 / 图底，
  // 再用剩下真实数据的最大值、最小值定坐标范围，让日常起伏铺满整张图；
  // 被压平的日子在图上打 ▲ / ▼ 标记，提示栏里仍显示真实金额。
  function lineScale(data, mode) {
    const vals = (data || []).map((d) => lineVal(d, mode));
    const info = { vals: vals, top: 0, bottom: 0, upCount: 0, downCount: 0, count: 0 };
    if (!vals.length) { info.top = 1; return info; }

    let top = Math.max.apply(null, vals);
    let bottom = Math.min.apply(null, vals);
    const mags = vals.map((v) => Math.abs(v)).filter((v) => v > 0).sort((a, b) => a - b);

    // 至少 2 天有数据才有「典型值」可参考，避免误压缩本来就稀疏的数据
    if (mags.length >= 2) {
      const med = mags[Math.floor((mags.length - 1) / 2)];
      const th = med * 8; // 超过典型值 8 倍，才认定为孤立的极端值
      const ups = vals.filter((v) => v > th);
      const downs = vals.filter((v) => v < -th);
      if (ups.length || downs.length) {
        const normals = vals.filter((v) => v <= th && v >= -th);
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
    if (info.top === info.bottom) { info.top = info.bottom + 1; }
    return info;
  }

  // 折线图：data = [{label, date, exp, inc}]；mode: 'net' | 'income' | 'expense'
  function lineChart(data, opts) {
    opts = opts || {};
    const w = opts.w || 320, h = opts.h || 180;
    const padL = 10, padR = 10, padT = 18, padB = 26;
    const iw = w - padL - padR, ih = h - padT - padB;
    const n = data.length;
    const mode = opts.mode || 'net';

    const color = mode === 'income' ? '#22A06B' : (mode === 'expense' ? '#2A3B6B' : '#52B9E8');
    const sc = lineScale(data, mode);
    const plot = (v) => (v > sc.top ? sc.top : (v < sc.bottom ? sc.bottom : v));

    const min = sc.bottom;
    const max = sc.top;
    const range = (max - min) || 1;
    const yMin = min - range * 0.12;
    const yMax = max + range * 0.12;
    const span = (yMax - yMin) || 1;

    const x = (i) => (n <= 1 ? padL + iw / 2 : padL + (iw * i) / (n - 1));
    const y = (v) => padT + ih - ((ih * (v - yMin)) / span);

    let svg = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="none">`;
    for (let g = 0; g <= 3; g++) {
      const gy = (padT + (ih * g) / 3).toFixed(1);
      svg += `<line x1="${padL}" y1="${gy}" x2="${w - padR}" y2="${gy}" stroke="#EAEEF7" stroke-width="1"/>`;
    }
    // 零线（净收支为负时显示）
    if (yMin < 0) {
      svg += `<line x1="${padL}" y1="${y(0).toFixed(1)}" x2="${w - padR}" y2="${y(0).toFixed(1)}" stroke="#C6CEE4" stroke-width="1" stroke-dasharray="3 3"/>`;
    }
    // 折线
    const path = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(plot(lineVal(d, mode))).toFixed(1)}`).join(' ');
    svg += `<path d="${path}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
    // 数据点（被压缩的点额外画 ▲ / ▼ 提示真实值更大 / 更小）
    data.forEach((d, i) => {
      const v = lineVal(d, mode);
      const pv = plot(v);
      const px = x(i).toFixed(1);
      const py = y(pv).toFixed(1);
      svg += `<circle cx="${px}" cy="${py}" r="2.6" fill="${color}"/>`;
      if (v > sc.top) {
        svg += `<path d="M${px} ${(y(pv) - 6.5).toFixed(1)} l-3.2 5 h6.4 z" fill="${color}"/>`;
      } else if (v < sc.bottom) {
        svg += `<path d="M${px} ${(y(pv) + 6.5).toFixed(1)} l-3.2 -5 h6.4 z" fill="${color}"/>`;
      }
    });
    // X 轴标签（末尾标签与前一标签太近时，去掉前一个，避免挤成「2930」）
    const step = Math.max(1, Math.ceil(n / 8));
    const idxs = [];
    for (let i = 0; i < n; i += step) idxs.push(i);
    if (idxs[idxs.length - 1] !== n - 1) idxs.push(n - 1);
    for (let k = idxs.length - 1; k > 0; k--) {
      if (x(idxs[k]) - x(idxs[k - 1]) < 24) idxs.splice(k - 1, 1);
    }
    idxs.forEach((i) => {
      svg += `<text x="${x(i).toFixed(1)}" y="${h - 6}" font-size="10" fill="#7A86A8" text-anchor="middle">${data[i].label}</text>`;
    });
    svg += '</svg>';
    return svg;
  }

  // 高亮点在折线图中的横向百分比（用于定位提示框）
  function lineHighlightPct(data, hi) {
    const n = data.length;
    if (hi == null || n === 0) return 50;
    const w = 320, padL = 10, iw = 300;
    const x = n <= 1 ? padL + iw / 2 : padL + (iw * hi) / (n - 1);
    return (x / w) * 100;
  }

  // 吉祥物：小账本（temp/007.jpg 抠图）
  function mascot() {
    return `<img src="icons/mascot.png" alt="小账本" style="width:100%;height:100%;object-fit:contain;display:block">`;
  }

  return { donut, lineChart, lineScale, lineVal, lineHighlightPct, mascot };
})();
