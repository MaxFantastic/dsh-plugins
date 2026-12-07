# dsh-codex-balance-ring

## 项目定位
- 零依赖 ESM 本地插件（`index.js` + `client.js` + `cordis.patch.yml`），归属于 `dsh-plugins` Monorepo（`packages/dsh-codex-balance-ring`）。

## 视觉与行为红线
- **外圈与基准**：左下角触发器尺寸 `38×38px`（SVG `28×28`），外圈固定中性灰（`currentColor`），默认以 **20 元** 为满圈基准顺时针绘制；支持在浮层点击「修改最大额度」自定义满圈金额并持久化到 `localStorage`。
- **峰谷状态**：仅中心 DeepSeek 鲸鱼图标随北京时间（`UTC+8`）动态变色——峰值（工作日周一至周五 `09:00–12:00`、`14:00–18:00`，不含中国法定节假日）红 `#ef4444`，谷值（其余全部时段，含周末及中国法定节假日全天）绿 `#22c55e`。
- **原生浮层**：紧贴圆环右侧弹出，使用原生 `var(--dsw-alias-bg-base)` 与大号余额 Hero；「管理用量」必须用 `window.open(..., '_blank', 'noopener,noreferrer')`，禁止调用无关闭栏的 `dshPlatform.open`。

## 校验命令
- `node --check client.js`
- `node --check index.js`
- 仓库根目录：`node scripts/validate.mjs`
