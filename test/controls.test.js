const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const Module = require('node:module');
const hash = text => require('node:crypto').createHash('sha256').update(text).digest('hex');

class Element {
  constructor(text) { this.text = text; this.children = []; this.style = {}; }
  setText(text) { this.text = text; }
  setAttribute() {}
  addClass() {}
  createEl(tag, options) {
    const child = new Element(options?.text);
    this.children.push(child);
    return child;
  }
  createDiv(options) { return this.createEl('div', options); }
  createSpan(options) { return this.createEl('span', options); }
  click() {
    let stopped = false;
    this.onclick({ stopPropagation() { stopped = true; } });
    return stopped;
  }
}
let last;
class Notice {
  constructor(message) { this.message = message; last = this; }
  hide() { this.hidden = true; }
}
class Modal {
  constructor(app) { this.app = app; this.titleEl = new Element(); this.contentEl = new Element(); }
  open() { this.app.onConfirm?.(); this.contentEl.children.at(-1).children[this.app.choice].click(); }
  close() { this.onClose(); }
}
const load = Module._load;
Module._load = function (id, ...args) {
  if (id !== 'obsidian') return load.call(this, id, ...args);
  return { Plugin: class {}, PluginSettingTab: class {}, Notice, Modal, addIcon() {},
    Platform: { isDesktopApp: true, isMacOS: true } };
};
const QuickZh = require('../main.js');
Module._load = load;

test('progress text consumes clicks, pause, resume and collapse remain usable', t => {
  global.document = { createDocumentFragment: () => new Element() };
  t.after(() => { delete global.document; });
  const controller = new AbortController();
  const task = QuickZh._test.translationTask({ basename: 'note' }, controller);
  const panel = last.message.children[0];
  assert.equal(panel.click(), true);
  assert.ok(!last.hidden);
  const [spinner] = panel.children[1].children;
  task.onProgress('正在等待 Codex 返回', { percent: 0 });
  assert.equal(spinner.hidden, false);
  const [pause, cancel, collapse] = panel.children.at(-1).children;
  pause.click();
  assert.ok(task.isPaused());
  assert.equal(spinner.hidden, true);
  pause.click();
  assert.ok(!task.isPaused());
  assert.equal(spinner.hidden, false);
  task.onProgress('已译完', { percent: 100 });
  assert.equal(spinner.hidden, true);
  collapse.click();
  assert.ok(last.hidden);
  assert.ok(!controller.signal.aborted);
  cancel.click();
  assert.ok(controller.signal.aborted);
});

async function fixture(t) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'quick-zh-controls-'));
  t.mock.method(os, 'homedir', () => temp);
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  const base = path.join(temp, 'Library/Application Support/obsidian/quick-zh/checkpoints');
  const vault = path.join(temp, 'vault');
  const note = hash(vault + '\0a.md'), batch = hash('batch');
  const plugin = new QuickZh();
  plugin.activeNotes = new Map();
  plugin.app = { choice: 0, vault: { adapter: { getBasePath: () => vault }, getMarkdownFiles: () => [{ path: 'a.md' }] } };
  async function save(id, group = batch, name = '0.json') {
    const folder = path.join(base, id, group);
    await fs.mkdir(folder, { recursive: true });
    const file = path.join(folder, name);
    await fs.writeFile(file, '["translated"]');
    return file;
  }
  return { plugin, vault, save, note, batch, base };
}

test('cancellation reports saved batches, scoped cleanup preserves other versions and unrelated files', async t => {
  const { plugin, vault, save, note, batch } = await fixture(t);
  const ctx = { vaultPath: vault, checkpoint: { note, batch } };
  await plugin.cancelled(ctx, 'a.md');
  assert.match(last.message, /未写入译文/);
  const file = await save(note);
  const old = await save(note, hash('old'));
  const extra = await save(note, batch, 'keep.md');
  await plugin.cancelled(ctx, 'a.md');
  assert.match(last.message, /仅本次用本机 Codex 翻译.*续翻/);
  assert.doesNotMatch(last.message, /「译」/);
  await plugin.clearCheckpoints(ctx.checkpoint, 'a.md');
  await fs.access(file);
  plugin.app.choice = 1;
  await plugin.clearCheckpoints(ctx.checkpoint, 'a.md');
  await assert.rejects(fs.access(file), { code: 'ENOENT' });
  await fs.access(old);
  await fs.access(extra);
});

test('vault cleanup skips other vaults and links, blocks active jobs and rechecks after confirmation', async t => {
  const { plugin, vault, save, note, batch, base } = await fixture(t);
  const file = await save(note);
  const foreign = await save(hash('other\0a.md'));
  const orphan = hash(vault + '\0gone.md');
  const old = await save(orphan);
  await fs.writeFile(path.join(base, orphan, '.vault-' + hash(vault)), '');
  const link = path.join(base, note, batch, '1.json');
  await fs.symlink(foreign, link);
  plugin.app.choice = 1;
  plugin.activeNotes.set('a.md', true);
  await plugin.clearCheckpoints();
  await fs.access(file);
  plugin.activeNotes.clear();
  plugin.app.onConfirm = () => { plugin.checkpointGeneration = 1; };
  await plugin.clearCheckpoints();
  await fs.access(file);
  await plugin.clearCheckpoints();
  await assert.rejects(fs.access(file), { code: 'ENOENT' });
  await assert.rejects(fs.access(old), { code: 'ENOENT' });
  await fs.access(foreign);
  await fs.access(link);
});
