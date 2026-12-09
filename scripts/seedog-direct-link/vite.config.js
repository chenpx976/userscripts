import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

export default defineConfig({
  plugins: [
    monkey({
      entry: 'src/main.js',
      userscript: {
        name: 'Seedog 网盘直链',
        namespace: 'https://github.com/chenpx976/userscript',
        description: '在 Seedog 下载页显示可点击、可复制的网盘地址。',
        match: ['https://seedog.cc/link_start/*'],
        'run-at': 'document-idle',
        grant: ['none'],
      },
      build: {
        fileName: 'seedog-direct-link.user.js',
      },
    }),
  ],
});
