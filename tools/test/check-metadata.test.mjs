import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkMetadata } from '../check-metadata.mjs';

async function makeWorkspace(base, directory, { slug = directory, name = 'Example' } = {}) {
  const version = process.env.USERSCRIPT_BUILD_NUMBER
    ? `1.0.0.${process.env.USERSCRIPT_BUILD_NUMBER}`
    : '1.0.0';
  const homepage = 'https://github.com/chenpx976/userscripts';
  const latest = `${homepage}/releases/latest/download`;
  const metadata = `// ==UserScript==
// @name        ${name}
// @namespace   https://example.com/userscripts
// @version     ${version}
// @homepageURL ${homepage}
// @updateURL   ${latest}/${slug}.meta.js
// @downloadURL ${latest}/${slug}.user.js
// @match       https://example.com/*
// @grant       none
// @run-at      document-idle
// ==/UserScript==
`;
  const dir = join(base, directory);
  await mkdir(join(dir, 'dist'), { recursive: true });
  await writeFile(
    join(dir, 'package.json'),
    JSON.stringify({ name: slug, type: 'module', version: '1.0.0' }),
  );
  await writeFile(
    join(dir, 'vite.config.js'),
    `export const monkeyOptions = {
      userscript: {
        name: ${JSON.stringify(name)},
        namespace: 'https://example.com/userscripts',
        match: ['https://example.com/*'],
        grant: ['none'],
        'run-at': 'document-idle',
      },
    };`,
  );
  const userFile = join(dir, 'dist', `${slug}.user.js`);
  const metaFile = join(dir, 'dist', `${slug}.meta.js`);
  await writeFile(userFile, metadata);
  await writeFile(metaFile, metadata);
  return { userFile, metaFile, metadata };
}

test('requires a complete built header and reports metadata mismatches', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'userscript-metadata-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const { userFile, metaFile, metadata } = await makeWorkspace(base, 'example');

  await rm(userFile);
  await assert.rejects(checkMetadata(base), /example: example\.user\.js: ENOENT/);
  await writeFile(userFile, metadata.replace('// ==/UserScript==', ''));
  await assert.rejects(checkMetadata(base), /example: example\.user\.js: missing or incomplete/);
  await writeFile(userFile, metadata.replace('1.0.0', '2.0.0'));
  await assert.rejects(checkMetadata(base), /@version expected.*1\.0\.0.*found.*2\.0\.0/);
  await writeFile(userFile, metadata);

  await rm(metaFile);
  await assert.rejects(checkMetadata(base), /example: example\.meta\.js: ENOENT/);
  await writeFile(metaFile, metadata.replace('1.0.0', '2.0.0'));
  await assert.rejects(checkMetadata(base), /example\.meta\.js: @version expected/);
  await writeFile(
    metaFile,
    metadata.replace('releases/latest/download', 'releases/download/build-1'),
  );
  await assert.rejects(checkMetadata(base), /example\.meta\.js: @updateURL expected/);
  await writeFile(metaFile, metadata);
  assert.equal(await checkMetadata(base), 1);
});

test('rejects duplicate installed identities across separate workspaces', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'userscript-identity-'));
  t.after(() => rm(base, { recursive: true, force: true }));

  for (const slug of ['example-a', 'example-b']) {
    await makeWorkspace(base, slug);
  }

  await assert.rejects(checkMetadata(base), /duplicate @namespace and @name/);
});

test('rejects release asset name collisions across different installed identities', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'userscript-assets-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  await makeWorkspace(base, 'example-a', { slug: 'same', name: 'First' });
  await makeWorkspace(base, 'example-b', { slug: 'same', name: 'Second' });

  await assert.rejects(checkMetadata(base), /duplicate release asset same\.user\.js/);
});
