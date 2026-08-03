#!/usr/bin/env bash
set -euo pipefail

# omnigraffle-bindcraft installer
# Builds the MCP server and configures detected local agent runtimes.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
DIST_INDEX="$PROJECT_DIR/dist/index.js"
CODEX_SKILL_SRC="$PROJECT_DIR/.agents/skills/omnigraffle-workflow"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

info() { echo -e "${BLUE}[info]${NC}  $1"; }
ok() { echo -e "${GREEN}[ok]${NC}    $1"; }
warn() { echo -e "${YELLOW}[skip]${NC}  $1"; }

install_skill_directory() {
    local skill_source="$1"
    local skills_dir="$2"
    local runtime_name="$3"
    local target="$skills_dir/omnigraffle-workflow"
    local legacy_target="$skills_dir/omnigraffle-workflow.md"

    mkdir -p "$skills_dir"
    if [ -L "$target" ]; then
        rm "$target"
    elif [ -e "$target" ] && [ ! -d "$target" ]; then
        echo "Cannot install $runtime_name skill: $target exists and is not a directory" >&2
        return 1
    fi
    mkdir -p "$target"
    cp -R "$skill_source/." "$target/"

    if [ -f "$legacy_target" ] && grep -q ".agents/skills/omnigraffle-workflow/SKILL.md" "$legacy_target"; then
        rm "$legacy_target"
        info "$runtime_name — removed legacy flat skill at $legacy_target"
    elif [ -e "$legacy_target" ]; then
        warn "$runtime_name — kept unrelated legacy path $legacy_target"
    fi
    ok "$runtime_name — installed skill at $target"
}

install_codex_skill() {
    local skills_dir="$HOME/.agents/skills"
    local target="$skills_dir/omnigraffle-workflow"

    mkdir -p "$skills_dir"
    if [ -L "$target" ]; then
        ln -sfn "$CODEX_SKILL_SRC" "$target"
        ok "Codex — refreshed skill link at $target"
    elif [ -e "$target" ]; then
        warn "Codex — $target already exists; kept existing skill"
        return 1
    else
        ln -s "$CODEX_SKILL_SRC" "$target"
        ok "Codex — linked skill at $target"
    fi
}

inject_json_mcp() {
    local config_file="$1"
    local runtime_name="$2"

    mkdir -p "$(dirname "$config_file")"
    python3 - "$config_file" "$DIST_INDEX" <<'PY'
import json
import sys
from pathlib import Path

config_path = Path(sys.argv[1])
dist_index = sys.argv[2]
if config_path.exists():
    data = json.loads(config_path.read_text())
else:
    data = {}
data.setdefault("mcpServers", {})["omnigraffle"] = {
    "command": "node",
    "args": [dist_index],
}
config_path.write_text(json.dumps(data, indent=2) + "\n")
PY
    ok "$runtime_name — configured MCP server in $config_file"
}

echo ""
echo "  omnigraffle-bindcraft installer"
echo "  ================================"
echo ""

info "Installing dependencies and building the current source"
cd "$PROJECT_DIR"
npm install
npm run build
ok "Build complete"

INSTALLED=0
SELF_CHECK_SKILL_DIRS=("$CODEX_SKILL_SRC")

if command -v codex >/dev/null 2>&1; then
    info "Detected Codex CLI"
    if codex mcp get omnigraffle >/dev/null 2>&1; then
        codex mcp remove omnigraffle >/dev/null
    fi
    codex mcp add omnigraffle -- node "$DIST_INDEX" >/dev/null
    if install_codex_skill; then
        SELF_CHECK_SKILL_DIRS+=("$HOME/.agents/skills/omnigraffle-workflow")
    fi
    ok "Codex — configured omnigraffle MCP server"
    INSTALLED=$((INSTALLED + 1))
elif [ -d "$HOME/.codex" ]; then
    if install_codex_skill; then
        SELF_CHECK_SKILL_DIRS+=("$HOME/.agents/skills/omnigraffle-workflow")
    fi
    warn "Codex CLI command unavailable; run: codex mcp add omnigraffle -- node '$DIST_INDEX'"
fi

if [ -d "$HOME/.claude" ]; then
    info "Detected Claude Code"
    inject_json_mcp "$HOME/.claude/settings.json" "Claude Code"
    install_skill_directory "$CODEX_SKILL_SRC" "$HOME/.claude/skills" "Claude Code"
    SELF_CHECK_SKILL_DIRS+=("$HOME/.claude/skills/omnigraffle-workflow")
    INSTALLED=$((INSTALLED + 1))
fi

if [ -d "$HOME/.workbuddy" ]; then
    info "Detected WorkBuddy"
    inject_json_mcp "$HOME/.workbuddy/.mcp.json" "WorkBuddy"
    install_skill_directory "$CODEX_SKILL_SRC" "$HOME/.workbuddy/skills" "WorkBuddy"
    SELF_CHECK_SKILL_DIRS+=("$HOME/.workbuddy/skills/omnigraffle-workflow")
    INSTALLED=$((INSTALLED + 1))
fi

info "Running installation self-check"
SELF_CHECK_ARGS=()
for skill_dir in "${SELF_CHECK_SKILL_DIRS[@]}"; do
    SELF_CHECK_ARGS+=(--skill-dir "$skill_dir")
done
node "$PROJECT_DIR/dist/self-check.js" "${SELF_CHECK_ARGS[@]}"
ok "Installation self-check passed"

echo ""
if [ "$INSTALLED" -gt 0 ]; then
    ok "Configured $INSTALLED runtime(s). Restart the agent before use."
else
    warn "No supported runtime was detected."
    echo "  MCP command: node $DIST_INDEX"
    echo "  Codex skill: $CODEX_SKILL_SRC"
fi
