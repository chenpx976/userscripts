# 油猴脚本

**Seedog 网盘直链**在 Seedog 下载页显示可点击、可复制的网盘链接，并保留链接中的提取码。页面没有可用链接时，可以按原来的提示扫码。

## 安装 Seedog 网盘直链

1. 安装 [Tampermonkey（油猴）](https://www.tampermonkey.net/)。
2. 打开[脚本安装链接](https://github.com/chenpx976/userscripts/releases/latest/download/seedog-direct-link.user.js)，在 Tampermonkey 中确认安装。
3. 刷新 Seedog 下载页，点击网盘地址打开链接，或点击「复制链接」。

如果以前是手动粘贴代码安装的，请通过上面的链接重新安装一次，让 Tampermonkey 记录更新地址。Tampermonkey 按设置的间隔检查新版本。开启自动安装后，脚本会在检查到新版本时更新。刷新 Seedog 下载页会运行已安装的版本。

## 发布更新

推送到 `main` 后，GitHub Actions 会运行检查，并将通过检查的最新提交发布到 [GitHub Releases](https://github.com/chenpx976/userscripts/releases/latest)。每次发布包含所有脚本的 `.user.js` 安装文件和 `.meta.js` 更新元数据。

发布版本号会在 `package.json` 的基础版本号后追加工作流运行编号，例如 `1.0.0.2`。日常改动无需修改基础版本号。升级基础版本时，请使用更高的版本号。本地构建使用基础版本号。

## 开发和构建

在项目根目录运行以下命令。项目使用 `.nvmrc` 指定的 Node.js 版本和 npm 11.12.1。

```sh
nvm install
npm install --global npm@11.12.1
npm ci
npm run dev --workspace seedog-direct-link
```

打开 Vite 输出的 `Local` 地址，在安装页面安装开发版脚本。刷新 Seedog 下载页调试。

```sh
npm run build --workspace seedog-direct-link
npm run check
```

`npm run build` 构建所有脚本。每个工作区的 `.user.js` 和 `.meta.js` 文件位于自己的 `dist/` 目录，例如 `scripts/seedog-direct-link/dist/`。`npm run check` 检查格式和 ESLint 规则，运行测试，构建脚本并核对两种文件的元数据。运行 `npm run format` 可以修正格式。

## 预览 Seedog 下载页

```sh
npm run build --workspace seedog-direct-link
npm run preview:seedog
```

在浏览器打开 `http://127.0.0.1:4173/`。测试页会直接加载刚构建的脚本，可以检查链接显示、复制按钮和扫码提示。

## 添加脚本

```sh
npm run new -- example-helper --name '网页助手' --match 'https://example.com/*'
npm install
npm run check
```

目录名使用小写英文字母、数字和连字符。`--match` 接受常见的网页匹配规则，例如 `https://example.com/*` 或 `*://*.example.com/*`。

新工作区位于 `scripts/example-helper/`。修改 `src/main.js` 和对应测试，在 `vite.config.js` 导出的 `monkeyOptions` 中维护脚本元数据。显式列出脚本用到的所有 `grant`，无需权限时填写 `['none']`。提交新工作区时一并提交更新后的 `package-lock.json`。
