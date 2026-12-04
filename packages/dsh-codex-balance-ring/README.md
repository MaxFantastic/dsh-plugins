# dsh-codex-balance-ring

极简 Codex 风格 DeepSeek Harness 余额圆环插件。  
Minimalist Codex-style DeepSeek balance ring with Beijing peak/off-peak pricing indicator and native popover for DeepSeek Harness.

## 特性

- **左下角圆环触发器**：`38×38px` 极简纯图形进度环 + 中心微菱形；外圈固定中性灰，以 `20 元` 为满圈基准顺时针绘制（`≥ 20` 元满圈，`0` 元空环）。
- **中心菱形峰谷动态着色**（按北京时间 `UTC+8` 自动切换）：
  - **峰值时段**（`08:30 – 次日 00:30`）：红色（`#ef4444`）
  - **谷值时段**（`00:30 – 08:30`）：绿色（`#22c55e`）
- **原生风格余额浮层**：紧贴圆环右侧弹出，突出大号总余额（含充值/赠送明细）、当前峰谷计费时段状态胶囊，以及跳转官方用量页的「管理用量」入口。
- **零依赖纯 ESM**：直接对接 DSH 官方 `remote.account` 桥接接口，无需额外构建步骤。

## 兼容性

- **DeepSeek Harness**：`>=0.2.2-rc.1 <0.3.0-0`（已实测 `0.2.2-rc.5`）
- **Node.js**：`>=22`

## 安装

### 1. 通过 DSH 插件界面安装（推荐）
在 DeepSeek Harness 中打开 **插件（Plugins） → 添加插件（Add Plugin）**，粘贴以下 Release 预打包链接并安装启用：

```text
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.0/dsh-codex-balance-ring-0.1.0.tgz
```

### 2. 通过 `dsh` CLI 安装
```sh
dsh plugin --profile <profile> add https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.0/dsh-codex-balance-ring-0.1.0.tgz
```

## License

[MIT](./LICENSE)
