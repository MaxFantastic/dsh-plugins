# dsh-plugins

Community plugins for DeepSeek Harness (DSH).  
面向 **DeepSeek Harness (DSH)** 的自研与社区插件合集仓库，采用多包 Monorepo 管理，支持通过 GitHub Release `.tgz` 预打包归档直接安装（免本地构建脚本）。

## 插件目录

| 插件 | 版本 | 简介 | 兼容 DSH | 直装包（Release `.tgz`） |
|---|---|---|---|---|
| [`dsh-codex-balance-ring`](./packages/dsh-codex-balance-ring/README.md) | `0.1.0` | 极简 Codex 风格左下角余额圆环（20 元满圈、中心菱形按北京时间峰谷红/绿着色、原生余额浮层） | `>=0.2.2-rc.1 <0.3.0-0` | [dsh-codex-balance-ring-0.1.0.tgz](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.0/dsh-codex-balance-ring-0.1.0.tgz) |

## 安装方式

### 方式一：DSH 桌面端 / Web UI（推荐）
1. 打开 **插件（Plugins） → 添加插件（Add Plugin）**。
2. 填入对应插件 Release 的 `.tgz` 下载链接，例如：
   ```text
   https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.0/dsh-codex-balance-ring-0.1.0.tgz
   ```
3. 点击安装并启用（部分 UI 注入插件需要刷新页面或重启客户端生效）。

### 方式二：命令行（`dsh web` / 自定义 profile）
```sh
dsh plugin --profile <profile> add https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.0/dsh-codex-balance-ring-0.1.0.tgz
```
> 注意：如果你使用 DSH Desktop 桌面客户端，请勿误装到 `--profile web`；桌面端建议在应用内或针对 `desktop` profile 安装。

## 开发与发布规范

1. 在 `packages/<plugin-name>/` 下创建插件目录，确保包名与目录名一致，并在 `package.json` 中声明 `main`、`exports`、`files`、`engines.dsh` 与 `dsh.bundle.patch`。
2. 提交前运行仓库校验脚本确认所有插件通过检查：
   ```sh
   node scripts/validate.mjs
   ```
3. **发布新版本**：更新目标插件 `packages/<plugin-name>/package.json` 的 `version` 后，推送格式为 `<plugin-name>-v<version>` 的 Git Tag（或在 GitHub Actions 中手动触发 `Release` 工作流）：
   ```sh
   git tag -a dsh-codex-balance-ring-v0.1.0 -m "Release dsh-codex-balance-ring v0.1.0"
   git push origin dsh-codex-balance-ring-v0.1.0
   ```
   GitHub Actions 会自动校验、`npm pack` 生成 `.tgz` 与 `.sha256` 并创建对应 GitHub Release。

## License

[MIT](./LICENSE)
