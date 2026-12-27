# 贡献指南

欢迎提供能复现的问题、测试用例和改进建议。提交问题前，先删除日志中的密钥、会话标识、用户名、文件路径和私人对话内容。

## 本地开发

0.2.0 起同步维护 src/review.js（独立复核）和 src/prices.js（计费插件价表快照）。使用包含对应 DSH 依赖的项目目录运行 node scripts/check-dsh.mjs <目录>，仅进行离线接口联测。

使用 Node.js 24 或 26 和 npm。若还要运行 Harness，请同时满足所安装 Harness 版本的 Node.js 要求。

```sh
npm ci
npm test
npm run build
npm run check
npm pack
```

| 路径 | 用途 |
| --- | --- |
| `index.js`、`cordis.patch.yml` | Harness 宿主入口与插件注册 |
| `src/host.js` | 会话开关、消息调度和清理 |
| `src/policy.js` | 模型指令与继续条件 |
| `src/ui.js` | 输入框中的 ∞ 开关 |
| `scripts/build.mjs` | 生成可直接加载的 `client.js` |
| `tests/` | 宿主行为、续跑条件与包入口测试 |
| `docs/images/` | 使用模拟数据制作的界面截图 |
| `.github/workflows/ci.yml` | 运行测试、检查生成文件并构建安装包 |

`npm run check` 会检查浏览器入口是否与源文件一致。修改 `src/ui.js` 后请重新构建。修改自动续跑条件时，请同时添加触发和不触发的测试。不要提交本地 Harness 配置或真实模型请求记录。

## 提交变更

1. 从 `main` 建立分支，保持一次变更只解决一个问题。
2. 尽量保留原生输入框、附件和停止行为。新功能需要说明是否会增加模型调用次数。
3. 提交前运行 `npm run check`。界面变更请附模拟数据截图，说明测试过的 Harness 版本和平台。
4. 在 Pull Request 中说明用户能观察到的变化、验证步骤和已知限制。

## 维护者打包

同步更新 `package.json`、`package-lock.json` 和 `CHANGELOG.md`。从干净检出目录运行 `npm ci`、`npm run check` 和 `npm pack`。安装生成的 `.tgz` 后，检查首次打开、开启、正常结束、中途关闭和重启。可以将验证后的 `.tgz` 附到对应版本的 GitHub Release。

`private: true` 用于避免误发到 npm，不影响在 GitHub 分享源码和分发本地安装包。工作流只上传构建产物，不创建公开 Release。
