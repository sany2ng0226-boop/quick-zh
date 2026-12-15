const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const manifest = require('../manifest.json');

test('plugin version, compatibility map, package and changelog agree', () => {
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(manifest.version, require('../package.json').version);
  assert.equal(require('../versions.json')[manifest.version], manifest.minAppVersion);
  const changes = fs.readFileSync(path.join(__dirname, '../CHANGELOG.md'), 'utf8');
  assert.equal(changes.match(/^## (\d+\.\d+\.\d+)$/m)?.[1], manifest.version);
});

test('the technical reference lists the command IDs registered by this plugin', () => {
  const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
  const registered = Array.from(read('main.js').matchAll(/this\.addCommand\(\{\s*id:\s*'([^']+)'/g), m => manifest.id + ':' + m[1]);
  const documented = read('docs/commands.md').split('\n').filter(line => line.startsWith('| `')).map(line => line.split('`')[1]);
  assert.ok(registered.length > 0);
  assert.deepEqual(documented.sort(), registered.sort());
});
