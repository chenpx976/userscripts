import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { format } from 'prettier';
import prettierOptions from '../.prettierrc.json' with { type: 'json' };

const scriptsDir = fileURLToPath(new URL('../scripts/', import.meta.url));
const matchPattern =
  /^(?:https?|\*):\/\/(?:\*|(?:\*\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*)\/[^\s\p{Cc}\\#]*$/iu;

/** @typedef {{ slug: string, name: string, match: string }} ScriptSpec */

/** @param {ScriptSpec} spec */
export async function createScript(spec, base = scriptsDir) {
  const { slug, name, match } = spec;
  if (typeof slug !== 'string' || slug.length > 214 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error('脚本目录名只能使用小写英文字母、数字和连字符。');
  }
  if (typeof name !== 'string' || !name.trim() || /[\p{Cc}\u2028\u2029]/u.test(name)) {
    throw new Error('请用 --name 提供单行脚本名称。');
  }
  if (typeof match !== 'string' || !matchPattern.test(match)) {
    throw new Error('请用 --match 提供网页匹配规则，例如 https://example.com/*。');
  }

  const destination = join(base, slug);
  const files = {
    'package.json': JSON.stringify({
      name: slug,
      version: '1.0.0',
      private: true,
      type: 'module',
      scripts: { dev: 'vite', build: 'vite build', test: 'node --test' },
      devDependencies: { jsdom: '^26.1.0' },
    }),
    'vite.config.js': `
      import { defineConfig } from 'vite';
      import monkey from 'vite-plugin-monkey';
      import { releaseOptions } from '../../tools/release-options.mjs';
      import pkg from './package.json' with { type: 'json' };

      const release = releaseOptions({ slug: pkg.name, version: pkg.version });

      export const monkeyOptions = {
        entry: 'src/main.js',
        userscript: {
          ...release.userscript,
          name: ${JSON.stringify(name.trim())},
          namespace: 'https://github.com/chenpx976/userscript',
          match: [${JSON.stringify(match)}],
          'run-at': 'document-idle',
          grant: ['none'],
        },
        build: release.build,
      };

      export default defineConfig({ plugins: [monkey(monkeyOptions)] });
    `,
    'src/main.js': `
      export function markPage(document) {
        document.documentElement.setAttribute('data-${slug}', 'active');
      }

      if (typeof document !== 'undefined') markPage(document);
    `,
    'test/main.test.js': `
      import assert from 'node:assert/strict';
      import test from 'node:test';
      import { JSDOM } from 'jsdom';
      import { markPage } from '../src/main.js';

      test('marks the target page when the script runs', () => {
        const { document } = new JSDOM().window;
        markPage(document);
        assert.equal(document.documentElement.getAttribute('data-${slug}'), 'active');
      });
    `,
  };
  const formatted = await Promise.all(
    Object.entries(files).map(async ([filepath, source]) => [
      filepath,
      await format(source, { ...prettierOptions, filepath }),
    ]),
  );

  try {
    await mkdir(destination);
  } catch (error) {
    if (error.code === 'EEXIST')
      throw new Error(`脚本目录已存在：scripts/${slug}`, { cause: error });
    throw error;
  }

  try {
    await mkdir(join(destination, 'src'));
    await mkdir(join(destination, 'test'));
    for (const [filepath, source] of formatted) {
      await writeFile(join(destination, filepath), source, { flag: 'wx' });
    }
  } catch (error) {
    await rm(destination, { recursive: true, force: true });
    throw error;
  }
}

if (import.meta.main) {
  try {
    const { positionals, values } = parseArgs({
      allowPositionals: true,
      options: { name: { type: 'string' }, match: { type: 'string' } },
    });
    if (positionals.length !== 1) {
      throw new Error(
        "用法：npm run new -- <slug> --name '脚本名称' --match 'https://example.com/*'",
      );
    }
    const [slug] = positionals;
    await createScript({ slug, ...values });
    console.log(`已创建 scripts/${slug}。运行 npm install 更新工作区锁文件。`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
