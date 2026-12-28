#!/usr/bin/env node
// Zero-dependency installer for Hajimi Meme (Node.js 18+).
// Supports Antigravity (auto-detects agy-meme vs native rules), Codex, and custom agents.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MARKER_START = '<!-- hajimi-meme:start -->';
export const MARKER_END = '<!-- hajimi-meme:end -->';
export const PACK_ID = 'hajimi-meme';

export const STICKER_INDEX_LINES = [
  '- 日常｜接单 roger、敲代码 working、等卡 queue、喝咖啡 coffee、做笔记 note、早安 morning、晚安 night、下班 bye',
  '- 进展｜测试全过 passed、点赞 nice、指标上涨 gain、任务启动 launch、灵感 lightbulb、交付 ship、庆祝 party、已修复 fix',
  '- 思考｜查日志 inspect、迷惑 dizzy、核对口径 compare、思考 think、惊讶 shock、线索乱了 lost、抽样 sample、半信半疑 doubt',
  '- 吐槽｜老问题复现 bug、暂停 stop、又要重训 rerun、抓虫 squish、显存不足 oom、打叉 nope、猫猫喷火 fire、再冲一次 push',
  '- 低落｜我的锅 oops、累瘫 spent、实验跑飞 diverged、等到超时 timeout、掉分 down、断线 disconnect、零结果 empty、小失落 rain',
  '- 互动｜比心 love、探头 hide、许愿 wish、送花致谢 flowers、被夸害羞 blush、抱抱 hug、递饼干 snack、小尴尬 awkward',
];

const REPO_ROOT = path.dirname(fileURLToPath(import.meta.url));

export function toForwardSlashes(p) {
  return path.resolve(p).replace(/\\/g, '/');
}

export function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

export function listRepoStickers(repoRoot = REPO_ROOT) {
  const dir = path.join(repoRoot, 'stickers');
  const files = readdirSync(dir)
    .filter((f) => /^[a-z]+\.png$/.test(f))
    .sort();
  if (files.length !== 48) {
    throw new Error(`Expected 48 sticker PNGs in ${dir}, found ${files.length}`);
  }
  return files;
}

export function listFilesRecursive(dir, baseDir = dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full, baseDir));
    } else if (entry.isFile()) {
      results.push(path.relative(baseDir, full));
    }
  }
  return results.sort();
}

export function buildRuleBlock(stickersDir) {
  const normalizedDir = toForwardSlashes(stickersDir).replace(/\/+$/, '');
  return [
    MARKER_START,
    '## 哈基米聊天表情',
    '',
    '仅在与我直接聊天且支持本地 Markdown 图片时使用。轻松问候、玩笑、感谢、庆祝或遇到小挫折时，可以主动选一张贴合语境的表情。考虑否定、反问、假设和引用，别只看关键词。只有结果确实成立时才用成功或失败表情。',
    '',
    '每轮最多一张，优先在最终回复正文后另起一行，不连续重复同图。我明确指定表情或数量时按要求发，说停就停。没有合适的图、文件不可用或客户端无法显示时省略。',
    '',
    '严肃或敏感话题、真实事故、我明显不满时不发。正式报告、严格格式、只要代码或纯文字、终端、自动化、共享及对外内容中不发。不要把表情写进交付文件、代码、提交记录或给他人的消息。',
    '',
    '直接输出 Markdown 图片，不加代码围栏，不显示裸路径。方括号留空（不填 alt 说明文字，避免客户端在表情下方渲染小字图注），沿用下面的绝对目录和 .png 后缀，按语境替换文件名。若我移动了表情包，以确认后的新目录为准。',
    '',
    `![](<${normalizedDir}/working.png>)`,
    '',
    '文件名索引（省略 .png）',
    '',
    ...STICKER_INDEX_LINES,
    MARKER_END,
  ].join('\n');
}

export function detectOtherMemeRules(content) {
  if (!content) return false;
  const withoutOurs = stripMarkerBlock(content);
  return /(codex-meme|小白龙|gpt-dragon|gemini-neko|agy-meme|聊天表情|表情包)/i.test(withoutOurs);
}

export function stripMarkerBlock(content) {
  const startIdx = content.indexOf(MARKER_START);
  const endIdx = content.indexOf(MARKER_END);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    return content;
  }
  const before = content.slice(0, startIdx).replace(/[ \t]*\r?\n?$/, '');
  const after = content.slice(endIdx + MARKER_END.length).replace(/^\r?\n?[ \t]*/, '');
  if (!before && !after) return '';
  if (!before) return after + '\n';
  if (!after) return before + '\n';
  return `${before}\n\n${after.replace(/\r?\n$/, '')}\n`;
}

export function upsertMarkerBlock(existing, block) {
  if (!existing || !existing.trim()) {
    return block + '\n';
  }
  const startIdx = existing.indexOf(MARKER_START);
  const endIdx = existing.indexOf(MARKER_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const before = existing.slice(0, startIdx);
    const after = existing.slice(endIdx + MARKER_END.length);
    return `${before}${block}${after}`;
  }
  const trimmedEnd = existing.replace(/\s+$/, '');
  return `${trimmedEnd}\n\n${block}\n`;
}

function makeTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return [
    d.getFullYear(),
    pad(d.getMonth() + 1),
    pad(d.getDate()),
    '-',
    pad(d.getHours()),
    pad(d.getMinutes()),
    pad(d.getSeconds()),
  ].join('');
}

function backupFile(filePath, dryRun) {
  if (!existsSync(filePath)) return null;
  let backupPath = `${filePath}.bak.${makeTimestamp()}`;
  let suffix = 1;
  while (existsSync(backupPath)) {
    backupPath = `${filePath}.bak.${makeTimestamp()}-${suffix++}`;
  }
  if (!dryRun) {
    copyFileSync(filePath, backupPath);
  }
  return backupPath;
}

export function hasAgyMeme(homeDir) {
  const geminiDir = path.join(homeDir, '.gemini');
  return (
    existsSync(path.join(geminiDir, 'meme-packs')) ||
    existsSync(path.join(geminiDir, 'meme-config.json'))
  );
}

export function parseArgs(argv) {
  const opts = {
    target: 'auto',
    dryRun: false,
    check: false,
    uninstall: false,
    forceNative: false,
    allowOverride: false,
    skipBuild: false,
    help: false,
    home: os.homedir(),
    codexHome: process.env.CODEX_HOME || '',
    rulesFile: '',
    stickersDir: '',
    packsDir: '',
    pluginsDir: '',
    configFile: '',
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${arg}`);
      return argv[++i];
    };
    switch (arg) {
      case '-h':
      case '--help':
        opts.help = true;
        break;
      case '--target':
        opts.target = next();
        break;
      case '--dry-run':
        opts.dryRun = true;
        break;
      case '--check':
        opts.check = true;
        break;
      case '--uninstall':
        opts.uninstall = true;
        break;
      case '--force-native':
        opts.forceNative = true;
        break;
      case '--allow-override':
        opts.allowOverride = true;
        break;
      case '--skip-build':
        opts.skipBuild = true;
        break;
      case '--plugins-dir':
        opts.pluginsDir = path.resolve(next());
        break;
      case '--home':
        opts.home = path.resolve(next());
        break;
      case '--codex-home':
        opts.codexHome = path.resolve(next());
        break;
      case '--rules-file':
        opts.rulesFile = path.resolve(next());
        break;
      case '--stickers-dir':
        opts.stickersDir = path.resolve(next());
        break;
      case '--packs-dir':
        opts.packsDir = path.resolve(next());
        break;
      case '--config-file':
        opts.configFile = path.resolve(next());
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  const modeCount = [opts.dryRun, opts.check, opts.uninstall].filter(Boolean).length;
  if (modeCount > 1 && !(opts.dryRun && opts.uninstall)) {
    throw new Error('Cannot combine --check with --dry-run or --uninstall');
  }
  return opts;
}

export function resolvePlan(opts) {
  const home = opts.home;
  const geminiDir = path.join(home, '.gemini');
  const codexHome = opts.codexHome || path.join(home, '.codex');

  let mode = opts.target;
  if (opts.rulesFile && mode === 'auto') {
    mode = 'custom';
  }

  if (mode === 'auto') {
    if (hasAgyMeme(home) && !opts.forceNative) {
      mode = 'agy-meme';
    } else if (existsSync(geminiDir)) {
      mode = 'antigravity-native';
    } else if (existsSync(codexHome)) {
      mode = 'codex';
    } else {
      mode = 'antigravity-native';
    }
  } else if (mode === 'antigravity') {
    mode = hasAgyMeme(home) && !opts.forceNative ? 'agy-meme' : 'antigravity-native';
  }

  if (mode === 'agy-meme') {
    const packsDir = opts.packsDir || path.join(geminiDir, 'meme-packs');
    const configFile = opts.configFile || path.join(geminiDir, 'meme-config.json');
    return {
      mode: 'agy-meme',
      packDestDir: path.join(packsDir, PACK_ID),
      configFile,
    };
  }

  if (mode === 'antigravity-mcp') {
    const pluginsDir = opts.pluginsDir || path.join(geminiDir, 'config', 'plugins');
    return {
      mode: 'antigravity-mcp',
      pluginDestDir: path.join(pluginsDir, PACK_ID),
    };
  }

  if (mode === 'antigravity-native') {
    const stickersDir = opts.stickersDir || path.join(geminiDir, 'hajimi-meme');
    const rulesFile = opts.rulesFile || path.join(geminiDir, 'config', 'AGENTS.md');
    return {
      mode: 'antigravity-native',
      stickersDir,
      rulesFile,
      overrideFile: null,
    };
  }

  if (mode === 'codex') {
    const stickersDir = opts.stickersDir || path.join(codexHome, 'hajimi-meme');
    const rulesFile = opts.rulesFile || path.join(codexHome, 'AGENTS.md');
    const overrideFile = path.join(codexHome, 'AGENTS.override.md');
    return {
      mode: 'codex',
      stickersDir,
      rulesFile,
      overrideFile,
    };
  }

  if (mode === 'custom') {
    if (!opts.rulesFile) {
      throw new Error('--target custom requires --rules-file <path>');
    }
    const stickersDir = opts.stickersDir || path.join(path.dirname(opts.rulesFile), 'hajimi-meme');
    return {
      mode: 'custom',
      stickersDir,
      rulesFile: opts.rulesFile,
      overrideFile: null,
    };
  }

  throw new Error(
    `Unsupported --target "${opts.target}". Expected: auto, antigravity, antigravity-mcp, antigravity-native, agy-meme, codex, custom`
  );
}

function runMarkdownInstall(plan, opts, repoRoot, log) {
  if (
    plan.overrideFile &&
    !opts.allowOverride &&
    !opts.rulesFile &&
    existsSync(plan.overrideFile) &&
    readFileSync(plan.overrideFile, 'utf8').trim().length > 0
  ) {
    throw new Error(
      `检测到生效的 ${plan.overrideFile}，写入 ${plan.rulesFile} 可能不会生效。` +
        `请改用 --rules-file "${plan.overrideFile}" 或显式加 --allow-override 后再执行。`
    );
  }

  const stickers = listRepoStickers(repoRoot);
  const block = buildRuleBlock(plan.stickersDir);
  const existing = existsSync(plan.rulesFile) ? readFileSync(plan.rulesFile, 'utf8') : '';
  const hasOther = detectOtherMemeRules(existing);
  const nextContent = upsertMarkerBlock(existing, block);

  log(`目标模式: ${plan.mode}`);
  log(`贴纸目录: ${plan.stickersDir} (${stickers.length} 张 PNG)`);
  log(`规则文件: ${plan.rulesFile}`);
  if (hasOther) {
    log('提示: 检测到规则文件中已有其他表情规则，将完整保留，仅追加/更新哈基米标记区。');
  }

  if (opts.dryRun) {
    log('[dry-run] 未写入任何文件。以下规则块将被写入:');
    log(block);
    return { ok: true, mode: plan.mode, dryRun: true, hasOther };
  }

  mkdirSync(plan.stickersDir, { recursive: true });
  for (const file of stickers) {
    copyFileSync(path.join(repoRoot, 'stickers', file), path.join(plan.stickersDir, file));
  }

  mkdirSync(path.dirname(plan.rulesFile), { recursive: true });
  const backupPath = backupFile(plan.rulesFile, false);
  writeFileSync(plan.rulesFile, nextContent, 'utf8');

  if (backupPath) log(`已备份原规则文件: ${backupPath}`);
  log(`安装完成: 已复制 ${stickers.length} 张贴纸并更新 ${plan.rulesFile}`);
  return { ok: true, mode: plan.mode, backupPath, hasOther };
}

function runMarkdownCheck(plan, repoRoot, log) {
  const stickers = listRepoStickers(repoRoot);
  const errors = [];

  if (!existsSync(plan.stickersDir)) {
    errors.push(`缺少贴纸目录: ${plan.stickersDir}`);
  } else {
    for (const file of stickers) {
      const dest = path.join(plan.stickersDir, file);
      if (!existsSync(dest)) {
        errors.push(`缺少贴纸: ${dest}`);
      } else {
        const srcHash = sha256File(path.join(repoRoot, 'stickers', file));
        const dstHash = sha256File(dest);
        if (srcHash !== dstHash) {
          errors.push(`贴纸内容与仓库不一致: ${dest}`);
        }
      }
    }
  }

  if (!existsSync(plan.rulesFile)) {
    errors.push(`缺少规则文件: ${plan.rulesFile}`);
  } else {
    const content = readFileSync(plan.rulesFile, 'utf8');
    const startIdx = content.indexOf(MARKER_START);
    const endIdx = content.indexOf(MARKER_END);
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      errors.push(`规则文件中未找到完整标记区 (${MARKER_START} ... ${MARKER_END}): ${plan.rulesFile}`);
    } else {
      const expectedPath = `${toForwardSlashes(plan.stickersDir).replace(/\/+$/, '')}/working.png`;
      if (!content.slice(startIdx, endIdx).includes(expectedPath)) {
        errors.push(`规则标记区中的贴纸路径不匹配，期望包含: ${expectedPath}`);
      }
    }
  }

  if (errors.length) {
    for (const err of errors) log(`CHECK FAIL: ${err}`);
    return { ok: false, mode: plan.mode, errors };
  }

  log(`CHECK PASS (${plan.mode}): 48 张贴纸与规则标记区校验全部通过。`);
  return { ok: true, mode: plan.mode, errors: [] };
}

function runMarkdownUninstall(plan, opts, repoRoot, log) {
  const stickers = listRepoStickers(repoRoot);
  let removedFiles = 0;
  let keptModified = 0;

  if (existsSync(plan.stickersDir)) {
    for (const file of stickers) {
      const dest = path.join(plan.stickersDir, file);
      if (!existsSync(dest)) continue;
      const unchanged = sha256File(dest) === sha256File(path.join(repoRoot, 'stickers', file));
      if (unchanged) {
        if (!opts.dryRun) rmSync(dest);
        removedFiles++;
      } else {
        keptModified++;
      }
    }
    if (!opts.dryRun && readdirSync(plan.stickersDir).length === 0) {
      rmSync(plan.stickersDir, { recursive: true });
    }
  }

  let backupPath = null;
  let updatedRules = false;
  if (existsSync(plan.rulesFile)) {
    const existing = readFileSync(plan.rulesFile, 'utf8');
    if (existing.includes(MARKER_START) && existing.includes(MARKER_END)) {
      const cleaned = stripMarkerBlock(existing);
      updatedRules = true;
      if (!opts.dryRun) {
        backupPath = backupFile(plan.rulesFile, false);
        writeFileSync(plan.rulesFile, cleaned, 'utf8');
      }
    }
  }

  const prefix = opts.dryRun ? '[dry-run] ' : '';
  log(`${prefix}卸载模式: ${plan.mode}`);
  log(`${prefix}移除未修改贴纸: ${removedFiles} 张，保留自定义修改贴纸: ${keptModified} 张`);
  if (backupPath) log(`已备份原规则文件: ${backupPath}`);
  log(`${prefix}${updatedRules ? '已移除哈基米规则标记区（其余规则完整保留）' : '规则文件中未发现哈基米标记区'}`);
  return { ok: true, mode: plan.mode, removedFiles, keptModified, updatedRules, backupPath };
}

function runAgyMemeInstall(plan, opts, repoRoot, log) {
  const srcPackDir = path.join(repoRoot, 'packs', PACK_ID);
  const files = listFilesRecursive(srcPackDir);

  let config = { activePacks: ['gemini-neko', PACK_ID] };
  let existed = existsSync(plan.configFile);
  if (existed) {
    const raw = readFileSync(plan.configFile, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(`无效的 JSON 对象: ${plan.configFile}`);
    }
    const existingPacks = Array.isArray(parsed.activePacks) ? [...parsed.activePacks] : [];
    if (!existingPacks.includes(PACK_ID)) existingPacks.push(PACK_ID);
    config = { ...parsed, activePacks: existingPacks };
  }

  log('目标模式: agy-meme');
  log(`表情包目录: ${plan.packDestDir} (${files.length} 个文件)`);
  log(`配置文件: ${plan.configFile}`);

  if (opts.dryRun) {
    log('[dry-run] 未写入任何文件。目标配置内容:');
    log(JSON.stringify(config, null, 2));
    return { ok: true, mode: 'agy-meme', dryRun: true };
  }

  for (const rel of files) {
    const dest = path.join(plan.packDestDir, rel);
    mkdirSync(path.dirname(dest), { recursive: true });
    copyFileSync(path.join(srcPackDir, rel), dest);
  }

  mkdirSync(path.dirname(plan.configFile), { recursive: true });
  const backupPath = existed ? backupFile(plan.configFile, false) : null;
  writeFileSync(plan.configFile, JSON.stringify(config, null, 2) + '\n', 'utf8');

  if (backupPath) log(`已备份原配置文件: ${backupPath}`);
  log(`安装完成: 已写入 agy-meme 表情包并在 activePacks 中启用 "${PACK_ID}"`);
  return { ok: true, mode: 'agy-meme', backupPath };
}

function runAgyMemeCheck(plan, repoRoot, log) {
  const srcPackDir = path.join(repoRoot, 'packs', PACK_ID);
  const files = listFilesRecursive(srcPackDir);
  const errors = [];

  if (!existsSync(plan.packDestDir)) {
    errors.push(`缺少表情包目录: ${plan.packDestDir}`);
  } else {
    for (const rel of files) {
      const dest = path.join(plan.packDestDir, rel);
      if (!existsSync(dest)) {
        errors.push(`缺少文件: ${dest}`);
      } else if (sha256File(dest) !== sha256File(path.join(srcPackDir, rel))) {
        errors.push(`文件内容与仓库不一致: ${dest}`);
      }
    }
  }

  if (!existsSync(plan.configFile)) {
    errors.push(`缺少配置文件: ${plan.configFile}`);
  } else {
    try {
      const parsed = JSON.parse(readFileSync(plan.configFile, 'utf8'));
      if (!Array.isArray(parsed.activePacks) || !parsed.activePacks.includes(PACK_ID)) {
        errors.push(`${plan.configFile} 的 activePacks 中未包含 "${PACK_ID}"`);
      }
    } catch (e) {
      errors.push(`无法解析 ${plan.configFile}: ${e.message}`);
    }
  }

  if (errors.length) {
    for (const err of errors) log(`CHECK FAIL: ${err}`);
    return { ok: false, mode: 'agy-meme', errors };
  }

  log(`CHECK PASS (agy-meme): ${files.length} 个表情包文件与 meme-config.json 校验全部通过。`);
  return { ok: true, mode: 'agy-meme', errors: [] };
}

function runAgyMemeUninstall(plan, opts, repoRoot, log) {
  const srcPackDir = path.join(repoRoot, 'packs', PACK_ID);
  const files = listFilesRecursive(srcPackDir);
  let removedFiles = 0;
  let keptModified = 0;

  if (existsSync(plan.packDestDir)) {
    for (const rel of files) {
      const dest = path.join(plan.packDestDir, rel);
      if (!existsSync(dest)) continue;
      if (sha256File(dest) === sha256File(path.join(srcPackDir, rel))) {
        if (!opts.dryRun) rmSync(dest);
        removedFiles++;
      } else {
        keptModified++;
      }
    }
    if (!opts.dryRun) {
      pruneEmptyDirs(plan.packDestDir);
    }
  }

  let backupPath = null;
  let updatedConfig = false;
  if (existsSync(plan.configFile)) {
    const parsed = JSON.parse(readFileSync(plan.configFile, 'utf8'));
    if (Array.isArray(parsed.activePacks) && parsed.activePacks.includes(PACK_ID)) {
      const next = {
        ...parsed,
        activePacks: parsed.activePacks.filter((p) => p !== PACK_ID),
      };
      updatedConfig = true;
      if (!opts.dryRun) {
        backupPath = backupFile(plan.configFile, false);
        writeFileSync(plan.configFile, JSON.stringify(next, null, 2) + '\n', 'utf8');
      }
    }
  }

  const prefix = opts.dryRun ? '[dry-run] ' : '';
  log(`${prefix}卸载模式: agy-meme`);
  log(`${prefix}移除未修改文件: ${removedFiles} 个，保留自定义修改文件: ${keptModified} 个`);
  if (backupPath) log(`已备份原配置文件: ${backupPath}`);
  log(`${prefix}${updatedConfig ? `已从 activePacks 移除 "${PACK_ID}"` : '配置中未发现 hajimi-meme'}`);
  return { ok: true, mode: 'agy-meme', removedFiles, keptModified, updatedConfig, backupPath };
}

function getMcpPluginFileMap(repoRoot) {
  const tplDir = path.join(repoRoot, 'plugins', 'antigravity-mcp-app');
  const stickers = listRepoStickers(repoRoot);
  const map = [];
  for (const rel of listFilesRecursive(tplDir)) {
    const norm = rel.replace(/\\/g, '/');
    if (norm.startsWith('node_modules/') || norm.startsWith('dist/') || norm.startsWith('assets/')) continue;
    map.push([path.join(tplDir, rel), rel]);
  }
  for (const file of stickers) {
    map.push([path.join(repoRoot, 'stickers', file), path.join('assets', 'stickers', file)]);
    map.push([path.join(repoRoot, 'hd', file), path.join('assets', 'hd', file)]);
  }
  map.push([path.join(repoRoot, 'packs', PACK_ID, 'memes.json'), path.join('assets', 'memes.json')]);
  map.push([path.join(repoRoot, 'hd', 'party.png'), path.join('assets', 'logo.png')]);
  return map;
}

function runCommandOrThrow(cmd, args, cwd) {
  const res =
    process.platform === 'win32' && cmd === 'npm'
      ? spawnSync('cmd.exe', ['/d', '/s', '/c', `npm.cmd ${args.join(' ')}`], { cwd, encoding: 'utf8' })
      : spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} failed (${res.status}): ${(res.stderr || res.stdout || '').trim()}`);
  }
}

function runAntigravityMcpInstall(plan, opts, repoRoot, log) {
  const fileMap = getMcpPluginFileMap(repoRoot);
  log('目标模式: antigravity-mcp (Antigravity 2.0 原生 MCP App 插件，零改 app.asar)');
  log(`插件目录: ${plan.pluginDestDir} (${fileMap.length} 个模板与素材文件)`);
  log(`构建步骤: ${opts.skipBuild ? '已跳过 (--skip-build)' : 'npm install && node build-ui.mjs'}`);

  if (opts.dryRun) {
    log('[dry-run] 未写入任何文件。');
    return { ok: true, mode: 'antigravity-mcp', dryRun: true, fileCount: fileMap.length };
  }

  for (const [src, rel] of fileMap) {
    const dest = path.join(plan.pluginDestDir, rel);
    mkdirSync(path.dirname(dest), { recursive: true });
    copyFileSync(src, dest);
  }

  if (!opts.skipBuild) {
    runCommandOrThrow('npm', ['install', '--no-audit', '--no-fund'], plan.pluginDestDir);
    runCommandOrThrow('node', ['build-ui.mjs'], plan.pluginDestDir);
  }

  log(`安装完成: 已部署 Antigravity 原生 MCP App 插件到 ${plan.pluginDestDir}`);
  return { ok: true, mode: 'antigravity-mcp', pluginDestDir: plan.pluginDestDir, fileCount: fileMap.length };
}

function runAntigravityMcpCheck(plan, opts, repoRoot, log) {
  const fileMap = getMcpPluginFileMap(repoRoot);
  const errors = [];

  if (!existsSync(plan.pluginDestDir)) {
    errors.push(`缺少插件目录: ${plan.pluginDestDir}`);
  } else {
    for (const [src, rel] of fileMap) {
      const dest = path.join(plan.pluginDestDir, rel);
      if (!existsSync(dest)) {
        errors.push(`缺少文件: ${dest}`);
      } else if (sha256File(dest) !== sha256File(src)) {
        errors.push(`文件内容与仓库不一致: ${dest}`);
      }
    }
    if (!opts.skipBuild) {
      for (const built of ['dist/sticker.html', 'dist/picker.html']) {
        const bp = path.join(plan.pluginDestDir, built);
        if (!existsSync(bp) || statSync(bp).size === 0) {
          errors.push(`缺少构建产物: ${bp}（请在插件目录运行 npm install && node build-ui.mjs）`);
        }
      }
    }
  }

  if (errors.length) {
    for (const err of errors) log(`CHECK FAIL: ${err}`);
    return { ok: false, mode: 'antigravity-mcp', errors };
  }

  log(`CHECK PASS (antigravity-mcp): ${fileMap.length} 个插件文件${opts.skipBuild ? '' : '与 MCP App UI 构建产物'}校验全部通过。`);
  return { ok: true, mode: 'antigravity-mcp', errors: [] };
}

function runAntigravityMcpUninstall(plan, opts, repoRoot, log) {
  const fileMap = getMcpPluginFileMap(repoRoot);
  let removedFiles = 0;
  let keptModified = 0;

  if (existsSync(plan.pluginDestDir)) {
    for (const [src, rel] of fileMap) {
      const dest = path.join(plan.pluginDestDir, rel);
      if (!existsSync(dest)) continue;
      if (sha256File(dest) === sha256File(src)) {
        if (!opts.dryRun) rmSync(dest);
        removedFiles++;
      } else {
        keptModified++;
      }
    }
    if (!opts.dryRun) {
      for (const generated of ['dist', 'node_modules', 'package-lock.json']) {
        const gp = path.join(plan.pluginDestDir, generated);
        if (existsSync(gp)) rmSync(gp, { recursive: true, force: true });
      }
      pruneEmptyDirs(plan.pluginDestDir);
    }
  }

  const prefix = opts.dryRun ? '[dry-run] ' : '';
  log(`${prefix}卸载模式: antigravity-mcp`);
  log(`${prefix}移除未修改文件: ${removedFiles} 个，保留自定义修改文件: ${keptModified} 个`);
  return { ok: true, mode: 'antigravity-mcp', removedFiles, keptModified };
}

function pruneEmptyDirs(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      pruneEmptyDirs(path.join(dir, entry.name));
    }
  }
  if (readdirSync(dir).length === 0) {
    rmSync(dir, { recursive: true });
  }
}

export function runCli(argv = process.argv.slice(2), { repoRoot = REPO_ROOT, log = console.log } = {}) {
  const opts = parseArgs(argv);
  if (opts.help) {
    log(
      [
        'Hajimi Meme Installer (Node.js 18+, zero dependencies)',
        '',
        'Usage:',
        '  node install.mjs [--target <mode>] [--dry-run | --check | --uninstall]',
        '',
        'Targets:',
        '  auto                自动检测环境（默认）',
        '  antigravity         Antigravity 桌面端（已装 agy-meme 时自动接入插件，否则配原生规则）',
        '  antigravity-mcp     Antigravity 2.0 原生 MCP App 插件（免改 app.asar，对话内无边框直出透明贴纸 + 48 宫格面板）',
        '  antigravity-native  强制配置 Antigravity 原生 Markdown 图片规则',
        '  agy-meme            强制安装到 agy-meme 插件目录并启用',
        '  codex               Codex 桌面端（支持 CODEX_HOME，自动检测 AGENTS.override.md）',
        '  custom              自定义 Agent（需配合 --rules-file <path>）',
        '',
        'Options:',
        '  --dry-run           仅预览将要修改的位置和内容，不写入磁盘',
        '  --check             校验贴纸与配置是否完整生效',
        '  --uninstall         仅移除哈基米标记区与未改动的贴纸，保留原规则与备份',
        '  --force-native      在 antigravity / auto 下忽略 agy-meme，使用原生规则',
        '  --allow-override    忽略 Codex AGENTS.override.md 提醒',
        '  --rules-file <path> 自定义规则文件路径',
        '  --stickers-dir <p>  自定义贴纸安装目录',
        '  --packs-dir <path>  自定义 agy-meme 表情包根目录',
        '  --config-file <p>   自定义 agy-meme 配置文件路径',
        '  --plugins-dir <p>   自定义 Antigravity 插件根目录（默认 ~/.gemini/config/plugins）',
        '  --skip-build        antigravity-mcp 模式下跳过 npm install 与 UI 打包（用于离线/单元测试）',
        '  --home <path>       覆盖用户主目录（用于测试或隔离安装）',
      ].join('\n')
    );
    return { ok: true, help: true };
  }

  const plan = resolvePlan(opts);
  if (plan.mode === 'antigravity-mcp') {
    if (opts.check) return runAntigravityMcpCheck(plan, opts, repoRoot, log);
    if (opts.uninstall) return runAntigravityMcpUninstall(plan, opts, repoRoot, log);
    return runAntigravityMcpInstall(plan, opts, repoRoot, log);
  }

  if (plan.mode === 'agy-meme') {
    if (opts.check) return runAgyMemeCheck(plan, repoRoot, log);
    if (opts.uninstall) return runAgyMemeUninstall(plan, opts, repoRoot, log);
    return runAgyMemeInstall(plan, opts, repoRoot, log);
  }

  if (opts.check) return runMarkdownCheck(plan, repoRoot, log);
  if (opts.uninstall) return runMarkdownUninstall(plan, opts, repoRoot, log);
  return runMarkdownInstall(plan, opts, repoRoot, log);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const result = runCli(process.argv.slice(2));
    if (!result.ok) process.exit(1);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
