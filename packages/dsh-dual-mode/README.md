# dsh-dual-mode

为 DeepSeek Harness 提供一个可随时切换的 **`Dual-Mode`** 虚拟模型，并在 **设置 → 双模型协作** 中自由指定「思考模型（Planner）」与「工人模型（Worker）」。  
Virtual `Dual-Mode` model for DeepSeek Harness that routes requests between a configurable Planner (Orchestrator) and Worker (Executor) model.

![dsh-dual-mode preview](./assets/screenshot-1.png)

## 核心特性

- **零干扰可选架构**：在模型选择器里作为独立模型 `Dual-Mode` 出现。平时使用常规单模型时零开销、零注入；切到 `Dual-Mode` 才生效。
- **专属识别图标与精致设置页**：在 **设置 → 双模型协作** 注册了独立的节点分流图标，提供实时 `思考 ⇄ 工人` 调度链路预览、两栏下拉选型、阶段切换策略卡片与辅助调用分段开关；修改即时热生效，无需重启。
- **首页模型选择器增强展示**：在输入框底部切到 `Dual-Mode` 时，以主标题 + 次级静音摘要形式展示当前分配（例如 `Dual-Mode  DeepSeek-V41-Flash · Plan 联动` 或 `Dual-Mode  V4-Pro → V41-Flash`），一目了然。
- **双切换策略**：
  1. **原生 Plan Mode 联动（默认推荐）**：开启 `/plan` 时自动路由到思考模型；批准退出 Plan Mode 后切给工人模型执行。
  2. **自动两阶段交接（Auto-Orchestrator）**：每轮用户发言先由思考模型评估，简单问题直接回答；需要改代码/多步操作时调用 `dual_handoff_to_worker` 移交工人模型执行，遇阻或验证连续失败时通过 `dual_escalate_to_planner` 退回思考模型复盘。
- **内置防自递归与能力交集**：设置页与路由层双重禁止指向 `dual-mode` 自身；上下文窗口与多模态能力自动取两者保守交集。
- **会话斜杠命令 `/dual`**：支持 `/dual` 查看当前分配与阶段状态，或 `/dual planner` / `/dual worker` 手动切阶段。

## 安装

### 1. 通过 DSH 插件界面安装（推荐）
在 DeepSeek Harness 中打开 **插件（Plugins） → 添加插件（Add Plugin）**，填入以下 Release `.tgz` 地址：

```text
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-dual-mode-v0.2.0/dsh-dual-mode-0.2.0.tgz
```

### 2. 通过 `dsh` CLI 安装
```sh
dsh plugin --profile <profile> add https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-dual-mode-v0.2.0/dsh-dual-mode-0.2.0.tgz
```

## License

[MIT](./LICENSE)
