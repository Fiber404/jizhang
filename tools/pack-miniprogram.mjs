/* 把 miniprogram/ 打包成可直接解压导入的 zip（用 PowerShell 的 Compress-Archive） */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const src = path.join(root, 'miniprogram');
const stage = path.join(root, 'temp', 'mp-stage');
const inner = path.join(stage, '金币记账本小程序');
const zip = path.join(root, '金币记账本-小程序.zip');

if (!fs.existsSync(src)) {
  console.error('找不到 miniprogram 目录');
  process.exit(1);
}

// 1. 复制到临时目录（保证解压后是一个干净的同名文件夹）
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(inner, { recursive: true });

// 本机私有配置不打进包里（微信开发者工具会自己生成）
const SKIP = new Set(['project.private.config.json']);

function copyDir(from, to) {
  for (const name of fs.readdirSync(from)) {
    if (SKIP.has(name)) continue;
    const s = path.join(from, name);
    const t = path.join(to, name);
    const st = fs.statSync(s);
    if (st.isDirectory()) {
      fs.mkdirSync(t, { recursive: true });
      copyDir(s, t);
    } else {
      fs.copyFileSync(s, t);
    }
  }
}
copyDir(src, inner);

// 2. 压缩
fs.rmSync(zip, { force: true });
execFileSync('powershell', [
  '-NoProfile',
  '-Command',
  `Compress-Archive -Path '${inner}' -DestinationPath '${zip}' -CompressionLevel Optimal -Force`
], { stdio: 'inherit' });

const size = fs.statSync(zip).size;
let count = 0;
(function walk(d) {
  for (const n of fs.readdirSync(d)) {
    const p = path.join(d, n);
    if (fs.statSync(p).isDirectory()) walk(p);
    else count++;
  }
})(inner);

console.log(`已生成 ${path.basename(zip)}：${count} 个文件，${(size / 1024).toFixed(1)} KB`);

// 3. 清理临时目录（保留 zip）
fs.rmSync(stage, { recursive: true, force: true });
