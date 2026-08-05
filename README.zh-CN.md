# omnigraffle-bindcraft

[English](README.md) | 简体中文

面向论文与学术写作的 OmniGraffle 单色可编辑制图工作流。

`omnigraffle-bindcraft` 将 MCP Server 与语义工作流 Skill 结合，用于论文图件、研究框架图、技术路线图和其他适合打印的简洁图形。Agent 可以生成完整图件、检查真实 OmniGraffle 画布、进行精确修正，并保留后续人工编辑能力。

![macOS](https://img.shields.io/badge/platform-macOS-blue)
![OmniGraffle 7](https://img.shields.io/badge/OmniGraffle-7.x-purple)
![MCP](https://img.shields.io/badge/MCP-compatible-green)
![License](https://img.shields.io/badge/code_license-MIT-black)

## 这个分支解决什么问题

上游项目提供了通用图形自动化、调色板、模板和图标工具。这个分支增加了面向学术图件的完整工作流：

- 默认采用单色、白底和适合打印的样式；
- 使用 OmniGraffle 原生图形、连线和可编辑 Bezier 路径；
- 使用语义往返更新保留人工画布调整；
- 支持可编辑侧边标注和 SVG 装饰图形；
- 完成真实应用检查、持久化和导出验证；
- Agent 持续修复视觉缺陷，交付完整结果。

Server 仍保留上游的调色板、模板、图标和直接脚本工具。学术工作流将这些能力作为可选项。

## 运行要求

- macOS
- OmniGraffle 7.x；建议使用 Pro 版本以获得完整自动化能力
- Node.js 18 或更高版本
- Codex、Claude Code、WorkBuddy 等兼容 MCP 的客户端

Python 和 CairoSVG 仅用于可选的 IconPark 转换流程。

### 焦点策略（避免抢前台）

默认**不**调用 `activate`，避免 Agent 跑图时把 macOS 焦点切到 OmniGraffle。

| `OMNIGRAFFLE_ACTIVATE` | 行为 |
|---|---|
| 未设置 / `never` | 不抢焦点（默认） |
| `export` | 仅导出时短暂激活，并尽量还焦到原前台应用 |
| `always` | 旧行为：多数操作都 activate |

在 shell 或 MCP 启动环境中设置，例如：

```bash
export OMNIGRAFFLE_ACTIVATE=never   # 默认
export OMNIGRAFFLE_ACTIVATE=export  # 导出更稳时可选
export OMNIGRAFFLE_ACTIVATE=always  # 兼容旧脚本
```

## 安装

### 自动配置本机环境

```bash
git clone https://github.com/Shi1xin/omnigraffle-bindcraft.git
cd omnigraffle-bindcraft
bash scripts/install.sh
```

安装脚本会安装依赖并根据当前源码重新构建，然后：

- 为检测到的 Agent 配置 `omnigraffle` MCP Server；
- 将仓库 Skill 链接到 Codex 的 `$HOME/.agents/skills`；
- 为检测到的 Claude Code 或 WorkBuddy 安装完整的 canonical 工作流 Skill 目录；
- 运行安装后自检，覆盖 MCP 启动与版本、Skill 元数据、五个 reference 和 CLI 帮助。

安装完成后重启 Agent。

### 手动配置 Codex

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

从该仓库内部启动 Codex session 时，Codex 也会自动发现仓库级 Skill。

### 手动配置 Claude Code

构建项目，将 `dist/index.js` 配置为名为 `omnigraffle` 的 stdio MCP Server，然后复制 canonical Skill 目录：

```bash
npm install
npm run build
mkdir -p "$HOME/.claude/skills/omnigraffle-workflow"
cp -R .agents/skills/omnigraffle-workflow/. \
  "$HOME/.claude/skills/omnigraffle-workflow/"
npm run self-check -- \
  --skill-dir "$HOME/.claude/skills/omnigraffle-workflow"
```

WorkBuddy 使用同一 canonical 目录，将其复制到
`$HOME/.workbuddy/skills/omnigraffle-workflow`，并将该路径传给自检命令。

使用 JSON 配置的 MCP 客户端可以参考：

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

## 快速开始

打开 OmniGraffle，启动新的 Agent session，只提供本次任务特有的信息：

```text
$omnigraffle-workflow

根据 /path/to/outline.md 创建论文技术路线图。
使用 /path/to/reference.png 作为视觉参考。
将可编辑文件保存到 /path/to/output.graffle。
```

Skill 会按任务加载模型、样式、校准、诊断和验证资料。提示词只需提供本次任务的内容、源文件和输出路径。

已经运行的 session 尚未加载 MCP 工具时，可以通过 `node dist/workflow/cli.js --help` 使用同一套本地操作。

## 语义工作流

工作流模型是可审查的 JSON 文档，可以在 OmniGraffle 中应用、检查、修订和继续编辑。集合、身份、所有权、路由和人工编辑持久化规则以[语义工作流模型](.agents/skills/omnigraffle-workflow/references/workflow-model.md)为准。

```text
论文结构或参考图
        ↓
语义 workflow JSON
        ↓
apply_workflow
        ↓
检查真实 OmniGraffle 画布
        ↓
定向修正并验证
        ↓
继续支持人工编辑
```

## 学术图默认样式

- 白色画布；
- 黑色或中性灰线条和文字；
- 所有颜色的 RGB 三个分量相等；
- 矩形内容框和虚线区块；
- 默认不使用阴影、渐变、图标和装饰插画；
- 线宽克制，文字在论文页面尺寸下保持清晰；
- 根据参考图原语和语义关系选择可编辑侧边标注；
- 需要时通过 `vectors` 导入外部 SVG 装饰图形；
- 同时进行全图和细节尺度的参考图对比，并校准文字层级和区块几何留白。

用户可以针对具体图件覆盖这些默认值。

## 示例模型

[`examples/academic_workflow_zh.json`](examples/academic_workflow_zh.json) 是展示可编辑语义工作流的原创通用中文学术路线图。

## 工具

MCP Server 提供 39 个工具，覆盖：

- 文档和画布管理；
- 图形创建与编辑；
- 连线、磁点和布局；
- 语义工作流应用与检查；
- PNG、PDF 和 SVG 导出；
- Omni Automation JavaScript、JXA 和 AppleScript；
- 可选的调色板、模板和 IconPark 辅助工具。

## 验证

仓库测试覆盖 schema 约束、路由行为、语义快照、SVG 解析、单色示例规则、端点磁点和区块间箭头。

```bash
npm test
npm audit --omit=dev
npm pack --dry-run
```

真实图件按照[应用级验证流程](.agents/skills/omnigraffle-workflow/references/verification.md)完成交付检查。

## 安全说明

该 Server 会控制本机 OmniGraffle。`run_omni_js`、`run_jxa` 和 `run_applescript` 可以在 Mac 上执行 Agent 提交的自动化代码。请从可信仓库安装，检查 Agent 操作，并使用 MCP 的审批和沙箱机制。

## 开发

```bash
npm install
npm run dev
npm test
```

主要实现文件：

- `src/workflow/model.ts`：语义模型 schema
- `src/workflow/scripts.ts`：应用和检查自动化
- `src/workflow/svg.ts`：SVG 路径解析和原生矢量导入
- `.agents/skills/omnigraffle-workflow/`：Codex 工作流 Skill 及引用资料
- `.agents/skills/omnigraffle-workflow/references/reference-layout-calibration.md`：参考图文字与几何校准

## 许可证与致谢

项目代码使用 MIT License。第三方资产保留各自许可证，详见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

本仓库 fork 自 [Youn-17/omnigraffle-bindcraft](https://github.com/Youn-17/omnigraffle-bindcraft)，并与 [OmniGraffle](https://www.omnigroup.com/omnigraffle)、[Model Context Protocol](https://modelcontextprotocol.io/) 和可选的 [IconPark](https://github.com/bytedance/IconPark) 资源配合使用。
