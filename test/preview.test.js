const assert = require('node:assert/strict');
const Module = require('node:module');
const test = require('node:test');

class Element {
  constructor(options = {}) {
    this.children = [];
    this.style = {};
    this.textContent = options.text || '';
    this.className = options.cls || '';
  }
  get childElementCount() { return this.children.length; }
  empty() { this.children = []; this.textContent = ''; }
  setText(text) { this.empty(); this.textContent = text; }
  addClass(cls) { this.className += ' ' + cls; }
  createEl(tag, options) {
    const child = new Element(options);
    this.children.push(child);
    return child;
  }
  createDiv(options) { return this.createEl('div', options); }
}

class TFile {
  constructor(name) { this.basename = name; this.path = name + '.md'; }
}
class ItemView {
  constructor(leaf) { this.leaf = leaf; this.app = leaf.app; this.contentEl = new Element(); }
  async setState() {}
}
class Modal {
  constructor(app) {
    this.app = app;
    this.titleEl = new Element();
    this.contentEl = new Element();
  }
  open() { this.app.modal = this; }
  close() { this.app.modal = null; }
}
const originalLoad = Module._load;
let QuickZh;
try {
  Module._load = function (request, ...args) {
    if (request === 'obsidian') return {
      Plugin: class {}, ItemView, TFile, Modal, PluginSettingTab: class {}, addIcon() {},
      MarkdownRenderer: { render: async (_, text, section) => section.setText(text) },
    };
    return originalLoad.call(this, request, ...args);
  };
  QuickZh = require('../main.js');
} finally {
  Module._load = originalLoad;
}

async function fixture() {
  const plugin = new QuickZh();
  const source = new TFile('Source');
  const output = new TFile('中文');
  const files = new Map([source, output].map(file => [file.path, file]));
  const sourceLeaf = { view: { file: source } };
  let factory;
  const leaves = [];
  const opened = [];
  const workspace = {
    activeLeaf: sourceLeaf,
    setActiveLeaf(leaf) { this.activeLeaf = leaf; },
    getLeaf() {
      const leaf = {
        app: plugin.app,
        async setViewState(state) {
          assert.equal(state.type, 'quick-zh-preview');
          assert.equal(state.active, false);
          this.view = factory(this);
          await this.view.onOpen();
          await this.view.setState(state.state, {});
        },
        async openFile(file, opts) { this.opts = opts; opened.push(file); this.view = { file }; },
      };
      leaves.push(leaf);
      return leaf;
    },
  };
  plugin.app = { workspace, vault: { getAbstractFileByPath: filePath => files.get(filePath) } };
  plugin.loadData = async () => ({});
  plugin.registerView = (type, callback) => { assert.equal(type, 'quick-zh-preview'); factory = callback; };
  plugin.addRibbonIcon = plugin.addCommand = plugin.addSettingTab = () => {};
  await plugin.onload();
  const session = plugin.previewSession(source, new AbortController().signal);
  return { plugin, session, workspace, source, output, leaves, opened };
}

test('preview becomes the saved copy without activating its background tab', async () => {
  const { session, workspace, output, leaves, opened } = await fixture();
  await session.append('第一段', '中文标题');
  const { view } = leaves[0];
  assert.equal(workspace.activeLeaf, leaves[0]);
  assert.equal(view.heading.textContent, '中文标题');
  assert.equal(view.body.className, 'quick-zh-preview-body');
  const first = view.body.children[0];
  view.contentEl.scrollTop = 220;
  const other = { view: { file: new TFile('Other') } };
  workspace.setActiveLeaf(other);
  await session.append('第二段', '中文标题');
  assert.equal(await session.complete(output), true);
  assert.equal(workspace.activeLeaf, other);
  assert.equal(view.contentEl.scrollTop, 220);
  assert.equal(view.body.children[0], first);
  assert.deepEqual(view.body.children.map(el => el.textContent), ['第一段', '第二段']);
  assert.deepEqual(leaves[0].opts, { active: false });
  assert.equal(leaves.length, 1);
  assert.deepEqual(opened, [output]);
});

test('failure preserves translated paragraphs and offers the original note for resuming', async () => {
  const { session, source, leaves, opened } = await fixture();
  await session.append('已经译好的段落', '中文标题');
  session.pause();
  const { view } = leaves[0];
  assert.equal(view.body.children[0].textContent, '已经译好的段落');
  await view.footer.children.at(-1).onclick();
  assert.deepEqual(opened, [source]);
});

test('closing the preview suppresses reopening on later batches and completion', async () => {
  const { session, workspace, output, leaves } = await fixture();
  const originalLeaf = workspace.activeLeaf;
  await session.append('第一段', '');
  const { view } = leaves[0];
  await view.onClose();
  workspace.setActiveLeaf(originalLeaf);
  await session.append('第二段', '');
  assert.equal(await session.complete(output), true);
  assert.equal(leaves.length, 1);
  assert.equal(view.body.childElementCount, 1);
  assert.equal(workspace.activeLeaf, originalLeaf);
});

test('switching notes before the first batch suppresses automatic opening', async () => {
  const { session, workspace, output, leaves } = await fixture();
  const originalLeaf = workspace.activeLeaf;
  workspace.setActiveLeaf({ view: { file: new TFile('Other') } });
  await session.append('第一段', '');
  workspace.setActiveLeaf(originalLeaf);
  await session.append('第二段', '');
  assert.equal(await session.complete(output), true);
  assert.equal(leaves.length, 0);
  assert.equal(workspace.activeLeaf, originalLeaf);
});

test('scroll position follows the visible paragraph after switching away from a preview', async () => {
  const { plugin, session, workspace, output, leaves } = await fixture();
  await session.append('第一段\n\n第二段', '标题');
  const { view } = leaves[0];
  view.contentEl.clientHeight = 400;
  view.contentEl.scrollTop = 100;
  view.contentEl.getBoundingClientRect = () => ({ top: 10 });
  view.body.querySelectorAll = () => [
    { textContent:'第一段', getBoundingClientRect: () => ({ bottom: 5 }) },
    { textContent:'第二段', getBoundingClientRect: () => ({ bottom: 75 }) },
  ];
  view.rememberPosition();
  workspace.setActiveLeaf({ view: { file: new TFile('Other') } });
  view.contentEl.clientHeight = 0;
  plugin.app.vault.cachedRead = async () => '---\ntitle: 第二段\n---\n\n第一段\n\n第二段';
  await session.complete(output);
  assert.deepEqual(leaves[0].opts, { active: false, eState: { scroll: 6 } });
});

test('cancellation keeps the partial preview and removes the busy status', async () => {
  const { session, leaves } = await fixture();
  await session.append('前半段', '译文');
  session.pause(true);
  const { view } = leaves[0];
  assert.match(view.footer.children[0].textContent, /已取消/);
  assert.equal(view.body.children[0].textContent, '前半段');
});

test('preview completion never replaces an unrelated file in the same leaf', async () => {
  const { session, output, leaves, opened } = await fixture();
  await session.append('前半段', '译文');
  leaves[0].view = { file: new TFile('Other') };
  await session.complete(output);
  assert.deepEqual(opened, []);
});

test('paragraph comparison resolves repeated text by editor cursor and opens the original', async () => {
  const { plugin, source, output, workspace, opened } = await fixture();
  const text = '---\ntitle: 相同\n---\n\n相同\n\n相同';
  workspace.activeLeaf.view = { file: output, editor: {
    getValue: () => text, getSelection: () => '', getCursor: () => ({}), posToOffset: () => text.length - 1,
  }};
  plugin.translationFor = async () => ({ sourcePath: source.path, pairs: [
    { source: 'Same', translation: '相同' }, { source: 'Identical', translation: '相同' },
  ] });
  await QuickZh._test.compareParagraph(plugin);
  const { modal } = plugin.app;
  assert.equal(modal.contentEl.children[1].textContent, 'Identical');
  await modal.contentEl.children.at(-1).onclick();
  assert.deepEqual(opened, [source]);
});

test('comparison can use a reading-view selection without Markdown markers', async () => {
  const { plugin, source, output, workspace } = await fixture();
  workspace.activeLeaf.view = { file: output, getMode: () => 'preview',
    containerEl: { ownerDocument: { getSelection: () => '第二 段' } } };
  plugin.app.vault.cachedRead = async () => '第一段\n\n**第二**段';
  plugin.translationFor = async () => ({ sourcePath: source.path, pairs: [
    { source: 'One', translation: '第一段' }, { source: 'Two', translation: '**第二**段' },
  ] });
  await QuickZh._test.compareParagraph(plugin);
  assert.equal(plugin.app.modal.contentEl.children[1].textContent, 'Two');
});

test('a paragraph without a match still offers the source', async () => {
  const { plugin, source, output, workspace, opened } = await fixture();
  workspace.activeLeaf.view = { file: output, getMode: () => 'preview',
    containerEl: { ownerDocument: { getSelection: () => '新加' } } };
  plugin.app.vault.cachedRead = async () => '第一段\n\n新加的一段';
  plugin.translationFor = async () => ({ sourcePath: source.path, pairs: [
    { source: 'One', translation: '第一段' }, { source: null, translation: '新加的一段' },
  ] });
  await QuickZh._test.compareParagraph(plugin);
  const { modal } = plugin.app;
  assert.match(modal.contentEl.children[0].textContent, /找不到对应的原文段落/);
  await modal.contentEl.children.at(-1).onclick();
  assert.deepEqual(opened, [source]);
});
