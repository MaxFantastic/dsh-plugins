# dsh-turn-notify

## 项目定位
- 零构建 ESM 插件（`index.js` + `client.js` + `lib/` + `cordis.patch.yml`），归属于 `dsh-plugins` Monorepo（`packages/dsh-turn-notify`）。
- 订阅 `ctx.uiSession.sessionStatus` 与 `api-session/error` 远程事件，在后台长回合完成、任务报错或等待用户审批/提问时发出桌面系统通知与温和的 Web Audio 提示音。

## 架构与体验红线
1. **启动静默原则**：`createTurnTracker` 首次接收状态快照时只建立基线，绝不对启动前已处于空闲或等待中的历史会话误发通知。
2. **明确注入客户端子服务**：`client.js` 必须显式在 `inject` 声明 `'uiSession'`、`'sessions'`、`'remote'`、`'remote.settings'`，并与 `package.json` 的 `dsh.client.inject` 严格一致。
3. **默认前台零打扰**：默认启用 `onlyWhenUnfocused`，仅当应用窗口失焦或后台运行时提醒，并严格遵守 `cooldownSec` 节流保护。

## 校验与测试命令
- `node --test test/notify.test.mjs`
- `node --check index.js` / `node --check client.js`
- 仓库根目录：`node scripts/validate.mjs`
