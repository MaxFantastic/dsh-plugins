# dsh-project-memory

## 项目定位
- 零构建 ESM 插件（`index.js` + `client.js` + `lib/` + `cordis.patch.yml`），归属于 `dsh-plugins` Monorepo（`packages/dsh-project-memory`）。
- 面向 DSH 工作区的透明跨会话项目记忆系统，支持 `/remember` 命令、可选 `project_memory` 模型工具、`<projectRoot>/.dsh/memory.md` Markdown 双向可读镜像，以及设置页可视化编辑界面。

## 架构与约束红线
1. **严格字符与条数预算**：`buildPromptMemoryBlock` 必须受 `maxInjectedEntries` 与 `maxInjectedChars` 双重限制，且无激活记忆时必须返回空字符串 `''`，避免无关工作区产生多余提示词噪音。
2. **禁止污染空工作区**：仅在当前项目至少存在一条记忆且开启 `syncMarkdownFile` 时，才创建并写入 `<projectRoot>/.dsh/memory.md`。
3. **工具输出契约**：`project_memory` 工具必须严格满足 `@deepseek-ai/dsh-tools` 的 `output: { schema, render }` 契约，且在用户关闭 `allowAgentTool` 时拒绝写入并返回清晰提示。

## 校验与测试命令
- `node --test test/memory.test.mjs`
- `node --check index.js` / `node --check client.js`
- 仓库根目录：`node scripts/validate.mjs`
