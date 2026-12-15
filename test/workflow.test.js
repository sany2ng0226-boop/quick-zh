const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

class El {
  constructor(text) { this.text = text; this.children = []; }
  addClass() {}
  setText(t) { this.text = t; }
  createDiv() { return this.createEl(); }
  createEl(tag, opts) { const el = new El(opts?.text); this.children.push(el); return el; }
}

class Modal {
  constructor(app) { this.app = app; this.titleEl = new El(); this.contentEl = new El(); }
  close() { this.onClose(); }
  open() {
    this.app.prompts.push(this.titleEl.text);
    this.app.lines = this.contentEl.children.map(el => el.text).filter(Boolean);
    const answer = this.app.answers.shift();
    if (!answer) return this.close();
    const button = this.contentEl.children.at(-1).children.find(el => el.text === answer);
    assert.ok(button, answer);
    button.onclick();
  }
}

class TFile {
  constructor(path) { this.path = path; this.basename = path.slice(0, -3); this.parent = {path:'/'}; }
}

let requests = 0;
const load = Module._load;
Module._load = function(id, ...args) {
  if (id !== 'obsidian') return load.call(this, id, ...args);
  return { TFile, Modal, Platform: { isDesktopApp: true, isMacOS: true }, Plugin: class {}, PluginSettingTab: class {}, addIcon() {},
    Notice: class { hide() {} setMessage() {} },
    async requestUrl({url}) { requests++; return {json: [[['译' + new URL(url).searchParams.get('q')]]]}; },
  };
};
const Plugin = require('../main.js');
Module._load = load;

async function setup() {
  const source = new TFile('Source.md');
  source.text = '---\r\ntags: [a]\r\n---\r\n\r\nFirst\r\n\r\nNext';
  const files = [source], db = new Map();
  const vault = {
    getAbstractFileByPath: path => files.find(f => f.path === path),
    read: async f => f.text,
    getMarkdownFiles: () => files,
    async create(path, text) {
      const file = Object.assign(new TFile(path), {text});
      files.push(file);
      return file;
    },
    async modify(file, text) { file.text = text; },
  };
  // Stands in for Obsidian's index: reads the 译自 property from the file text.
  const metadataCache = {
    getFileCache: f => ({ frontmatter: { 译自: f.text.match(/^译自: "(.*)"$/m)?.[1] } }),
    getFirstLinkpathDest: link => files.find(f => f.path === link + '.md'),
    fileToLinktext: f => f.path.slice(0, -3),
  };
  const w = { current:source, getActiveFile: () => w.current, getLeaf: () => ({openFile(f) { w.current=f; }}) };
  const app = { vault, metadataCache, workspace:w, loadLocalStorage:k=>db.get(k), saveLocalStorage:(k,v)=>db.set(k,structuredClone(v)), prompts:[], answers:[] };
  async function start() {
    const plugin = new Plugin();
    plugin.app = app;
    plugin.loadData = async () => ({translateFilename:false});
    plugin.commands = new Map();
    plugin.addCommand = command => plugin.commands.set(command.id, command.callback);
    plugin.addRibbonIcon = plugin.addSettingTab = () => {};
    await plugin.onload();
    return plugin;
  }
  return {p:await start(),start,w,app,db,files,source};
}

test('first-use dismissal never dispatches content, consent is per engine', async () => {
  const { p, app, files } = await setup();
  const before = requests;
  await p.run();
  assert.equal(files.length,1);
  assert.equal(requests,before);
  app.answers.push('开始翻译');
  await p.run();
  assert.equal(files.length,2);
  assert.equal(await p.confirmProvider({provider:'deepseek'},files[0]),false);
  assert.deepEqual(app.prompts,['翻译前确认','翻译前确认','翻译前确认']);
});

test('repeat opens the saved copy across reload without a new request, explicit copy never overwrites',async () => {
  const {p,start,app,w,files,source,db} = await setup();
  app.answers.push('开始翻译');
  await p.run();
  const old = files[1], before = requests;
  assert.ok(!JSON.stringify([...db]).includes('First'));
  w.current=source;
  const reloaded=await start();
  app.answers.push('打开已有译文');
  await reloaded.run();
  assert.equal(w.current,old);
  assert.equal(requests,before);
  w.current=source;
  app.answers.push('另存一份');
  await reloaded.run();
  assert.equal(files.length,3);
  assert.equal(files[2].path,'Source (中文) 1.md');
  assert.deepEqual(app.prompts,['翻译前确认','已有译文','已有译文']);
});

test('translation links back to its source and survives renames',async () => {
  const {p,app,files,source} = await setup();
  app.answers.push('开始翻译');
  await p.run();
  const out=files[1];
  assert.equal(out.text,'---\ntags: [a]\n译自: "[[Source]]"\n---\n\n译First\n\n译Next\n');
  source.path='Renamed.md';
  p.updatePaths(source,'Source.md');
  const result=await p.translationFor(out);
  assert.equal(result.sourcePath,'Renamed.md');
  assert.deepEqual(result.pairs.map(t=>t.source),['First','Next']);
  assert.deepEqual(result.pairs.map(t=>t.translation),['译First','译Next']);
  p.updatePaths(source);
  assert.equal(await p.translationFor(out),null);
});

test('editing one paragraph keeps the others matched',async () => {
  const {p,app,files,source} = await setup();
  source.text='First\n\nMiddle\n\nNext';
  app.answers.push('开始翻译');
  await p.run();
  const out=files[1];
  out.text=out.text.replace('译Next','译Next 改过');
  assert.deepEqual((await p.translationFor(out)).pairs.map(t=>t.source),['First','Middle','Next']);
  out.text=out.text.replace('译First\n\n','译First\n\n我加的说明\n\n');
  assert.deepEqual((await p.translationFor(out)).pairs.map(t=>t.source),['First',null,'Middle',null]);
});

test('another device finds the translation through its 译自 property',async () => {
  const {p,start,app,w,db,files,source} = await setup();
  app.answers.push('开始翻译');
  await p.run();
  db.clear();
  const fresh=await start();
  assert.equal(fresh.sourceOf(files[1]),source);
  assert.deepEqual((await fresh.translationFor(files[1])).pairs.map(t=>t.source),['First','Next']);
  w.current=source;
  app.answers.push('打开已有译文');
  await fresh.run();
  assert.equal(w.current,files[1]);
  assert.equal(files.length,2);
});

test('an updated source can refresh the existing translation in place',async () => {
  const {p,app,w,files,source} = await setup();
  app.answers.push('开始翻译');
  await p.run();
  source.text=source.text.replace('Next','Later');
  w.current=source;
  app.answers.push('更新译文');
  await p.run();
  assert.equal(files.length,2);
  assert.match(files[1].text,/译Later/);
  assert.equal(app.prompts.at(-1),'原文已更新');
});

test('updating warns when the translation was edited by hand',async () => {
  const {p,app,w,files,source} = await setup();
  app.answers.push('开始翻译');
  await p.run();
  w.current=source;
  await p.run();
  assert.ok(!app.lines.some(line => line.includes('改过')));
  files[1].text+='\n我的批注\n';
  await p.run();
  assert.equal(app.prompts.at(-1),'已有译文');
  assert.ok(app.lines.some(line => line.includes('这份译文改过')));
  assert.equal(files.length,2);
});

test('opening an existing translation focuses its already open tab', async () => {
  const {p, app, w, files, source} = await setup();
  app.answers.push('开始翻译');
  await p.run();
  w.current = source;
  const leaf = { view: { file: files[1] } };
  w.getLeavesOfType = () => [leaf];
  w.getLeaf = () => assert.fail('unexpected new tab');
  w.revealLeaf = async () => {};
  w.setActiveLeaf = target => { w.current = target.view.file; };
  app.answers.push('打开已有译文');
  await p.run();
  assert.equal(w.current, files[1]);
});

test('missing keys go directly to settings without consent or a request', async () => {
  const {p, app} = await setup();
  const before = requests, opened = [];
  app.setting = { open() {}, openTabById(id) { opened.push(id); } };
  p.manifest = {id:'quick-zh'};
  for (const provider of ['deepl', 'deepseek', 'openai', 'claude']) {
    Object.assign(p.settings, {provider, [provider + 'Key']:'  '});
    await p.run();
  }
  assert.deepEqual(opened, Array(4).fill('quick-zh'));
  assert.equal(requests, before);
  assert.deepEqual(app.prompts, []);
});

test('nested output folders apply to copies only and updates preserve concurrent edits', async () => {
  const {p, app, files, source, w} = await setup();
  const made = [];
  app.vault.createFolder = async path => { made.push(path); };
  p.settings.outputFolder = '译文/阅读';
  app.answers.push('开始翻译');
  await p.run();
  assert.deepEqual(made, ['译文', '译文/阅读']);
  const output = files[1];
  assert.equal(output.path, '译文/阅读/Source (中文).md');
  w.current = source;
  source.text += '\n\nAdded';
  p.settings.outputFolder = 'Other';
  app.answers.push('更新译文');
  await p.run();
  assert.match(output.text, /Added/);
  assert.equal(files.length, 2);
  assert.equal(made.length, 2);
  w.current = source;
  app.vault.process = async (file, update) => {
    file.text = 'manual edit';
    file.text = update(file.text);
  };
  app.answers.push('更新译文');
  await p.run();
  assert.equal(output.text, 'manual edit');
});

test('folder paths stay inside the vault and preserve resolved local links', () => {
  const {outputDirectory, relocateLink} = Plugin._test;
  const file = {path:'A/Source.md'};
  for (const path of ['/tmp', '../escape', '.obsidian', 'A//B', 'C:\\temp'])
    assert.throws(() => outputDirectory(file, path));
  assert.equal(outputDirectory(file, '/'), '');
  assert.equal(outputDirectory(file, ''), 'A/');
  const resolve = path => relocateLink({getFirstLinkpathDest: () => ({path:'A/Field Notes.md'})}, file.path, 'B/C/', path);
  assert.equal(resolve('Field%20Notes.md#Heading'), '../../A/Field%20Notes.md#Heading');
  assert.equal(resolve('https://example.org'), 'https://example.org');
});

function loginStub(t, status, error = null, onCheck = () => {}) {
  const calls = [];
  t.mock.method(require('node:child_process'), 'execFile', (name, args, opts, done) => {
    calls.push([name, ...args]);
    assert.equal(opts.timeout, 5000);
    assert.equal(opts.env.OPENAI_API_KEY, undefined);
    const stdin = new (require('node:stream').PassThrough)();
    stdin.once('finish', () => {
      assert.equal(stdin.readableLength, 0);
      onCheck();
      done(error, '', status);
    });
    return {stdin};
  });
  return calls;
}

test('Codex is discoverable but inactive by default and cancel only checks login', async t => {
  const calls = loginStub(t, 'Logged in using ChatGPT');
  const {p, app, files, source} = await setup();
  source.extension = 'md';
  assert.equal(p.settings.provider, 'google');
  assert.deepEqual(calls, []);
  const before = requests;
  app.answers.push('取消');
  await p.commands.get('codex-once')();
  assert.deepEqual(calls, [['codex','login','status']]);
  assert.equal(files.length, 1);
  assert.equal(requests, before);
  assert.equal(p.settings.provider, 'google');
});

for (const [output, error, hint] of [
  ['Logged in using an API key', null, 'API Key'],
  ['Not logged in using ChatGPT', null, 'codex login'],
  ['Not logged in', new Error(), '尚未登录'],
  ['', {code:'ENOENT'}, '找不到'],
  ['', {killed:true}, '超时'],
]) {
  test('Codex check stops without fallback: ' + hint, async t => {
    const calls = loginStub(t, output, error);
    const {p, app, files, source} = await setup();
    source.extension = 'md';
    const before = requests;
    app.answers.push('关闭');
    await p.offerCodex();
    assert.ok(app.lines[0].includes(hint));
    assert.equal(calls.length, 1);
    assert.equal(requests, before);
    assert.equal(files.length, 1);
    assert.equal(p.settings.provider, 'google');
  });
}

test('a tab switch during login never sends the newly active note', async t => {
  const {p, app, source, w} = await setup();
  source.extension = 'md';
  loginStub(t, 'Logged in using ChatGPT', null, () => { w.current = new TFile('Other.md'); });
  app.answers.push('仅翻译这篇');
  p.run = () => assert.fail('unexpected translation');
  await p.offerCodex();
});
