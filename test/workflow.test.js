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
  return { TFile, Modal, Plugin: class {}, PluginSettingTab: class {}, addIcon() {},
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
    async create(path, text) {
      const file = Object.assign(new TFile(path), {text});
      files.push(file);
      return file;
    },
  };
  const w = { current:source, getActiveFile: () => w.current, getLeaf: () => ({openFile(f) { w.current=f; }}) };
  const app = { vault, workspace:w, loadLocalStorage:k=>db.get(k), saveLocalStorage:(k,v)=>db.set(k,structuredClone(v)), prompts:[], answers:[] };
  async function start() {
    const plugin = new Plugin();
    plugin.app = app;
    plugin.loadData = async () => ({translateFilename:false});
    plugin.addCommand = plugin.addRibbonIcon = plugin.addSettingTab = () => {};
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
  app.answers.push('重新翻译并另存');
  await reloaded.run();
  assert.equal(files.length,3);
  assert.equal(files[2].path,'Source (中文) 1.md');
  assert.deepEqual(app.prompts,['翻译前确认','已有译文','已有译文']);
});

test('paragraph lookup tracks renames and rejects stale positions',async () => {
  const {p,app,files,source} = await setup();
  app.answers.push('开始翻译');
  await p.run();
  const out=files[1];
  source.path='Renamed.md';
  p.updatePaths(source,'Source.md');
  const result=await p.translationFor(out);
  assert.equal(result.sourcePath,'Renamed.md');
  assert.deepEqual(result.pairs.map(t=>t.source),['First','Next']);
  assert.deepEqual(result.pairs.map(t=>t.translation),['译First','译Next']);
  out.text+=' changes';
  assert.deepEqual((await p.translationFor(out)).pairs,[]);
  p.updatePaths(source);
  assert.equal(await p.translationFor(out),null);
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
