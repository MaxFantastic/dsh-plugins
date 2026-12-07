<div align="center">

<img src="./docs/assets/banner.svg" alt="dsh-plugins banner" width="100%" />

# dsh-plugins

**面向 DeepSeek Harness (DSH) 的社区与自研插件 Monorepo 合集**  
零构建步骤 · GitHub Release 预打包 `.tgz` 直装 · 原生桥接集成

<p>
  <a href="https://github.com/MaxFantastic/dsh-plugins/releases/tag/dsh-codex-balance-ring-v0.1.3">
    <img src="https://img.shields.io/badge/Release-dsh--codex--balance--ring%20v0.1.3-22c55e?style=for-the-badge&logo=github" alt="Latest Release" />
  </a>
  <a href="https://github.com/MaxFantastic/dsh-plugins/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/MaxFantastic/dsh-plugins/ci.yml?branch=main&style=for-the-badge&label=CI%20Validate" alt="CI Status" />
  </a>
  <img src="https://img.shields.io/badge/Node-%3E%3D22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node >=22" />
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="MIT License" />
  </a>
</p>

[插件目录](#-插件目录) · [快速安装](#-快速安装) · [插件亮点](#-核心插件亮点dsh-codex-balance-ring) · [开发与发布](#-开发与发布规范)

</div>

---

## 📦 插件目录

采用 `pnpm` 多包 Monorepo 结构管理，所有插件均通过 GitHub Actions 自动校验并打包为免构建 `.tgz` 归档，可直接在 DSH 客户端或命令行安装。

| 插件 | 当前版本 | 核心能力 | 兼容 DSH 版本 | 直装归档（Release） |
| :--- | :---: | :--- | :---: | :---: |
| [`dsh-codex-balance-ring`](./packages/dsh-codex-balance-ring/README.md) | `v0.1.3` | 左下角 38×38px 余额进度环、可自定义满圈上限、北京时间峰谷红/绿 DeepSeek 鲸鱼、原生余额浮层 | `>=0.2.2-rc.1 <0.3.0-0` | [下载 `.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.3/dsh-codex-balance-ring-0.1.3.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.3/dsh-codex-balance-ring-0.1.3.tgz.sha256) |
| [`dsh-dual-mode`](./packages/dsh-dual-mode/README.md) | `v0.2.0` | 可切换虚拟模型 `Dual-Mode`，设置页实时链路分配与首页模型栏双模型摘要展示 | `>=0.2.2-rc.1 <0.3.0-0` | [下载 `.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-dual-mode-v0.2.0/dsh-dual-mode-0.2.0.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-dual-mode-v0.2.0/dsh-dual-mode-0.2.0.tgz.sha256) |
| [`dsh-command-guard`](./packages/dsh-command-guard/README.md) | `v0.1.0` | 只读命令白名单自动放行、高危指令与敏感凭据路径硬拦截、改后自动语法校验钩子与实时规则测试器 | `>=0.2.2-rc.1 <0.3.0-0` | [下载 `.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-command-guard-v0.1.0/dsh-command-guard-0.1.0.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-command-guard-v0.1.0/dsh-command-guard-0.1.0.tgz.sha256) |
| [`dsh-project-memory`](./packages/dsh-project-memory/README.md) | `v0.1.0` | 透明跨会话工作区/全局记忆、`.dsh/memory.md` 镜像、`/remember` 命令、`project_memory` 工具与可视化管理 | `>=0.2.2-rc.1 <0.3.0-0` | [下载 `.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-project-memory-v0.1.0/dsh-project-memory-0.1.0.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-project-memory-v0.1.0/dsh-project-memory-0.1.0.tgz.sha256) |
| [`dsh-turn-notify`](./packages/dsh-turn-notify/README.md) | `v0.1.0` | 后台长回合完成、异常报错及等待审批/提问时的智能桌面通知与 Web Audio 轻提示音 | `>=0.2.2-rc.1 <0.3.0-0` | [下载 `.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-turn-notify-v0.1.0/dsh-turn-notify-0.1.0.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-turn-notify-v0.1.0/dsh-turn-notify-0.1.0.tgz.sha256) |

---

## ✨ 核心插件亮点：`dsh-codex-balance-ring`

- **极简左下角圆环触发器**：`38×38px` 纯图形进度环 + 中心 DeepSeek 鲸鱼图标。外圈固定中性灰，默认以 `20 元` 为满圈基准顺时针绘制，并可在浮层内点击「修改最大额度」随时自定义满圈上限。
- **北京时间（UTC+8）峰谷动态指示**（对齐 DeepSeek 官方最新峰谷定价规则）：
  - **峰值时段**（原价，红色 `#ef4444`）：仅限工作日周一至周五 `09:00–12:00` 与 `14:00–18:00`（不含中国法定节假日）
  - **谷值时段**（5 折，绿色 `#22c55e`）：其余全部时间（工作日 `12:00–14:00` / `18:00–次日 09:00`、周末全天、中国法定节假日全天）
- **原生风格余额浮层**：紧贴圆环右侧弹出，展示大号总余额（含充值 / 赠送明细）、当前峰谷计费状态胶囊、「修改最大额度」设置按钮，以及跳转官方用量页的「管理用量」入口。
- **零依赖纯 ESM**：直接对接 DSH 官方 `remote.account` 桥接接口，无需额外构建步骤（已在 DSH `0.2.2-rc.5` 实测）。

> **校验文件**：每个版本 Release 均附带 `.tgz.sha256` 校验文件，详见对应 [Release 页面](https://github.com/MaxFantastic/dsh-plugins/releases/tag/dsh-codex-balance-ring-v0.1.3)。

---

## 🚀 快速安装

### 方式一：DSH 桌面端 / Web UI（推荐）

1. 打开 **插件（Plugins） → 添加插件（Add Plugin）**。
2. 粘贴以下预打包 `.tgz` 下载地址：
   ```text
   https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.3/dsh-codex-balance-ring-0.1.3.tgz
   ```
3. 点击安装并启用（部分 UI 注入类插件需刷新页面或重启客户端后生效）。

### 方式二：命令行安装（`dsh web` / 指定 Profile）

```sh
dsh plugin --profile <profile> add https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.3/dsh-codex-balance-ring-0.1.3.tgz
```

> **提示**：如果你日常使用的是 **DSH Desktop 桌面客户端**，请勿误装到 `--profile web`；建议直接在桌面端内安装或指定 `desktop` profile。

---

## 🛠️ 开发与发布规范

<details>
<summary>点击展开：新增插件、本地校验与自动化发版流程</summary>

1. 在 `packages/<plugin-name>/` 下新建插件目录，保持包名与目录名一致，并在 `package.json` 中声明 `main`、`exports`、`files`、`engines.dsh` 与 `dsh.bundle.patch`。
2. 提交变更前在仓库根目录运行校验与打包检查：
   ```sh
   node scripts/validate.mjs
   node scripts/pack-plugin.mjs <plugin-name>
   ```
3. 更新目标插件的 `version` 后，推送 `<plugin-name>-v<version>` 格式的 Git Tag（或在 GitHub Actions 手动触发 `Release` 工作流）：
   ```sh
   git tag -a dsh-codex-balance-ring-v0.1.0 -m "Release dsh-codex-balance-ring v0.1.0"
   git push origin dsh-codex-balance-ring-v0.1.0
   ```
   GitHub Actions 会自动完成校验、`npm pack` 生成 `.tgz` 与 `.sha256` 并创建对应的 GitHub Release。

</details>

---

## 📄 License

本项目基于 [MIT License](./LICENSE) 开源。
