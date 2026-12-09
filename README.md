# 油猴脚本

**Seedog 网盘直链**在 `https://seedog.cc/link_start/` 下载页显示可点击、可复制的网盘链接，保留链接中的提取码。页面没有可用链接时，仍可按原来的提示扫码。

## 安装 Seedog 网盘直链

1. 安装 [Tampermonkey（油猴）](https://www.tampermonkey.net/) 和 Node.js 22.12 或更新版本。
2. 在项目根目录运行以下命令。

   ```sh
   npm ci
   npm run build
   ```

3. 在 Tampermonkey 菜单中选择「添加新脚本」，粘贴 `scripts/seedog-direct-link/dist/seedog-direct-link.user.js` 的全部内容，保存并启用脚本。
4. 刷新 Seedog 下载页，点击网盘地址打开链接，或点击「复制链接」。

## 开发和构建

`npm run dev` 启动 Seedog 脚本的 Vite 开发服务器。vite-plugin-monkey 会打开开发版的安装页，可在 Tampermonkey 中安装后刷新目标页面调试。

```sh
npm run dev --workspace seedog-direct-link
npm run build --workspace seedog-direct-link
npm test
```

在根目录运行 `npm run build` 会构建所有脚本。每个脚本的 `.user.js` 构建文件位于自己的 `dist/` 目录。

## 添加脚本

1. 在 `scripts/` 下新建目录，参考 `scripts/seedog-direct-link/` 创建 `package.json`、`vite.config.js` 和 `src/main.js`。
2. 在 `package.json` 中设置唯一的 `name` 和脚本 `version`，保留 `dev` 和 `build` 命令。
3. 在 `vite.config.js` 中设置脚本名称、匹配地址和 `build.fileName`。把脚本代码写入 `src/main.js`。
4. 在根目录运行 `npm install` 更新 `package-lock.json`，再用 `npm run build --workspace <name>` 构建新脚本。
