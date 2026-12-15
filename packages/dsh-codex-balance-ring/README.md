# dsh-codex-balance-ring

极简 Codex 风格 DeepSeek Harness 余额圆环插件。  
Minimalist Codex-style DeepSeek balance ring with Beijing peak/off-peak pricing indicator and native popover for DeepSeek Harness.

![dsh-codex-balance-ring preview](./assets/screenshot-1.png)

## 特性

- **左下角圆环触发器**：`38×38px` 极简纯图形进度环 + 中心 DeepSeek 鲸鱼图标；外圈固定中性灰，默认以 `20 元` 为满圈基准顺时针绘制（支持点击浮层内「修改最大额度」按钮自定义满圈金额并本地持久化，`0` 元空环）。
- **中心 DeepSeek 鲸鱼图标峰谷动态着色**（按 DeepSeek 官方北京时间 `UTC+8` 峰谷定价规则自动切换）：
  - **峰值时段**（原价，红色 `#ef4444`）：仅限工作日周一至周五 `09:00–12:00` 与 `14:00–18:00`（不含中国法定节假日）
  - **谷值时段**（5 折，绿色 `#22c55e`）：其余全部时间（工作日 `12:00–14:00` / `18:00–次日 09:00`、周末全天、中国法定节假日全天）
- **原生风格余额浮层**：紧贴圆环右侧弹出，突出大号总余额（含充值/赠送明细）、当前峰谷计费时段状态胶囊、「修改最大额度」即时设置入口，以及跳转官方用量页的「管理用量」入口。
- **零依赖纯 ESM**：直接对接 DSH 官方 `remote.account` 桥接接口，无需额外构建步骤。

## 兼容性

- **DeepSeek Harness**：`>=0.2.2-rc.1 <0.4.0-0`（已兼容 `0.2.2-rc.5` 与 `0.3.0-rc.2`）
- **Node.js**：`>=22`

## 安装

### 1. 通过 DSH 插件界面安装（推荐）
在 DeepSeek Harness 中打开 **插件（Plugins） → 添加插件（Add Plugin）**，粘贴以下 Release 预打包链接并安装启用：

```text
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.4/dsh-codex-balance-ring-0.1.4.tgz
```

### 2. 通过 `dsh` CLI 安装
```sh
dsh plugin --profile <profile> add https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-codex-balance-ring-v0.1.4/dsh-codex-balance-ring-0.1.4.tgz
```

## License

[MIT](./LICENSE)
