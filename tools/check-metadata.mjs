import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { releaseOptions } from './release-options.mjs';

function parseMetadata(source) {
  const [start, ...lines] = source.split(/\r?\n/);
  const end = lines.findIndex((line) => line.trim() === '// ==/UserScript==');
  if (start.trim() !== '// ==UserScript==' || end < 0) {
    throw new Error('missing or incomplete UserScript metadata block');
  }

  const tags = new Map();
  for (const line of lines.slice(0, end)) {
    const field = /^\/\/\s+@([\w:-]+)(?:\s+(.*))?$/.exec(line.trim());
    if (!field) throw new Error(`malformed metadata line: ${line}`);
    const [, key, value = ''] = field;
    if (!tags.has(key)) tags.set(key, []);
    tags.get(key).push(value.trim());
  }
  return tags;
}

function verifyMetadata(source, expected) {
  const tags = parseMetadata(source);
  for (const [key, value] of Object.entries(expected)) {
    const expectedValues = [value].flat().sort();
    const actual = (tags.get(key) ?? []).sort();
    if (
      expectedValues.length === 0 ||
      expectedValues.some((item) => typeof item !== 'string' || !item.trim())
    ) {
      throw new Error(`missing or invalid configuration for @${key}`);
    }
    if (!isDeepStrictEqual(expectedValues, actual)) {
      throw new Error(
        `@${key} expected ${JSON.stringify(expectedValues)}, found ${JSON.stringify(actual)}`,
      );
    }
  }
}

export async function checkMetadata(scriptsDir) {
  const identities = new Map();
  const assetNames = new Map();
  const workspaces = await readdir(scriptsDir, { withFileTypes: true });
  for (const workspace of workspaces.filter((entry) => entry.isDirectory())) {
    const dir = join(scriptsDir, workspace.name);
    try {
      const pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'));
      const { monkeyOptions } = await import(pathToFileURL(join(dir, 'vite.config.js')));
      const { userscript } = monkeyOptions;
      const release = releaseOptions({ slug: pkg.name, version: pkg.version });
      const assetFiles = Object.values(release.build);
      const dist = join(dir, 'dist');
      const expectedFiles = new Set(assetFiles);
      for (const file of await readdir(dist)) {
        if (/\.(user|meta)\.js$/.test(file) && !expectedFiles.has(file)) {
          throw new Error(`unexpected release asset ${file}`);
        }
      }
      const expected = {
        ...release.userscript,
        name:
          typeof userscript.name === 'string'
            ? userscript.name
            : (userscript.name?.[''] ?? pkg.name),
        namespace: userscript.namespace,
        match: userscript.match,
        grant: userscript.grant,
        'run-at': userscript['run-at'],
      };
      for (const file of assetFiles) {
        if (assetNames.has(file)) {
          throw new Error(`duplicate release asset ${file} shared with ${assetNames.get(file)}`);
        }
        try {
          verifyMetadata(await readFile(join(dist, file), 'utf8'), expected);
        } catch (error) {
          throw new Error(`${file}: ${error.message}`, { cause: error });
        }
        assetNames.set(file, workspace.name);
      }

      const identity = JSON.stringify([expected.namespace, expected.name]);
      if (identities.has(identity)) {
        throw new Error(`duplicate @namespace and @name shared with ${identities.get(identity)}`);
      }
      identities.set(identity, workspace.name);
    } catch (error) {
      throw new Error(`${workspace.name}: ${error.message}`, { cause: error });
    }
  }
  return identities.size;
}

if (import.meta.main) {
  try {
    const count = await checkMetadata(fileURLToPath(new URL('../scripts/', import.meta.url)));
    console.log(`已验证 ${count} 个脚本的构建产物。`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
