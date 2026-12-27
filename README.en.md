# Persistent Mode for DeepSeek Harness Desktop

[中文](README.md) · [MIT](LICENSE)

Toggle ∞ in a main chat before sending a task. Hover for its status and estimated extra usage. This is a community workflow plugin, not a change to model reasoning parameters.

Install the prebuilt .tgz from [Releases](https://github.com/ZeZhizhan/dsh-persistent-mode/releases) or use the DSH Market entry for **ZeZhizhan/dsh-persistent-mode**. Release keeps dsh-persistent-mode. The npm variant is dsh-zezhizhan-persistent-mode. Do not install the original name from npm or enable both variants. No local build or additional credentials are needed.

A continuation may use native goals. Tool-backed tasks and some deliverable requests may receive a separate, tool-free review by the same model using the task, a reply excerpt and recent tool output excerpts. These calls cost tokens. Reviewers cannot independently inspect files. Do not enable this mode for sensitive work. The plugin may request up to 12 continuations, 4 review calls and 2 corrective passes. Time and reported-token guards are not hard spending caps. Use the host stop button to interrupt a running generation and turn ∞ off to stop future continuations. Review unresolved native goals manually after interruption or restart.

Build with npm run build, verify with npm run check. The plugin uses DSH Connection RPC with an owner check. No install hooks or bundled secrets.
