# dsh-eye-care

## 项目定位
- 零构建 ESM 插件（`index.js` + `client.js` + `lib/` + `cordis.patch.yml`），归属于 `dsh-plugins` Monorepo（`packages/dsh-eye-care`）。
- 提供独立的「护眼模式（Eye-Care Mode）」开关，通过原生 `ctx.theme.overrideTokens('dsh-eye-care', ...)` 与 `settings` 持久化实现柔和暖色阅读界面。

## 架构与行为红线
1. **默认外观零改动**：`enabled` 默认必须为 `false`；关闭状态下绝不向 `ThemeRuntime` 注入任何覆盖变量，也不注册额外浅/深色主题或修改 `theme.preference`。
2. **完整可逆恢复**：关闭开关或卸载插件时必须调用 `overrideTokens` 返回的 disposer，精确撤回全部内联 CSS 变量，使界面彻底恢复原样。
3. **双配色合法性**：传入 `overrideTokens` 的每一个 Token 都必须同时声明 `{ light, dark }` 字符串，确保用户现有日间/夜间设置均可清晰阅读。

## 校验与测试命令
- `node --test test/eye-care.test.mjs`
- `node --check index.js` / `node --check client.js`
- 仓库根目录：`node scripts/validate.mjs`
