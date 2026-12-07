# dsh-command-guard

## 项目定位
- 零构建 ESM 插件（`index.js` + `client.js` + `lib/` + `cordis.patch.yml`），归属于 `dsh-plugins` Monorepo（`packages/dsh-command-guard`）。
- 通过 `ctx.tools.guard` + `tools/pre-execute` + `tools/post-execute` 挂载命令级安全规则与改后自动校验，并在设置页提供原生 `settings.section` 与实时规则测试器。

## 架构与安全红线
1. **严格故障关闭（Fail-Closed）优先级**：必须先判定启用状态，其次执行敏感路径拦截（文件工具路径 + Shell 命令文本），再判定高危命令与自定义拒绝规则，最后才考虑只读白名单放行。白名单绝不可覆盖任何拒绝或敏感路径规则。
2. **禁止 Shell 元字符绕过**：内置只读白名单放行前，必须先拒绝裸露的 `&&`、`||`、`;`、`|`、`>`、`>>`、`<`、换行以及任何未转义的反引号 / `$(...)`。
3. **单调硬件兜底**：同时注册 `ctx.tools.guard(...)` 与 `tools/pre-execute`，确保其他插件不能把已拦截的高危操作重新放行。
4. **安全异步校验**：`lib/verifier.js` 运行 `.js`/`.py` 语法检查时必须使用 `execFile` 传入参数数组，严禁将文件路径拼接进 Shell 字符串。

## 校验与测试命令
- `node --test test/guard.test.mjs`
- `node --check index.js` / `node --check client.js`
- 仓库根目录：`node scripts/validate.mjs`
