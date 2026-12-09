import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { findPanLink, showDirectLink } from '../src/main.js';

const shareUrl = 'https://pan.baidu.com/s/example?pwd=abcd&source=seedog';

function makePage(script = `var panLink = "${shareUrl}";`) {
  return new JSDOM(`
    <div class="content">
      <p class="link-start"></p>
      <div class="mobile-pan" style="display: inline-block"><div id="qrcode"></div></div>
      <p class="pc-tip">请使用手机扫码</p>
      <p class="pc-tip">请使用百度网盘打开</p>
    </div>
    <script>
      ${script}
    </script>
  `).window;
}

test('reads a quoted destination and keeps the extraction code in the URL', () => {
  const { document } = makePage(`var panLink = '${shareUrl}';`);
  assert.equal(findPanLink(document)?.href, shareUrl);
});

test('rejects unsafe URLs, non-literal values, and missing data', () => {
  const scripts = [
    'var panLink = "javascript:alert(1)";',
    'var panLink = "data:text/plain,hello";',
    'var panLink = "https://name:password@pan.baidu.com/";',
    'var panLink = "//pan.baidu.com/share";',
    'var panLink = "https://";',
    'var panLink = "https://pan.baidu.com/" + shareId;',
    'var panLink = "https://pan.baidu.com/"\n + shareId;',
    'var anotherLink = "https://pan.baidu.com/";',
    '',
  ];

  for (const script of scripts) {
    assert.equal(findPanLink(makePage(script).document), null, script);
  }
});

test('mounts one clickable link, hides the QR and instructions, and copies the full URL', async () => {
  const { document, navigator } = makePage();
  let copied;
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (value) => { copied = value; } },
  });

  showDirectLink(document);
  showDirectLink(document);

  const links = document.querySelectorAll('.content a');
  assert.equal(links.length, 1);
  assert.equal(links[0].href, shareUrl);
  assert.equal(links[0].textContent, shareUrl);
  assert.equal(document.querySelector('.mobile-pan').style.display, 'none');
  for (const tip of document.querySelectorAll('.pc-tip')) {
    assert.equal(tip.style.display, 'none');
  }

  document.querySelector('button').click();
  await Promise.resolve();
  assert.equal(copied, shareUrl);
  assert.equal(document.querySelector('[role="status"]').textContent, '已复制');
});

test('keeps the QR and instructions visible when the destination is missing', () => {
  const { document } = makePage('');
  showDirectLink(document);

  assert.equal(document.querySelector('.content a'), null);
  assert.equal(document.querySelector('.mobile-pan').style.display, 'inline-block');
  for (const tip of document.querySelectorAll('.pc-tip')) {
    assert.equal(tip.style.display, '');
  }
});

test('keeps the QR visible when the destination could come from a block comment', () => {
  const { document } = makePage(`/*
    var panLink = "https://pan.baidu.com/s/stale";
  */
  var panLink = "${shareUrl}";`);

  showDirectLink(document);

  assert.equal(document.querySelector('.content a'), null);
  assert.equal(document.querySelector('.mobile-pan').style.display, 'inline-block');
});

test('offers manual copying when the clipboard is unavailable or rejects the write', async () => {
  const clipboards = [
    undefined,
    { writeText: async () => { throw new Error('Clipboard denied'); } },
  ];

  for (const clipboard of clipboards) {
    const { document, navigator } = makePage();
    Object.defineProperty(navigator, 'clipboard', { value: clipboard });
    showDirectLink(document);

    document.querySelector('button').click();
    await Promise.resolve();
    assert.match(document.querySelector('[role="status"]').textContent, /复制失败.*手动复制/);
    assert.equal(document.querySelector('.content a').href, shareUrl);
  }
});
