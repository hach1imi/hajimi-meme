import test from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  MARKER_END,
  MARKER_START,
  STICKER_INDEX_LINES,
  listRepoStickers,
  runCli,
} from '../install.mjs';

function makeTempHome() {
  return mkdtempSync(path.join(os.tmpdir(), 'hajimi-meme-test-'));
}

test('rule index covers all 48 stickers with zero missing or unknown slugs', () => {
  const repoSlugs = new Set(listRepoStickers().map((f) => f.slice(0, -4)));
  const indexSlugs = new Set();
  for (const line of STICKER_INDEX_LINES) {
    for (const match of line.matchAll(/\b([a-z]+)\b/g)) {
      indexSlugs.add(match[1]);
    }
  }
  assert.deepEqual(indexSlugs, repoSlugs);
});

test('antigravity native install, dry-run, check, coexistence backup, and uninstall', () => {
  const home = makeTempHome();
  try {
    const configDir = path.join(home, '.gemini', 'config');
    const rulesFile = path.join(configDir, 'AGENTS.md');
    mkdirSync(configDir, { recursive: true });
    writeFileSync(rulesFile, '# My Global Rules\n\n保留我的小白龙 codex-meme 规则。\n', 'utf8');

    const logs = [];
    const log = (m) => logs.push(m);

    // dry-run should not modify anything
    const dry = runCli(['--target', 'antigravity', '--home', home, '--dry-run'], { log });
    assert.equal(dry.ok, true);
    assert.equal(dry.mode, 'antigravity-native');
    assert.equal(dry.hasOther, true);
    assert.equal(existsSync(path.join(home, '.gemini', 'hajimi-meme')), false);
    assert.equal(readFileSync(rulesFile, 'utf8').includes(MARKER_START), false);

    // install
    const inst = runCli(['--target', 'antigravity', '--home', home], { log });
    assert.equal(inst.ok, true);
    assert.equal(inst.mode, 'antigravity-native');
    assert.ok(inst.backupPath && existsSync(inst.backupPath));

    const updated = readFileSync(rulesFile, 'utf8');
    assert.ok(updated.includes('保留我的小白龙 codex-meme 规则。'));
    assert.ok(updated.includes(MARKER_START) && updated.includes(MARKER_END));
    assert.ok(updated.includes('![](<'));
    assert.equal(readdirSync(path.join(home, '.gemini', 'hajimi-meme')).length, 48);

    // check passes
    const chk = runCli(['--target', 'antigravity', '--home', home, '--check'], { log });
    assert.equal(chk.ok, true);

    // idempotent re-install does not duplicate markers
    runCli(['--target', 'antigravity', '--home', home], { log });
    const afterReinstall = readFileSync(rulesFile, 'utf8');
    assert.equal(afterReinstall.split(MARKER_START).length - 1, 1);

    // modify one sticker to confirm uninstall preserves user-modified file
    const customSticker = path.join(home, '.gemini', 'hajimi-meme', 'roger.png');
    writeFileSync(customSticker, Buffer.from('custom-user-edit'));

    const uninst = runCli(['--target', 'antigravity', '--home', home, '--uninstall'], { log });
    assert.equal(uninst.ok, true);
    assert.equal(uninst.removedFiles, 47);
    assert.equal(uninst.keptModified, 1);
    assert.equal(existsSync(customSticker), true);

    const cleaned = readFileSync(rulesFile, 'utf8');
    assert.equal(cleaned.includes(MARKER_START), false);
    assert.ok(cleaned.includes('保留我的小白龙 codex-meme 规则。'));
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('antigravity auto-detects existing agy-meme and preserves existing activePacks', () => {
  const home = makeTempHome();
  try {
    const geminiDir = path.join(home, '.gemini');
    const configFile = path.join(geminiDir, 'meme-config.json');
    mkdirSync(path.join(geminiDir, 'meme-packs'), { recursive: true });
    writeFileSync(
      configFile,
      JSON.stringify({ activePacks: ['gemini-neko', 'gpt-dragon'], theme: 'dark' }, null, 2),
      'utf8'
    );

    const logs = [];
    const log = (m) => logs.push(m);

    const inst = runCli(['--target', 'antigravity', '--home', home], { log });
    assert.equal(inst.ok, true);
    assert.equal(inst.mode, 'agy-meme');
    assert.ok(inst.backupPath && existsSync(inst.backupPath));

    const cfg = JSON.parse(readFileSync(configFile, 'utf8'));
    assert.deepEqual(cfg.activePacks, ['gemini-neko', 'gpt-dragon', 'hajimi-meme']);
    assert.equal(cfg.theme, 'dark');

    const chk = runCli(['--target', 'antigravity', '--home', home, '--check'], { log });
    assert.equal(chk.ok, true);

    const uninst = runCli(['--target', 'antigravity', '--home', home, '--uninstall'], { log });
    assert.equal(uninst.ok, true);
    const cfgAfter = JSON.parse(readFileSync(configFile, 'utf8'));
    assert.deepEqual(cfgAfter.activePacks, ['gemini-neko', 'gpt-dragon']);
    assert.equal(existsSync(path.join(geminiDir, 'meme-packs', 'hajimi-meme')), false);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('codex target stops on non-empty AGENTS.override.md unless --allow-override is set', () => {
  const home = makeTempHome();
  try {
    const codexHome = path.join(home, 'custom-codex');
    mkdirSync(codexHome, { recursive: true });
    writeFileSync(path.join(codexHome, 'AGENTS.override.md'), '# Override rules\n', 'utf8');

    const logs = [];
    assert.throws(
      () => runCli(['--target', 'codex', '--home', home, '--codex-home', codexHome], { log: (m) => logs.push(m) }),
      /AGENTS\.override\.md/
    );

    const ok = runCli(
      ['--target', 'codex', '--home', home, '--codex-home', codexHome, '--allow-override'],
      { log: (m) => logs.push(m) }
    );
    assert.equal(ok.ok, true);
    assert.equal(ok.mode, 'codex');

    const chk = runCli(['--target', 'codex', '--home', home, '--codex-home', codexHome, '--check'], {
      log: (m) => logs.push(m),
    });
    assert.equal(chk.ok, true);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('custom target installs and checks cleanly', () => {
  const home = makeTempHome();
  try {
    const rulesFile = path.join(home, 'my-agent', 'CLAUDE.md');
    const logs = [];
    const inst = runCli(['--target', 'custom', '--rules-file', rulesFile], {
      log: (m) => logs.push(m),
    });
    assert.equal(inst.ok, true);
    assert.equal(inst.mode, 'custom');

    const chk = runCli(['--target', 'custom', '--rules-file', rulesFile, '--check'], {
      log: (m) => logs.push(m),
    });
    assert.equal(chk.ok, true);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('antigravity-mcp target supports dry-run, install, check, idempotency, and safe uninstall', () => {
  const home = makeTempHome();
  try {
    const logs = [];
    const log = (m) => logs.push(m);
    const pluginDir = path.join(home, '.gemini', 'config', 'plugins', 'hajimi-meme');

    const dry = runCli(['--target', 'antigravity-mcp', '--home', home, '--skip-build', '--dry-run'], { log });
    assert.equal(dry.ok, true);
    assert.equal(dry.mode, 'antigravity-mcp');
    assert.equal(existsSync(pluginDir), false);

    const inst = runCli(['--target', 'antigravity-mcp', '--home', home, '--skip-build'], { log });
    assert.equal(inst.ok, true);
    assert.equal(inst.mode, 'antigravity-mcp');
    assert.equal(existsSync(path.join(pluginDir, 'plugin.json')), true);
    assert.equal(existsSync(path.join(pluginDir, 'mcp_config.json')), true);
    assert.equal(existsSync(path.join(pluginDir, 'server.mjs')), true);
    assert.equal(existsSync(path.join(pluginDir, 'rules', 'AGENTS.md')), true);
    assert.equal(existsSync(path.join(pluginDir, 'assets', 'memes.json')), true);
    assert.equal(existsSync(path.join(pluginDir, 'assets', 'logo.png')), true);
    assert.equal(readdirSync(path.join(pluginDir, 'assets', 'stickers')).length, 48);
    assert.equal(readdirSync(path.join(pluginDir, 'assets', 'hd')).length, 48);

    const chk = runCli(['--target', 'antigravity-mcp', '--home', home, '--skip-build', '--check'], { log });
    assert.equal(chk.ok, true);

    // Customize one rule file and confirm uninstall keeps modified file
    const customRule = path.join(pluginDir, 'rules', 'AGENTS.md');
    writeFileSync(customRule, '# Custom user override\n', 'utf8');

    const uninst = runCli(['--target', 'antigravity-mcp', '--home', home, '--uninstall'], { log });
    assert.equal(uninst.ok, true);
    assert.equal(uninst.keptModified, 1);
    assert.equal(existsSync(customRule), true);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
