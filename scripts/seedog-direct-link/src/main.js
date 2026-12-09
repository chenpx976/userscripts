const panLinkDeclaration =
  /^\s*(?:var|let|const)\s+panLink\s*=\s*(?:"([^"\\\r\n]+)"|'([^'\\\r\n]+)')\s*(?:;|(?![\s\S]))/m;
const panelId = 'seedog-direct-link';

export function findPanLink(document) {
  for (const script of document.querySelectorAll('script:not([src])')) {
    const source = script.textContent;
    if (source.includes('/*')) continue;

    const declaration = panLinkDeclaration.exec(source);
    if (!declaration) continue;

    const literal = declaration[1] ?? declaration[2];
    if (!/^https?:\/\//i.test(literal)) continue;

    try {
      const url = new URL(literal);
      if (!url.username && !url.password) return url;
    } catch {
      continue;
    }
  }

  return null;
}

export function showDirectLink(document) {
  if (document.getElementById(panelId)) return;

  const placeholder = document.querySelector('.content .link-start');
  if (!placeholder) return;

  const url = findPanLink(document);
  if (!url) return;

  const panel = document.createElement('div');
  panel.id = panelId;

  const link = document.createElement('a');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = url.href;
  link.style.overflowWrap = 'anywhere';

  const actions = document.createElement('p');
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = '复制链接';

  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  status.style.marginInlineStart = '0.5em';

  copy.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await document.defaultView.navigator.clipboard.writeText(url.href);
      status.textContent = '已复制';
    } catch {
      status.textContent = '复制失败，请手动复制上方链接。';
    }
  });

  actions.append(copy, status);
  panel.append(link, actions);
  placeholder.after(panel);

  const content = placeholder.closest('.content');
  for (const element of content.querySelectorAll('.mobile-pan, .pc-tip')) {
    element.style.setProperty('display', 'none', 'important');
  }
}

if (typeof document !== 'undefined') showDirectLink(document);
