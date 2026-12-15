# dsh-project-memory

Transparent, Markdown-backed cross-session workspace and global memory for DeepSeek Harness (`>=0.2.2-rc.1 <0.4.0-0`).

## Features

- **Workspace-Isolated & Global Scopes**: Automatically groups project memories by repository root (`.git` / `package.json` / `pyproject.toml`), while keeping global preferences available across workspaces.
- **Readable `.dsh/memory.md` Mirror**: Automatically writes active project memories to `<projectRoot>/.dsh/memory.md` (only created when a workspace actually has memories) and merges any manual Markdown bullets back in.
- **Strict Token/Character Budget**: Caps injected entries (`maxInjectedEntries`) and total characters (`maxInjectedChars`), and injects zero prompt text when no applicable notes exist.
- **`/remember` Command & Optional `project_memory` Tool**: Quick save/list/forget/export in chat or opt-in agent self-memory, plus a full Settings UI editor.

## Installation

Install in DeepSeek Harness Desktop / Web via **Plugins -> Add Plugin** using the GitHub Release `.tgz` URL:

```text
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-project-memory-v0.1.1/dsh-project-memory-0.1.1.tgz
```
