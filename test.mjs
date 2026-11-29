import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

test('client registers its dependency, installs and disposes its stylesheet', async () => {
  let definition;
  let plugin;
  let cleanup;
  let selected;
  let attached = false;
  const style = { dataset: {}, remove() { attached = false; } };
  const code = await readFile(new URL('./client.js', import.meta.url), 'utf8');
  vm.runInNewContext(code, {
    window: { __ModuleLoader__: { load(value) { definition = value; } } },
    document: { createElement(tag) { assert.equal(tag, 'style'); return style; },
      head: { appendChild(node) { assert.equal(node, style); attached = true; } } }
  });
  assert.equal(definition.id, '@local/dsh-oled-theme');
  plugin = definition.factory();
  assert.equal(plugin.inject[0], 'theme');
  plugin.apply({ effect(fn) { cleanup = fn(); }, theme: { setTheme(id) { selected = id; } } });
  assert.equal(selected, 'dark');
  assert.equal(attached, true);
  assert.match(style.textContent, /body\[data-ds-dark-theme\]/);
  assert.match(style.textContent, /--dsw-alias-bg-base: #000/);
  assert.doesNotMatch(style.textContent, /--dsw-alias-(?:label|state|file-diff)-[^:]+:/);
  cleanup();
  assert.equal(attached, false);
});
