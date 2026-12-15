# dsh-eye-care

Independent warm **Eye-Care Mode** plugin for DeepSeek Harness (`>=0.2.2-rc.1 <0.4.0-0`).

## Features

- **Non-Invasive Warm Palette**: Adds an independent toggle switch without modifying default DSH appearance or registering extra Light/Dark themes.
- **Instant Reversible Restore**: Uses native `ctx.theme.overrideTokens('dsh-eye-care', ...)` so turning OFF immediately removes all overridden CSS variables and restores the original interface.
- **Clear Readability & Contrast**: Soft warm-paper (`#F5EFE4`) in Light and warm sepia-charcoal (`#1F1C17`) in Dark while keeping crisp text, code blocks, borders, and controls.
- **Persistent Preferences**: Saved via native DSH Settings (`eye-care` namespace) and synchronized across **Settings → General**, **Settings → Eye-Care**, and `/eyecare`.

## Installation

Install in DeepSeek Harness Desktop / Web via **Plugins -> Add Plugin** using the GitHub Release `.tgz` URL:

```text
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-eye-care-v0.1.1/dsh-eye-care-0.1.1.tgz
```
