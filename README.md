# 油猴脚本

**Seedog 网盘直链**在 Seedog 下载页显示可点击、可复制的网盘链接，并保留链接中的提取码。页面没有可用链接时，可以按原来的提示扫码。

## 安装 Seedog 网盘直链

1. 安装 [Tampermonkey（油猴）](https://www.tampermonkey.net/)。
2. 在 GitHub 的 **Actions** 页面打开默认分支上成功的 **Check userscripts** 运行，下载并解压 **userscripts** 构建产物。也可以按下面的开发步骤自行构建安装文件。
3. 在 Tampermonkey 菜单中选择「添加新脚本」，粘贴 `seedog-direct-link.user.js` 的全部内容，保存并启用脚本。
4. 刷新 Seedog 下载页，点击网盘地址打开链接，或点击「复制链接」。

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

`npm run build` 构建所有脚本。每个工作区的安装文件位于自己的 `dist/` 目录，例如 `scripts/seedog-direct-link/dist/seedog-direct-link.user.js`。`npm run check` 检查格式和 ESLint 规则，运行测试，构建脚本并核对安装文件的元数据。运行 `npm run format` 可以修正格式。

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

新工作区位于 `scripts/example-helper/`。修改 `src/main.js` 和对应测试，在 `package.json` 更新版本，在 `vite.config.js` 导出的 `monkeyOptions` 中维护脚本元数据。显式列出脚本用到的所有 `grant`，无需权限时填写 `['none']`。提交新工作区时一并提交更新后的 `package-lock.json`。
