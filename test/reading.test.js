const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

const load = Module._load;
Module._load = function (name, ...args) {
  if (name !== 'obsidian') return load.call(this, name, ...args);
  return { Plugin: class {}, PluginSettingTab: class {}, addIcon() {} };
};
const { paragraphAt, claimsReadingMenu } = require('../main.js')._test;
Module._load = load;

const pairs = [{ source: 'first' }, { source: 'second' }, { source: 'third' }];
const text = '---\n译自: "[[Source]]"\n---\n\n**相同**\n\n开头 [[Notes|笔记]] 和 [资料](a(b).md) 结尾。\n\n相同';

test('reading view matches a complete paragraph across rendered links and emphasis', () => {
  assert.equal(paragraphAt(pairs, text, null, '', { paragraph: '开头 笔记 和 资料 结尾。' }), pairs[1]);
  assert.equal(paragraphAt(pairs, text, null, '笔记和资料结尾'), pairs[1]);
  assert.equal(paragraphAt(pairs, text, null, 'Notes'), null);
});

test('reading view uses the clicked section to distinguish repeated paragraphs', () => {
  const clicked = line => paragraphAt(pairs, text, null, '相同', { paragraph: '相同', line });
  assert.equal(clicked(4), pairs[0]);
  assert.equal(clicked(8), pairs[2]);
  assert.equal(clicked(6), null);
  assert.equal(clicked(undefined), null);
  assert.equal(paragraphAt(pairs, text, null, '相同'), null);
});

test('editing mode still uses the cursor and ignores ambiguous selection text', () => {
  assert.equal(paragraphAt(pairs, text, text.lastIndexOf('相同'), '相同'), pairs[2]);
  assert.equal(paragraphAt(pairs, text, text.indexOf('相同'), '相同'), pairs[0]);
});

test('reading menu leaves links, images and mobile to Obsidian', () => {
  const on = (hit, extra = {}) => ({ target: { closest: sel => sel.split(', ').includes(hit) ? {} : null }, ...extra });
  assert.equal(claimsReadingMenu(on('p'), false), true);
  for (const hit of ['a', 'img', '.internal-embed', '.tag']) assert.equal(claimsReadingMenu(on(hit), false), false, hit);
  assert.equal(claimsReadingMenu(on('p', { shiftKey: true }), false), false);
  assert.equal(claimsReadingMenu(on('p', { defaultPrevented: true }), false), false);
  assert.equal(claimsReadingMenu(on('p'), true), false);
});
