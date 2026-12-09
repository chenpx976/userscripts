import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkMetadata } from '../check-metadata.mjs';

const metadata = `// ==UserScript==
// @name        Example
// @namespace   https://example.com/userscripts
// @version     1.0.0
// @match       https://example.com/*
// @grant       none
// @run-at      document-idle
// ==/UserScript==
`;

async function makeWorkspace(base, slug) {
  const dir = join(base, slug);
  await mkdir(join(dir, 'dist'), { recursive: true });
  await writeFile(
    join(dir, 'package.json'),
    JSON.stringify({ name: slug, type: 'module', version: '1.0.0' }),
  );
  await writeFile(
    join(dir, 'vite.config.js'),
    `export const monkeyOptions = {
      userscript: {
        name: 'Example',
        namespace: 'https://example.com/userscripts',
        match: ['https://example.com/*'],
        grant: ['none'],
        'run-at': 'document-idle',
      },
    };`,
  );
  return join(dir, 'dist', `${slug}.user.js`);
}

test('requires a complete built header and reports metadata mismatches', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'userscript-metadata-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const artifact = await makeWorkspace(base, 'example');

  await assert.rejects(checkMetadata(base), /example:.*ENOENT.*example\.user\.js/);
  await writeFile(artifact, metadata.replace('// ==/UserScript==', ''));
  await assert.rejects(checkMetadata(base), /example: missing or incomplete/);
  await writeFile(artifact, metadata.replace('1.0.0', '2.0.0'));
  await assert.rejects(checkMetadata(base), /example: @version expected.*1\.0\.0.*found.*2\.0\.0/);
  await writeFile(artifact, metadata);
  assert.equal(await checkMetadata(base), 1);
});

test('rejects duplicate installed identities across separate workspaces', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'userscript-identity-'));
  t.after(() => rm(base, { recursive: true, force: true }));

  for (const slug of ['example-a', 'example-b']) {
    await writeFile(await makeWorkspace(base, slug), metadata);
  }

  await assert.rejects(checkMetadata(base), /duplicate @namespace and @name/);
});
