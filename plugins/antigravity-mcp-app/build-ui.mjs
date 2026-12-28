import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
mkdirSync(DIST, { recursive: true });

async function bundleScript(entryRel) {
  const res = await esbuild.build({
    entryPoints: [path.join(ROOT, entryRel)],
    bundle: true,
    minify: true,
    format: 'esm',
    target: ['es2022'],
    write: false,
  });
  return res.outputFiles[0].text;
}

const stickerJs = await bundleScript('ui/sticker.js');
const pickerJs = await bundleScript('ui/picker.js');

const stickerHtml = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    background: transparent;
    overflow: hidden;
    font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
  }
  #root {
    display: inline-flex;
    align-items: center;
    padding: 2px 0;
  }
  .sticker-btn {
    border: none;
    background: transparent;
    padding: 0;
    margin: 0;
    cursor: pointer;
    display: inline-flex;
    border-radius: 12px;
    outline: none;
  }
  .sticker-img {
    display: block;
    object-fit: contain;
    user-select: none;
    -webkit-user-drag: none;
    animation: pop 260ms cubic-bezier(0.22, 1.28, 0.36, 1) both;
    transition: width 180ms ease, height 180ms ease, transform 160ms ease;
    filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.14));
  }
  .sticker-btn:hover .sticker-img {
    transform: translateY(-2px) scale(1.03);
  }
  .sticker-loading {
    width: 64px;
    height: 64px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    color: var(--color-text-secondary, #9ca3af);
    animation: pulse 1.1s ease-in-out infinite;
  }
  @keyframes pop {
    from { opacity: 0; transform: scale(0.84) translateY(6px); }
    to   { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes pulse {
    0%, 100% { opacity: 0.35; }
    50% { opacity: 0.9; }
  }
</style>
</head>
<body>
<div id="root"></div>
<script type="module">${stickerJs.replace(/<\/script>/gi, '<\\/script>')}</script>
</body>
</html>
`;

const pickerHtml = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: var(--color-background-primary, #141418);
    color: var(--color-text-primary, #f3f4f6);
    font-family: var(--font-sans, system-ui, -apple-system, sans-serif);
    font-size: 13px;
  }
  .shell {
    display: flex;
    flex-direction: column;
    min-height: 100%;
    padding: 12px;
    gap: 10px;
  }
  .topbar {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  #search {
    flex: 1;
    min-width: 0;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid var(--color-border-primary, rgba(255,255,255,0.14));
    background: var(--color-background-secondary, rgba(255,255,255,0.06));
    color: var(--color-text-primary, #f3f4f6);
    font-size: 13px;
    outline: none;
  }
  #search:focus {
    border-color: var(--color-ring-primary, #8b7cf6);
  }
  #count {
    font-size: 12px;
    color: var(--color-text-secondary, #9ca3af);
    white-space: nowrap;
  }
  .tabs {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 2px;
  }
  .tab-btn {
    border: 1px solid var(--color-border-primary, rgba(255,255,255,0.14));
    background: transparent;
    color: var(--color-text-secondary, #9ca3af);
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    cursor: pointer;
    white-space: nowrap;
  }
  .tab-btn.active {
    background: var(--color-ring-primary, #7c6bf0);
    border-color: transparent;
    color: #fff;
  }
  .detail {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px;
    border-radius: 10px;
    border: 1px solid var(--color-border-primary, rgba(255,255,255,0.14));
    background: var(--color-background-secondary, rgba(255,255,255,0.05));
  }
  .detail.hidden { display: none; }
  .detail-img {
    width: 76px;
    height: 76px;
    object-fit: contain;
    flex-shrink: 0;
  }
  .detail-info {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .detail-title {
    font-weight: 600;
    font-size: 13px;
  }
  .detail-code {
    font-weight: 400;
    font-size: 12px;
    color: var(--color-text-secondary, #9ca3af);
    font-family: ui-monospace, monospace;
  }
  .detail-scene {
    font-size: 12px;
    color: var(--color-text-secondary, #9ca3af);
  }
  .detail-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
  }
  .act-btn {
    border: 1px solid var(--color-border-primary, rgba(255,255,255,0.16));
    background: transparent;
    color: var(--color-text-primary, #f3f4f6);
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 12px;
    cursor: pointer;
  }
  .act-btn.primary {
    background: var(--color-ring-primary, #7c6bf0);
    border-color: transparent;
    color: #fff;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
    gap: 8px;
  }
  .card {
    border: 1px solid var(--color-border-primary, rgba(255,255,255,0.1));
    background: var(--color-background-secondary, rgba(255,255,255,0.04));
    border-radius: 10px;
    padding: 6px 4px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    color: var(--color-text-primary, #f3f4f6);
    transition: transform 120ms ease, border-color 120ms ease;
  }
  .card:hover {
    transform: translateY(-2px);
    border-color: var(--color-ring-primary, #8b7cf6);
  }
  .card.selected {
    border-color: var(--color-ring-primary, #8b7cf6);
    box-shadow: 0 0 0 1px var(--color-ring-primary, #8b7cf6);
  }
  .card img {
    width: 64px;
    height: 64px;
    object-fit: contain;
  }
  .card-label {
    font-size: 12px;
    color: var(--color-text-secondary, #9ca3af);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }
  .empty {
    grid-column: 1 / -1;
    text-align: center;
    padding: 28px 12px;
    color: var(--color-text-secondary, #9ca3af);
  }
  .toast {
    position: fixed;
    left: 50%;
    bottom: 14px;
    transform: translateX(-50%) translateY(10px);
    background: rgba(20, 20, 28, 0.92);
    color: #fff;
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 12px;
    opacity: 0;
    pointer-events: none;
    transition: opacity 160ms ease, transform 160ms ease;
  }
  .toast.show {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
</style>
</head>
<body>
<div class="shell">
  <div class="topbar">
    <input id="search" type="search" placeholder="搜哈基米表情（如 庆祝 / 显存 / bug / love）..." />
    <span id="count"></span>
  </div>
  <div id="tabs" class="tabs"></div>
  <div id="detail" class="detail hidden"></div>
  <div id="grid" class="grid"></div>
</div>
<div id="toast" class="toast"></div>
<script type="module">${pickerJs.replace(/<\/script>/gi, '<\\/script>')}</script>
</body>
</html>
`;

writeFileSync(path.join(DIST, 'sticker.html'), stickerHtml, 'utf8');
writeFileSync(path.join(DIST, 'picker.html'), pickerHtml, 'utf8');
console.log(`[BUILD OK] sticker.html (${stickerHtml.length} bytes), picker.html (${pickerHtml.length} bytes)`);
