/* 小程序工程自检：JSON 合法、页面文件齐全、WXML 标签闭合、图片引用存在 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'miniprogram';
const problems = [];

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}

const files = walk(ROOT);

// 1. JSON
for (const f of files.filter((f) => f.endsWith('.json'))) {
  try {
    JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (e) {
    problems.push(`JSON 解析失败 ${f}: ${e.message}`);
  }
}

// 2. 页面文件齐全
const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
for (const page of app.pages) {
  for (const ext of ['.js', '.json', '.wxml']) {
    const f = path.join(ROOT, page + ext);
    if (!fs.existsSync(f)) problems.push(`缺少页面文件 ${f}`);
  }
}
const tabList = (app.tabBar && app.tabBar.list) || [];
for (const item of tabList) {
  if (!app.pages.includes(item.pagePath)) problems.push(`tabBar 页面未在 pages 中注册: ${item.pagePath}`);
  if (item.iconPath && !fs.existsSync(path.join(ROOT, item.iconPath))) {
    problems.push(`tabBar 图标不存在: ${item.iconPath}`);
  }
}
if (app.tabBar && app.tabBar.custom) {
  for (const ext of ['.js', '.json', '.wxml']) {
    const f = path.join(ROOT, 'custom-tab-bar', 'index' + ext);
    if (!fs.existsSync(f)) problems.push(`custom:true 但缺少 ${f}`);
  }
  const tabJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'custom-tab-bar', 'index.json'), 'utf8'));
  if (tabJson.component !== true) problems.push('custom-tab-bar/index.json 缺少 "component": true');
}

// 3. WXML 标签闭合
const TAG_RE = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*?)(\/?)>/g;
for (const f of files.filter((f) => f.endsWith('.wxml'))) {
  const src = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  let m;
  while ((m = TAG_RE.exec(src))) {
    const closing = m[1] === '/';
    const name = m[2];
    const selfClose = m[4] === '/';
    if (closing) {
      const top = stack.pop();
      if (top !== name) problems.push(`${f}: </${name}> 与 <${top}> 不匹配`);
    } else if (!selfClose) {
      stack.push(name);
    }
  }
  if (stack.length) problems.push(`${f}: 标签未闭合 ${stack.join(', ')}`);
}

// 4. 图片引用存在
for (const f of files.filter((f) => f.endsWith('.wxml'))) {
  const src = fs.readFileSync(f, 'utf8');
  const re = /src="(\/[^"{}]+)"/g;
  let m;
  while ((m = re.exec(src))) {
    const target = path.join(ROOT, m[1].replace(/^\//, ''));
    if (!fs.existsSync(target)) problems.push(`${f}: 图片不存在 ${m[1]}`);
  }
}

// 5. 包体
let bytes = 0;
for (const f of files) bytes += fs.statSync(f).size;
const kb = (bytes / 1024).toFixed(1);

console.log(`文件数: ${files.length}，总大小: ${kb} KB（主包上限 2048 KB）`);
if (bytes > 2 * 1024 * 1024) problems.push(`包体超过 2MB: ${kb} KB`);
if (problems.length) {
  console.log('\n发现问题:');
  for (const p of problems) console.log(' - ' + p);
  process.exitCode = 1;
} else {
  console.log('自检通过 ✓');
}
