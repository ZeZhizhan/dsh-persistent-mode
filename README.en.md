# ∞ Persistent Mode for DeepSeek Harness

[简体中文](README.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [MIT](LICENSE)

Click **∞** next to the model selector, then send a message as usual. When the model identifies an actionable next step, it can continue in the same conversation. It can finish with a normal answer or ask for your input. No additional API key is needed.

![The blue infinity toggle beside the model selector in a local demo](docs/images/composer.png)

This community plugin targets DeepSeek Harness `0.3.0-rc.2` on desktop and local Web. The screenshot uses a simulated model. The interface and model instructions are in Chinese.

## Install

**Desktop** — Clone the repository or extract the source ZIP. In the plugin manager, add the local directory containing `package.json` and `cordis.patch.yml`. Keep that directory in place. Fully quit and restart Harness. The generated browser entry is included.

**Local Web** — From the repository root, install the local directory and start the Web profile.

```sh
dsh plugin --profile web add .
dsh web
```

To install a packaged build, use `dsh plugin --profile web add ./dsh-persistent-mode-0.1.0.tgz`. To remove it, run `dsh plugin --profile web remove dsh-persistent-mode`.

## Use

1. Select a workspace and open a main conversation. Resolve any existing native goal and leave plan mode first.
2. Click the grey **∞**. It turns blue and leaves the draft untouched. Send your task normally.
3. Click it again to disable automatic continuation. Use the Harness stop button to interrupt a request already in progress.

The switch stays on for subsequent messages in the same session until you turn it off, the session instance is disposed, or Harness restarts. Subagent sessions do not show the toggle.

## Behavior and limits

The plugin adds a short instruction to the request. The model can request another step by ending a progress update with a separate line starting with `↻ ` and a concrete next action. The host checks that signal before steering the current turn. Users do not need to type a marker. Models can stop early. This feature does not increase model reasoning effort or context capacity.

**Additional requests consume tokens at your provider’s rates.** Three identical continuation replies in a row or a further request after 128 plugin continuations switch the mode off. These limits apply only to plugin continuations. Native tool calls and provider charges remain separate.

Only the authenticated local owner can change the switch. The toggle is held in memory. Harness may retain instructions and progress in its normal conversation history. The plugin does not collect telemetry or require a separate account.

## Development

Use Node.js 24 or 26 with npm. The tests run without model calls. Run `npm ci`, `npm run check`, and `npm pack`. After editing `src/ui.js`, run `npm run build` and commit `client.js` alongside the source.

This is an independent community project distributed under the [MIT License](LICENSE).
