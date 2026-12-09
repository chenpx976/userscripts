import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createScript } from '../create-script.mjs';

const spec = { slug: 'example-helper', name: "Example's Helper", match: 'https://example.com/*' };

test('creates an independent workspace and leaves its files intact on a collision', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'userscript-new-'));
  t.after(() => rm(base, { recursive: true, force: true }));

  await createScript(spec, base);
  const dir = join(base, spec.slug);
  const manifestPath = join(dir, 'package.json');
  const manifest = await readFile(manifestPath, 'utf8');
  assert.deepEqual((await readdir(dir)).sort(), ['package.json', 'src', 'test', 'vite.config.js']);
  assert.equal(JSON.parse(manifest).name, spec.slug);
  const config = await readFile(join(dir, 'vite.config.js'), 'utf8');
  assert.match(config, /Example's Helper/);
  assert.match(config, /releaseOptions\(\{ slug: pkg\.name, version: pkg\.version \}\)/);
  assert.match(config, /\.\.\.release\.userscript/);
  assert.match(config, /build: release\.build/);
  assert.deepEqual(await readdir(join(dir, 'test')), ['main.test.js']);

  await assert.rejects(createScript({ ...spec, name: 'Duplicate' }, base), /脚本目录已存在/);
  assert.equal(await readFile(manifestPath, 'utf8'), manifest);
  assert.match(await readFile(join(dir, 'vite.config.js'), 'utf8'), /Example's Helper/);
});

test('rejects invalid slugs and metadata before touching the workspace directory', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'userscript-invalid-'));
  t.after(() => rm(base, { recursive: true, force: true }));

  await assert.rejects(createScript({ ...spec, slug: '../escape' }, base), /脚本目录名/);
  await assert.rejects(createScript({ ...spec, name: 'Title\n// @grant *' }, base), /脚本名称/);
  await assert.rejects(
    createScript({ ...spec, match: 'https://user@example.com/*' }, base),
    /匹配规则/,
  );
  assert.deepEqual(await readdir(base), []);
});
