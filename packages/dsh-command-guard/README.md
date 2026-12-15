# dsh-command-guard

Fine-grained command security guard and post-edit automatic verification hook for DeepSeek Harness (`>=0.2.2-rc.1 <0.4.0-0`).

## Features

- **Safe Read-Only Auto-Allow**: Automatically approves pipe-free read-only commands (`git status`, `git diff`, `git log`, `ls`, `rg`, `cat`, `node --check`, etc.) while strictly rejecting shell chaining (`&&`, `||`, `;`, `|`, `` ` ``, `$(`, `>`).
- **High-Risk & Sensitive Path Hard-Deny**: Monotonic `ctx.tools.guard` + `tools/pre-execute` protection blocks destructive commands (`rm -rf /`, `git reset --hard`, `git push --force`, `DROP TABLE`, `curl | sh`) and protects secret files (`.env`, `.credentials.yaml`, `.ssh` private keys, `*.pem`/`*.key`), while keeping `.env.example` readable.
- **Post-Edit Auto-Verification Hook (`tools/post-execute`)**: Automatically syntax-checks edited `.js`/`.mjs`/`.cjs` (`node --check`), `.json` (`JSON.parse`), and `.py` (`py_compile`) files plus an optional custom command, feeding issues directly back to the model.
- **Native Settings UI & `/guard` Slash Command**: Includes a live Dry-Run rule tester, bilingual UI (`zh`/`en`), and custom `settings.section.icon`.

## Installation

Install in DeepSeek Harness Desktop / Web via **Plugins -> Add Plugin** using the GitHub Release `.tgz` URL:

```text
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-command-guard-v0.1.1/dsh-command-guard-0.1.1.tgz
```
