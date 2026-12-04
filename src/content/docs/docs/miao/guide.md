---
title: "miao Guide"
sidebar:
  order: 2
---

:::note
miao is pre-1.0, so commands and config fields can still shift between releases. This guide sticks to what you actually need: installing it, getting started, keeping context and spend under control, and fixing common issues.
:::

miao is an open-source terminal agent (with an optional browser UI) for editing code, running checks, researching, and writing in one durable session. It is MIT-licensed; see the [overview](https://github.com/mttydev/miao/blob/2f6034bf9fde67362210191d5266f17b3f90de26/README.md) and [agent comparison](/docs/miao/comparison/) for background.

## 1. Install and upgrade

Supports macOS, Linux, and Windows. The installer puts `miao` in `~/.miao/bin/miao` and adds it to PATH (pass `--no-modify-path` to skip PATH changes):

```bash
# macOS / Linux
curl -fsSL https://mtty.dev/miao/install | bash

# Pin a specific version
curl -fsSL https://mtty.dev/miao/install | bash -s -- --version 0.5.29
```

```powershell
# Windows (PowerShell)
irm https://mtty.dev/miao/install.ps1 | iex
```

Windows binaries are not Authenticode-signed yet. If you extract `miao.exe` directly from [GitHub Releases](https://github.com/mttydev/miao/releases), SmartScreen may prompt you — see the [Windows download note](/docs/about/windows-downloads/) (never override a real antivirus alert).

Upgrade or remove:

```bash
miao upgrade      # Explicit upgrade; never auto-updates in the background
miao uninstall
```

Open windows keep running the build they started with; restart to pick up the upgraded binary. If you also build from source, `miao` (release), `miao-dev` (source), and `miao-preview` (local build) live side by side with separate databases while sharing credentials and config.

## 2. Quick start

```bash
# 1. Connect a provider (or run /accounts inside the TUI for OAuth / API key login)
miao auth login <provider> <api-key>

# 2. See available models
miao models

# 3. Start in your repo
cd /path/to/project
miao
```

Ask directly in plain language, e.g. *"Find why this test fails, apply the smallest fix, and run the checks."*

A starter config for `~/.config/miao/miao.jsonc` (global) or `.miao/miao.jsonc` (project):

```jsonc
{
  "$schema": "https://mtty.dev/miao/config.json",
  "model": "<provider>/<model>",
  "permission": { "*": "ask" },
  "lsp": true,
  "formatter": true,
}
```

## 3. Shortcuts

The default leader key is `ctrl+x`:

| Keys | Action |
| --- | --- |
| `ctrl+p` | Command palette |
| `ctrl+x` `m` | Pick model |
| `ctrl+x` `l` | Session list |
| `ctrl+x` `n` | New session |
| `ctrl+x` `b` | Toggle right sidebar (hidden in child sessions and narrow terminals) |
| `ctrl+x` `c` | Compact context |
| `ctrl+x` `g` | Timeline |
| `ctrl+x` `t` | Theme |
| `ctrl+x` `q` | Quit |

While editing the prompt:

| Keys | Action |
| --- | --- |
| `ctrl+j` | New line without sending |
| `ctrl+y` | Copy selection, or copy the last reply if nothing is selected |
| `ctrl+c` | Clear draft (quits when empty) |
| `alt+a` / `alt+z` / `alt+.` | Select all / undo / redo |
| `shift+arrows` | Select text (add `ctrl` for words) |
| `tab` | Accept the grey next-todo suggestion when the input is empty |

Rebind keys in `~/.config/miao/tui.json` or under `keybinds` in `miao.jsonc`.

## 4. Day-to-day workflow

### Switching models, one-shot runs, exports
- Type `/model` or press `ctrl+x m` anytime; each agent remembers its last model.
- Use `miao run "Explain this repo layout"` when you want a one-shot answer without the TUI.
- List sessions with `miao session list`, or back one up as JSONL with `miao export <sessionID>`.
- Full list of CLI and slash commands: [Commands](/docs/miao/commands/).

### Adjusting mid-task
You can send follow-up instructions while the agent is still working — miao saves your message and folds it in at the next safe turn boundary instead of killing the in-flight call. For focused side investigations, ask it to spin up a subagent so the main context stays clean. Sessions in the same project can also message each other via `list_sessions` and `send_message`.

### MCP, LSP, and formatting
Servers under `mcp.servers` show up as `mcp__<server>__<tool>`:

```jsonc
{
  "mcp": {
    "servers": {
      "fs": { "type": "local", "command": ["npx", "-y", "@modelcontextprotocol/server-filesystem", "."] },
      "remote": { "type": "remote", "url": "https://example.com/mcp" },
    },
  },
}
```

- **LSP**: disabled if omitted. Set `"lsp": true` to lazily start language servers and feed diagnostics back after edits (reloads live without restarting).
- **Formatting**: `"formatter": true` runs the matching formatter after file edits.

### Context and cost controls
Add budgets, pruning, and loop guards when running longer tasks:

```jsonc
{
  "loop": { "enabled": true, "max_iterations": 25 },
  "cost": { "budget_usd": 5 },
  "compaction": { "prune": true },
  "tool_output": { "max_lines": 2000, "max_bytes": 51200 },
}
```

- **Spend & budgets**: the sidebar shows cache-hit rate and estimated spend per turn (provider invoices remain authoritative; native-currency rates such as CNY are tracked per currency without conversion). Budgets warn at 80% and stop cleanly at the next turn boundary.
- **Compaction & recall**: long tool output is pruned by default, and automatic compaction triggers before the window fills (default 90%) while reusing the cached prefix. Use `compaction.max_context` (e.g. `"300K"`, `"50%"`, or `0` to reset) to cap the working window. Compacted history stays on disk and remains searchable via `recall` and `history`.
- **Autonomous loop**: with `loop.enabled`, the agent keeps going until all todos are done, bounded by `max_iterations`, your budget, and stall detection (stops after two unchanged todo rounds).

### Command sandbox (opt-in)
On macOS (seatbelt) and Linux (Landlock), shell commands can be restricted to writes inside the workspace and temp directories (not yet available on Windows):

```jsonc
{ "sandbox": { "mode": "workspace-write", "network": true } }
```

Blocked writes pause and show the path; approving it reruns the command. Override per run with `MIAO_SANDBOX=1` or `MIAO_SANDBOX=0`. Platform details live in [native benchmarks and sandbox scope](/docs/miao/native-benchmarks/).

## 5. Configuration quick reference

Precedence: **project `.miao/` > user `~/.config/miao/` > managed admin config** (or override with `MIAO_CONFIG`). Run `miao debug config` to see where each resolved value came from.

| Field | Purpose |
| --- | --- |
| `model` | Default model (`provider/model`) |
| `permission` | Tool/path rules (`allow` / `ask` / `deny`; default `ask`) |
| `lsp` / `formatter` | Language servers and formatters (`lsp` is off when omitted) |
| `mcp` | Local stdio or remote HTTP MCP servers |
| `budget` / `cost` | Spend, token, turn, and wall-clock budgets |
| `compaction` / `cache` | Pruning, compaction threshold, `max_context`, cache TTL |
| `loop` | Autonomous continuation and iteration cap |
| `sandbox` | macOS / Linux write isolation |
| `providers` / `agents` | Custom providers and agents |
| `skills` / `commands` | Custom skills and slash commands |

## 6. Troubleshooting

Logs live in `~/.local/share/miao/log/`. Useful commands:

```bash
miao doctor                    # Check environment, storage, and version
miao db path                   # Print SQLite path
miao db stats                  # Check table and event sizes
miao db vacuum --apply         # Reclaim free pages
miao db backup --to <path>     # Create a verified backup
```

Two common gotchas:
- **Sidebar says "LSPs are disabled"**: add `"lsp": true` to `miao.jsonc`; it reloads automatically.
- **`ctrl+x b` does not open the sidebar**: child sessions hide it; narrow terminals require a manual toggle.

More answers live in the [FAQ](/docs/miao/faq/).

## 7. Local development

```bash
bun install
bun run dev                                                 # Run from source (same as miao-dev)
bun --cwd packages/miao typecheck
bun --cwd packages/miao test
./script/install-local.sh --binary /path/to/prebuilt/miao   # Install a local build
```

MIT License. See [LICENSE](https://github.com/mttydev/miao/blob/2f6034bf9fde67362210191d5266f17b3f90de26/LICENSE) and [project origins and licensing](/docs/miao/attribution/).

---

*Synced from [`mttydev/miao@2f6034b`](https://github.com/mttydev/miao/blob/2f6034bf9fde67362210191d5266f17b3f90de26/docs/guide.en.md).*
