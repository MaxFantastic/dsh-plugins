# dsh-turn-notify

Smart background desktop notifications and synthesized gentle Web Audio chimes for DeepSeek Harness (`>=0.2.2-rc.1 <0.4.0-0`).

## Features

- **Long-Turn Completion Alerts**: Tracks per-session turn duration and sends a desktop notification when a background turn finishes above your configurable threshold (default `15s`).
- **Instant Approval & Question Alerts**: Immediately notifies you when an agent pauses on an approval prompt or interactive question, even for short turns.
- **Error Notifications**: Alerts immediately if an active background session emits an error.
- **Focus-Aware & Cooldown Throttled**: Silent when DSH is focused (configurable) and protected by a configurable cooldown window.
- **Synthesized Web Audio Chimes**: Includes 3 built-in soft tones (`Chime`, `Glass`, `Pulse`) with adjustable volume — zero external audio assets.

## Installation

Install in DeepSeek Harness Desktop / Web via **Plugins -> Add Plugin** using the GitHub Release `.tgz` URL:

```text
https://github.com/MaxFantastic/dsh-plugins/releases/download/dsh-turn-notify-v0.1.1/dsh-turn-notify-0.1.1.tgz
```
