import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';
import { releaseOptions } from '../../tools/release-options.mjs';
import pkg from './package.json' with { type: 'json' };

const release = releaseOptions({ slug: pkg.name, version: pkg.version });

export const monkeyOptions = {
  entry: 'src/main.js',
  userscript: {
    ...release.userscript,
    name: 'Seedog 网盘直链',
    namespace: 'https://github.com/chenpx976/userscript',
    description: '在 Seedog 下载页显示可点击、可复制的网盘地址。',
    match: ['https://seedog.cc/link_start/*'],
    'run-at': 'document-idle',
    grant: ['none'],
  },
  build: release.build,
};

export default defineConfig({ plugins: [monkey(monkeyOptions)] });
