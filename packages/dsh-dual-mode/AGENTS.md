# dsh-dual-mode

## 项目定位
- 零构建 ESM 插件（`index.js` + `client.js` + `lib/` + `cordis.patch.yml`），归属于 `dsh-plugins` Monorepo（`packages/dsh-dual-mode`）。
- 通过 `ctx.llm.registerAdapter(['dual-mode'], adapter)` 注册虚拟模型，在设置页提供原生 `settings.section` 面板动态配置 Planner 与 Worker 模型。

## 架构与安全红线
1. **不可变请求保护**：`dsh-agent-loop` 传入 `LlmAdapter.stream(options)` 的 `options` 可能已被 `deepFreeze`，严禁原地修改 `options`，必须浅拷贝后替换 `provider` / `model`。
2. **防自递归路由**：`resolveRoute` 与前端下拉列表必须共同屏蔽 `provider === 'dual-mode'`，绝不允许 Dual-Mode 将请求转回自身。
3. **能力保守交集**：`mergeModelCapabilities` 必须对 `contextWindow` / `maxTokens` 取最小正值、对 `inputModalities` 取交集，防止跨模型切换超限。
4. **工具输出契约**：`@deepseek-ai/dsh-tools` 的 `defineTool` 必须声明 `output: { schema, render }`，且 `execute` 返回符合 `schema` 的纯 JSON 值。

## 校验与测试命令
- `node --test test/router.test.mjs`
- `node --check index.js` / `node --check client.js`
- 仓库根目录：`node scripts/validate.mjs`
