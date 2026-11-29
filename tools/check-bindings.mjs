/* WXML 数据绑定 vs JS 中 data/setData 键的粗查（帮助发现拼写不一致） */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'miniprogram/pages';
const dirs = fs.readdirSync(ROOT).filter((d) => fs.statSync(path.join(ROOT, d)).isDirectory());

function keysFromJs(src) {
  const keys = new Set();
  // data: { a: 1, b: 2 }
  const dataBlock = src.match(/data:\s*\{/);
  if (dataBlock) {
    const start = src.indexOf('{', src.indexOf('data:'));
    let depth = 0, end = start;
    for (let i = start; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') { depth--; if (depth === 0) { end = i; break; } }
    }
    const body = src.slice(start, end);
    const re = /(?:^|[\s{,])([a-zA-Z_$][\w$]*)\s*:/g;
    let m;
    while ((m = re.exec(body))) keys.add(m[1]);
  }
  // setData({ a: ..., 'b.c': ... })
  const setRe = /setData\(\s*\{([\s\S]*?)\}\s*[,)]/g;
  let m;
  while ((m = setRe.exec(src))) {
    const body = m[1];
    const re = /(?:^|[\s{,])([a-zA-Z_$][\w$]*)\s*:/g;
    let mm;
    while ((mm = re.exec(body))) keys.add(mm[1]);
  }
  // this.setData({...}) 里带引号的键
  const qRe = /['"]([a-zA-Z_$][\w$]*)['"]\s*:/g;
  while ((m = qRe.exec(src))) keys.add(m[1]);
  return keys;
}

function bindingsFromWxml(src) {
  const names = new Set();
  const re = /\{\{([\s\S]*?)\}\}/g;
  let m;
  while ((m = re.exec(src))) {
    const expr = m[1].replace(/'[^']*'/g, "''").replace(/"[^"]*"/g, '""');
    const idRe = /[a-zA-Z_$][\w$]*/g;
    let mm;
    while ((mm = idRe.exec(expr))) {
      const word = mm[0];
      // 跳过字面量与已知全局
      if (['true', 'false', 'null', 'undefined', 'length', 'item', 'index'].includes(word)) continue;
      const before = expr.slice(0, mm.index).trim();
      if (before.endsWith('.')) continue; // 属性访问不单独检查
      names.add(word);
    }
  }
  // wx:for-item 自定义别名
  const aliasRe = /wx:for-item="([\w$]+)"/g;
  const aliases = new Set();
  while ((m = aliasRe.exec(src))) aliases.add(m[1]);
  const idxRe = /wx:for-index="([\w$]+)"/g;
  while ((m = idxRe.exec(src))) aliases.add(m[1]);
  return { names, aliases };
}

let problems = 0;
for (const dir of dirs) {
  const wxmlPath = path.join(ROOT, dir, dir + '.wxml');
  const jsPath = path.join(ROOT, dir, dir + '.js');
  if (!fs.existsSync(wxmlPath) || !fs.existsSync(jsPath)) continue;
  const jsSrc = fs.readFileSync(jsPath, 'utf8');
  const wxmlSrc = fs.readFileSync(wxmlPath, 'utf8');
  const keys = keysFromJs(jsSrc);
  const { names, aliases } = bindingsFromWxml(wxmlSrc);

  // 循环体里的自定义别名作用域：粗查，若任一 wx:for 用了默认 item/index 以外别名就整体忽略
  const missing = [...names].filter((n) => !keys.has(n) && !aliases.has(n));
  if (missing.length) {
    console.log(`${dir}: WXML 用到但 JS 未见 ${missing.join(', ')}`);
    problems += missing.length;
  }
}
if (!problems) console.log('绑定检查通过 ✓');
