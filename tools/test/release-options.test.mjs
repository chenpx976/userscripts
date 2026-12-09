import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { releaseOptions } from '../release-options.mjs';

const pkg = { slug: 'example', version: '1.2.3' };
const homepageURL = 'https://github.com/chenpx976/userscripts';
const latest = `${homepageURL}/releases/latest/download`;
const originalBuildNumber = process.env.USERSCRIPT_BUILD_NUMBER;

afterEach(() => {
  if (originalBuildNumber === undefined) delete process.env.USERSCRIPT_BUILD_NUMBER;
  else process.env.USERSCRIPT_BUILD_NUMBER = originalBuildNumber;
});

test('uses the package version locally and gives both artifacts stable release URLs', () => {
  delete process.env.USERSCRIPT_BUILD_NUMBER;

  assert.deepEqual(releaseOptions(pkg), {
    userscript: {
      version: '1.2.3',
      homepageURL,
      updateURL: `${latest}/example.meta.js`,
      downloadURL: `${latest}/example.user.js`,
    },
    build: { fileName: 'example.user.js', metaFileName: 'example.meta.js' },
  });
});

test('appends an increasing CI build number without changing the package version', () => {
  process.env.USERSCRIPT_BUILD_NUMBER = '42';
  assert.equal(releaseOptions(pkg).userscript.version, '1.2.3.42');
  process.env.USERSCRIPT_BUILD_NUMBER = '43';
  assert.equal(releaseOptions(pkg).userscript.version, '1.2.3.43');
});

test('rejects invalid CI build numbers', () => {
  for (const value of ['', '0', '01', '-1', '2.5', ' 4', '4\n', 'abc']) {
    process.env.USERSCRIPT_BUILD_NUMBER = value;
    assert.throws(() => releaseOptions(pkg), /USERSCRIPT_BUILD_NUMBER must be a positive integer/);
  }
});
