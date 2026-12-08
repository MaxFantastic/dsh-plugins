<div align="center">

<img src="./docs/assets/banner.svg" alt="dsh-plugins 5-plugin suite banner" width="100%" />

# dsh-plugins

**面向 DeepSeek Harness (DSH) 的极简效率与安全插件 Monorepo**  
5 款零构建纯 ESM 插件 · GitHub Release 预打包 `.tgz` 直装 · 原生桥接与工业风设置界面

<p>
  <a href="#-插件目录">
    <img src="https://img.shields.io/badge/Plugins-5%20Ready-4D6BFE?style=for-the-badge" alt="5 Plugins" />
  </a>
  <a href="https://github.com/MaxFantastic/dsh-plugins/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/MaxFantastic/dsh-plugins/ci.yml?branch=main&style=for-the-badge&label=CI%20Validate" alt="CI Status" />
  </a>
  <img src="https://img.shields.io/badge/DSH-%3E%3D0.2.2--rc.1-22C55E?style=for-the-badge" alt="DSH Compatibility" />
  <img src="https://img.shields.io/badge/Node-%3E%3D22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node >=22" />
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="MIT License" />
  </a>
</p>

[插件目录](#-插件目录) · [功能亮点与界面预览](#-功能亮点与界面预览) · [快速安装](#-快速安装) · [开发与发布](#-开发与发布规范)

</div>

---

## 📦 插件目录

采用 `pnpm` 多包 Monorepo 结构管理，全部插件均为零构建纯 ESM，通过 GitHub Actions 自动校验并发布预打包 `.tgz` 归档，可直接在 DSH 客户端或命令行安装。

| 插件 | 分类 | 版本 | 核心能力 | 直装归档（Release） |
| :--- | :---: | :---: | :--- | :---: |
| <img src="./packages/dsh-codex-balance-ring/assets/icon.png" width="22" height="22" align="absmiddle" /> [`dsh-codex-balance-ring`](./packages/dsh-codex-balance-ring/README.md) | `usage` | `v0.1.3` | 左下角 38×38px 余额进度环、可自定义满圈上限、北京时间峰谷红/绿 DeepSeek 鲸鱼与原生余额浮层 | [`.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.3/dsh-codex-balance-ring-0.1.3.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.3/dsh-codex-balance-ring-0.1.3.tgz.sha256) |
| <img src="./packages/dsh-dual-mode/assets/icon.png" width="22" height="22" align="absmiddle" /> [`dsh-dual-mode`](./packages/dsh-dual-mode/README.md) | `model` | `v0.2.0` | 可切换虚拟模型 `Dual-Mode`，设置页实时配置思考 / 工人模型，首页模型栏双模型链路摘要 | [`.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-dual-mode-v0.2.0/dsh-dual-mode-0.2.0.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-dual-mode-v0.2.0/dsh-dual-mode-0.2.0.tgz.sha256) |
| <img src="./packages/dsh-command-guard/assets/icon.png" width="22" height="22" align="absmiddle" /> [`dsh-command-guard`](./packages/dsh-command-guard/README.md) | `security` | `v0.1.0` | 只读白名单自动放行、高危指令与敏感凭据路径硬拦截、改后自动语法校验钩子与实时规则演练 | [`.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-command-guard-v0.1.0/dsh-command-guard-0.1.0.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-command-guard-v0.1.0/dsh-command-guard-0.1.0.tgz.sha256) |
| <img src="./packages/dsh-project-memory/assets/icon.png" width="22" height="22" align="absmiddle" /> [`dsh-project-memory`](./packages/dsh-project-memory/README.md) | `memory` | `v0.1.0` | 跨会话工作区与全局记忆、`.dsh/memory.md` 双向镜像、`/remember` 指令、`project_memory` 工具与可视化管理 | [`.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-project-memory-v0.1.0/dsh-project-memory-0.1.0.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-project-memory-v0.1.0/dsh-project-memory-0.1.0.tgz.sha256) |
| <img src="./packages/dsh-turn-notify/assets/icon.png" width="22" height="22" align="absmiddle" /> [`dsh-turn-notify`](./packages/dsh-turn-notify/README.md) | `notify` | `v0.1.0` | 后台长回合完成、会话报错与等待审批/提问时发送桌面通知，默认仅失焦打扰并内置 Web Audio 提示音 | [`.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-turn-notify-v0.1.0/dsh-turn-notify-0.1.0.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-turn-notify-v0.1.0/dsh-turn-notify-0.1.0.tgz.sha256) |
| <img src="./packages/dsh-eye-care/assets/icon.png" width="22" height="22" align="absmiddle" /> [`dsh-eye-care`](./packages/dsh-eye-care/README.md) | `theme` | `v0.1.0` | 独立柔和暖色护眼模式开关，不改动原有默认外观且关闭即刻完整恢复，自动记住个人选择 | [`.tgz`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-eye-care-v0.1.0/dsh-eye-care-0.1.0.tgz) · [`.sha256`](https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-eye-care-v0.1.0/dsh-eye-care-0.1.0.tgz.sha256) |

---

## ✨ 功能亮点与界面预览

### 1. `dsh-codex-balance-ring` — 极简余额圆环与峰谷指示
- **左下角 `38×38px` 图形触发器**：外圈固定中性灰顺时针绘制剩余额度比例（默认 `20 元` 满圈），支持在浮层内点击 **「修改最大额度」** 自定义满圈基准。
- **北京时间（UTC+8）峰谷动态指示**：工作日 `09:00–12:00` 与 `14:00–18:00`（不含中国法定节假日）中心 DeepSeek 鲸鱼显示峰值红色 `#ef4444`；其余时段、周末及节假日显示 5 折谷值绿色 `#22c55e`。

<details>
<summary>查看界面预览（余额圆环与原生浮层）</summary>
<br/>
<img src="./packages/dsh-codex-balance-ring/assets/screenshot-1.png" alt="dsh-codex-balance-ring preview" width="88%" />
</details>

### 2. `dsh-dual-mode` — 双模型阶段调度
- **零侵入虚拟模型**：在模型选择器切到 `Dual-Mode` 才生效，支持 **原生 Plan Mode 联动**（规划阶段走思考模型，批准后切给工人模型）与 **Auto-Orchestrator** 双向交接工具。
- **实时配置与药丸标签**：专属侧边栏设置图标、互换思考/工人模型按钮，首页输入框直接展示活跃的 `Planner → Worker` 路由摘要。

<details>
<summary>查看界面预览（Dual-Mode 设置页与模型胶囊）</summary>
<br/>
<img src="./packages/dsh-dual-mode/assets/screenshot-1.png" alt="dsh-dual-mode preview" width="88%" />
</details>

### 3. `dsh-command-guard` — 命令安全守卫与改后自动校验
- **故障关闭双层拦截**：组合 `ctx.tools.guard` 与 `tools/pre-execute`，硬拦截 `.env`、`.credentials.yaml`、`.ssh` 私钥、`*.pem/*.key` 及 `rm -rf /`、`git reset --hard`、`git push --force` 等高危指令（放行 `.env.example` 与 `.pub`）。
- **只读白名单 & 改后自动检查**：严格拒绝管道/重定向/`&&`/`$(...)` 注入后的纯只读指令自动放行；文件编辑完成后通过 `tools/post-execute` 自动校验 `.js`/`.mjs`/`.cjs`、`.json`、`.py` 及自定义命令，设置页支持**实时 Dry-Run 测试**。

<details>
<summary>查看界面预览（Command Guard 规则测试与钩子设置）</summary>
<br/>
<img src="./packages/dsh-command-guard/assets/screenshot-1.png" alt="dsh-command-guard preview" width="88%" />
</details>

### 4. `dsh-project-memory` — 透明可控的跨会话项目记忆
- **工作区自动隔离**：向上识别 `.git` / `package.json` 等项目根路径并区分 `Global` 偏好，按架构约定 / 踩坑避雷 / 编码偏好 / 关键决策分类，受严格条数与字符预算控制（无记忆时零提示词开销）。
- **可读 `.dsh/memory.md` 镜像**：仅在项目存在记忆时生成工作区 Markdown 文件并兼读手工增补，支持 `/remember` 快捷指令、可开关 `project_memory` 工具与设置页内联编辑。

<details>
<summary>查看界面预览（Project Memory 预算表与条目管理）</summary>
<br/>
<img src="./packages/dsh-project-memory/assets/screenshot-1.png" alt="dsh-project-memory preview" width="88%" />
</details>

### 5. `dsh-turn-notify` — 后台长回合完成与审批提醒
- **精准不打扰**：订阅 `uiSession.sessionStatus` 与 `api-session/error`，默认仅在应用窗口失焦/后台时提醒，支持长回合最短耗时门槛（默认 `15s`）与全局冷却防刷屏；等待审批或提问时**即时提醒**。
- **零依赖 Web Audio 提示音**：内置 `Chime`、`Glass`、`Pulse` 三种柔和合成音色与可调音量，设置页支持一键发送测试通知试听。

<details>
<summary>查看界面预览（Turn Notify 权限状态、触发条件与提示音设置）</summary>
<br/>
<img src="./packages/dsh-turn-notify/assets/screenshot-1.png" alt="dsh-turn-notify preview" width="88%" />
</details>

### 6. `dsh-eye-care` — 独立柔和暖色护眼开关
- **独立无侵入开关**：不新增日/夜间模式，关闭时完全保留原有默认外观；开启即通过原生 `ctx.theme.overrideTokens` 叠加柔和暖色护眼面板（浅色暖米纸 `#F5EFE4` / 深色暖炭褐 `#1F1C17`），保持文字与按钮清晰可读。
- **即关即恢复 & 偏好记忆**：关闭立即撤回全部覆盖变量；支持 **设置 → 通用设置**、**设置 → 护眼模式** 与 `/eyecare` 指令三处同步开关并记住选择。

<details>
<summary>查看界面预览（Eye-Care 护眼暖色与通用设置快捷入口）</summary>
<br/>
<img src="./packages/dsh-eye-care/assets/screenshot-1.png" alt="dsh-eye-care preview" width="88%" />
</details>

---

## 🚀 快速安装

### 方式一：DSH 桌面端 / Web UI（推荐）

打开 **插件（Plugins） → 添加插件（Add Plugin）**，按需粘贴对应插件的预打包 `.tgz` 地址安装并启用即可（部分 UI 注入类插件启用后需刷新或重启客户端）：

```text
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.3/dsh-codex-balance-ring-0.1.3.tgz
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-dual-mode-v0.2.0/dsh-dual-mode-0.2.0.tgz
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-command-guard-v0.1.0/dsh-command-guard-0.1.0.tgz
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-project-memory-v0.1.0/dsh-project-memory-0.1.0.tgz
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-turn-notify-v0.1.0/dsh-turn-notify-0.1.0.tgz
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-eye-care-v0.1.0/dsh-eye-care-0.1.0.tgz
```

### 方式二：命令行安装（指定 Profile）

```sh
dsh plugin --profile <profile> add <上述任意 .tgz 下载地址>
```

> **提示**：如果日常使用 **DSH Desktop 桌面客户端**，建议直接在桌面端内安装，或确认命令行 `--profile` 与桌面端配置目录一致。

---

## 🛠️ 开发与发布规范

<details>
<summary>点击展开：新增插件、本地校验与自动化发版流程</summary>

1. 在 `packages/<plugin-name>/` 下新建插件目录，保持包名与目录名一致，并在 `package.json` 中声明 `main`、`exports`、`files`、`engines.dsh` 与 `dsh.bundle.patch`。
2. 提交变更前在仓库根目录运行全量单测、结构校验与打包审计：
   ```sh
   node --test packages/*/test/*.test.mjs
   node scripts/validate.mjs
   node scripts/pack-plugin.mjs <plugin-name>
   ```
3. 更新目标插件的 `version` 后，推送 `<plugin-name>-v<version>` 格式的 Git Tag（或在 GitHub Actions 手动触发 `Release Plugin`）：
   ```sh
   git tag -a <plugin-name>-v<version> -m "Release <plugin-name> v<version>"
   git push origin <plugin-name>-v<version>
   ```
   GitHub Actions 会自动完成校验、`npm pack` 生成 `.tgz` 与 `.sha256` 并创建对应的 GitHub Release。

</details>

---

## 📄 License

本项目基于 [MIT License](./LICENSE) 开源。
