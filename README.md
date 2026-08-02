# omnigraffle-bindcraft

English | [简体中文](README.zh-CN.md)

Agent-assisted, editable monochrome academic diagrams in OmniGraffle.

`omnigraffle-bindcraft` combines an MCP server with a semantic workflow skill for thesis figures, research frameworks, technology roadmaps, and other clean print-oriented diagrams. Agents can create the complete diagram, inspect the real OmniGraffle canvas, make precise corrections, and preserve later human edits.

![macOS](https://img.shields.io/badge/platform-macOS-blue)
![OmniGraffle 7](https://img.shields.io/badge/OmniGraffle-7.x-purple)
![MCP](https://img.shields.io/badge/MCP-compatible-green)
![License](https://img.shields.io/badge/code_license-MIT-black)

## Why this fork

The original project provides broad diagram automation, palettes, templates, and icon tools. This fork adds a workflow specialized for academic figures:

- monochrome, white-background, print-safe defaults;
- native OmniGraffle shapes, lines, and editable Bezier paths;
- stable semantic IDs stored in OmniGraffle `userData`;
- deterministic endpoint magnets and explicit routing modes;
- targeted updates that preserve manual canvas edits;
- native rounded-corner side braces and editable SVG ornaments;
- apply, inspect, save/reopen, and PNG/PDF/SVG verification;
- iterative correction instead of handing visual defects to the user.

The server still exposes the original general-purpose palettes, templates, icons, and direct scripting tools. Academic workflow mode keeps those capabilities optional.

## Requirements

- macOS
- OmniGraffle 7.x; Pro is recommended for full automation support
- Node.js 18 or newer
- A compatible MCP client such as Codex, Claude Code, or WorkBuddy

Python and CairoSVG are needed only for the optional IconPark conversion workflow.

## Installation

### Automatic local setup

```bash
git clone https://github.com/Shi1xin/omnigraffle-bindcraft.git
cd omnigraffle-bindcraft
bash scripts/install.sh
```

The installer always installs dependencies and rebuilds the current source. It then:

- configures the `omnigraffle` MCP server for detected runtimes;
- links the repository skill into `$HOME/.agents/skills` for Codex;
- installs the standalone workflow skill for detected Claude Code or WorkBuddy setups.

Restart the agent after installation.

### Manual Codex setup

```bash
git clone https://github.com/Shi1xin/omnigraffle-bindcraft.git
cd omnigraffle-bindcraft
npm install
npm run build

codex mcp add omnigraffle -- node "$(pwd)/dist/index.js"
mkdir -p "$HOME/.agents/skills"
ln -s "$(pwd)/.agents/skills/omnigraffle-workflow" \
  "$HOME/.agents/skills/omnigraffle-workflow"
```

Codex also discovers the repository skill automatically when a session starts anywhere inside this repository.

### Manual Claude Code setup

Build the project, add `dist/index.js` as a stdio MCP server named `omnigraffle`, and copy the standalone skill:

```bash
npm install
npm run build
mkdir -p "$HOME/.claude/skills"
cp .claude/skills/sci-diagram.md \
  "$HOME/.claude/skills/omnigraffle-workflow.md"
```

Example MCP entry for clients that use JSON configuration:

```json
{
  "mcpServers": {
    "omnigraffle": {
      "command": "node",
      "args": ["/absolute/path/to/omnigraffle-bindcraft/dist/index.js"]
    }
  }
}
```

## Quick start

Open OmniGraffle, start a new agent session, and invoke the workflow skill with task-specific inputs only:

```text
$omnigraffle-workflow

Create a thesis technology roadmap from /path/to/outline.md.
Use /path/to/reference.png as the visual reference.
Save the editable document to /path/to/output.graffle.
```

The skill owns the implementation details: semantic workflow JSON, stable IDs, monochrome styling, magnets, routing, native annotations, vector assets, inspection, persistence checks, and export verification.

If an already-running session has not loaded the MCP tools yet, the same operations are available through `node dist/workflow/cli.js --help`.

## Semantic workflow

The workflow model is a reviewable JSON document with these collections:

| Collection | Purpose |
|---|---|
| `groups` | Dashed section containers and background regions |
| `nodes` | Titles, labels, and content boxes |
| `edges` | Relationships attached to source and target nodes |
| `free_lines` | Section transitions, native rounded-corner braces, and unattached annotations |
| `vectors` | Editable SVG path assets imported as native Bezier shapes |
| `images` | Raster assets when a bitmap is explicitly acceptable |

Every object has a stable semantic `id`. `apply_workflow` writes the ID to OmniGraffle `userData`, and `inspect_workflow` reads the live canvas back into a semantic snapshot.

```text
outline or reference image
        ↓
semantic workflow JSON
        ↓
apply_workflow(mode: upsert)
        ↓
inspect the real OmniGraffle canvas
        ↓
targeted correction and verification
        ↓
human editing remains available
```

### Ownership modes

- `upsert` creates or updates submitted stable IDs and preserves unrelated graphics.
- `replace_owned` also removes stale workflow-owned objects omitted from an authoritative complete model.

### Edge routing

| Mode | Behavior |
|---|---|
| `auto` | Recalculates the route from current node geometry and magnets on every apply |
| `explicit` | Reapplies the exact `points` array |
| `preserve_manual` | Preserves later path edits made directly in OmniGraffle |

`source_magnet` and `target_magnet` select 1-based shape magnets. Academic top-to-bottom hierarchies normally use bottom-center to top-center attachments. Workflow-generated lines disable unexpected crossing hops by default.

## Academic defaults

- white canvas;
- black or neutral-gray strokes and text;
- equal RGB components for every declared color;
- rectangular boxes and dashed section containers;
- no shadows, gradients, icons, or decorative illustrations;
- restrained line weights and readable thesis-scale typography;
- one-piece native side braces whose center tips point outward;
- external SVG ornaments imported through `vectors` when needed;
- reference-image comparison with numeric section-whitespace calibration at full-diagram and close-detail scales.

Users can override these defaults when a figure requires a different visual system.

## Example model

[`examples/academic_workflow_zh.json`](examples/academic_workflow_zh.json) is an original generic Chinese academic roadmap. It demonstrates monochrome styling, stable IDs, top/bottom magnets, automatic hierarchical routing, centered section transitions, and an editable native side brace.

## Tools

The MCP server exposes 39 tools across these groups:

- document and canvas management;
- shape creation and editing;
- connections, magnets, and layout;
- semantic workflow apply and inspection;
- PNG, PDF, and SVG export;
- Omni Automation JavaScript, JXA, and AppleScript;
- optional palettes, templates, and IconPark helpers.

## Verification

Repository tests cover schema constraints, routing behavior, snapshot output, SVG parsing, monochrome fixture rules, endpoint magnets, and section transitions.

```bash
npm test
npm audit --omit=dev
npm pack --dry-run
```

Real diagram work also requires application-level checks: apply to OmniGraffle, inspect the live canvas, save/reopen, export, and visually review the complete figure and dense details.

## Security

This server controls a local OmniGraffle application. The `run_omni_js`, `run_jxa`, and `run_applescript` tools can execute supplied automation code on the Mac. Install from a trusted checkout, review agent actions, and use normal MCP approval and sandbox controls.

## Development

```bash
npm install
npm run dev
npm test
```

Key implementation files:

- `src/workflow/model.ts` — semantic model schema
- `src/workflow/scripts.ts` — apply and inspect automation
- `src/workflow/svg.ts` — SVG path parsing and native vector import
- `.agents/skills/omnigraffle-workflow/` — Codex workflow skill and references

## License and credits

The project code is released under the MIT License. Third-party assets keep their own licenses; see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

This repository is a fork of [Youn-17/omnigraffle-bindcraft](https://github.com/Youn-17/omnigraffle-bindcraft). It also integrates with [OmniGraffle](https://www.omnigroup.com/omnigraffle), the [Model Context Protocol](https://modelcontextprotocol.io/), and optional [IconPark](https://github.com/bytedance/IconPark) resources.
