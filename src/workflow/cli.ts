#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ensureDocument,
  ensureRunning,
  evalOmniJS,
  execAppleScript,
  execJxaWithFocusPolicy,
  readFileBase64,
  readFileText,
  shouldActivate,
} from "../bridge.js";
import { appleScriptActivateLine } from "../focus.js";
import { WorkflowModelSchema } from "./model.js";
import { buildWorkflowApplyScript, buildWorkflowSnapshotScript } from "./scripts.js";
import { parseSvgVector, type SvgVectorAsset } from "./svg.js";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function usage(): string {
  return `Usage:
  omnigraffle-workflow create --output /absolute/path/document.graffle
  omnigraffle-workflow apply --document /absolute/path/document.graffle --model /path/model.json [--mode upsert|replace_owned] [--canvas 0]
  omnigraffle-workflow inspect --document /absolute/path/document.graffle [--canvas 0] [--output /path/snapshot.json]
  omnigraffle-workflow save --document /absolute/path/document.graffle
  omnigraffle-workflow export --document /absolute/path/document.graffle --format png|pdf|svg --output /absolute/path/export.ext

Focus policy (env OMNIGRAFFLE_ACTIVATE):
  never   default; do not steal macOS focus
  export  activate only for export, then restore previous front app
  always  legacy behavior; activate on most operations

This CLI is the local fallback for agents whose current session has not loaded the MCP tools.`;
}

function option(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  const value = args[index + 1];
  if (!value || value.startsWith("--")) throw new Error(`${name} requires a value`);
  return value;
}

function requiredOption(args: string[], name: string): string {
  const value = option(args, name);
  if (!value) throw new Error(`Missing required option ${name}`);
  return value;
}

function canvasOption(args: string[]): number | undefined {
  const raw = option(args, "--canvas");
  if (raw === undefined) return undefined;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) throw new Error("--canvas must be a non-negative integer");
  return value;
}

function appleScriptString(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

async function selectDocument(args: string[]): Promise<void> {
  await ensureRunning();
  const requestedPath = option(args, "--document");
  if (!requestedPath) {
    await ensureDocument();
    return;
  }
  const absolutePath = resolve(requestedPath);
  const expectedName = basename(absolutePath);
  const activate = shouldActivate("select");
  // OmniGraffle 拒绝 set index of document，activate document 在多文档时也常无效。
  // 可靠做法：把目标文档所在 window 的 index 设为 1；未打开则 open 路径。
  // 默认不 activate 应用，避免抢系统焦点。
  const selectedName = await execAppleScript(`
tell application "OmniGraffle"
${appleScriptActivateLine(activate)}  set targetName to "${appleScriptString(expectedName)}"
  set selected to false
  if exists document targetName then
    repeat with w in windows
      try
        if name of document of w is targetName then
          set index of w to 1
          set selected to true
          exit repeat
        end if
      end try
    end repeat
  end if
  if selected is false then
    open POSIX file "${appleScriptString(absolutePath)}"
  end if
  delay 0.5
  return name of document 1
end tell
`);
  if (selectedName !== expectedName) {
    throw new Error(`Failed to select OmniGraffle document ${expectedName}; front document is ${selectedName}`);
  }
}

function assetCandidates(assetPath: string, modelPath: string): string[] {
  if (isAbsolute(assetPath)) return [assetPath];
  return [
    resolve(dirname(modelPath), assetPath),
    resolve(process.cwd(), assetPath),
    resolve(packageRoot, assetPath),
  ];
}

async function loadImages(assetPaths: string[], modelPath: string): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const assetPath of new Set(assetPaths)) {
    let lastError: unknown;
    for (const candidate of assetCandidates(assetPath, modelPath)) {
      try {
        result[assetPath] = await readFileBase64(candidate);
        lastError = undefined;
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (lastError !== undefined) throw new Error(`Workflow image asset not found: ${assetPath}`);
  }
  return result;
}

async function loadVectors(
  assetPaths: string[],
  modelPath: string,
): Promise<Record<string, SvgVectorAsset>> {
  const result: Record<string, SvgVectorAsset> = {};
  for (const assetPath of new Set(assetPaths)) {
    let source: string | undefined;
    for (const candidate of assetCandidates(assetPath, modelPath)) {
      try {
        source = await readFileText(candidate);
        break;
      } catch {
        // Try the next supported root.
      }
    }
    if (source === undefined) throw new Error(`Workflow SVG asset not found: ${assetPath}`);
    result[assetPath] = parseSvgVector(source);
  }
  return result;
}

async function createDocument(outputPath: string): Promise<void> {
  await ensureRunning();
  const absolutePath = resolve(outputPath);
  const activate = shouldActivate("document");
  const result = await execAppleScript(`
tell application "OmniGraffle"
${appleScriptActivateLine(activate)}  set createdDocument to make new document
  save createdDocument in POSIX file "${appleScriptString(absolutePath)}"
  return name of createdDocument
end tell
`);
  process.stdout.write(`${JSON.stringify({ created: true, name: result, path: absolutePath })}\n`);
}

async function applyModel(args: string[]): Promise<void> {
  const modelPath = resolve(requiredOption(args, "--model"));
  const rawMode = option(args, "--mode") ?? "upsert";
  if (rawMode !== "upsert" && rawMode !== "replace_owned") {
    throw new Error("--mode must be upsert or replace_owned");
  }
  const canvasIndex = canvasOption(args);
  const model = WorkflowModelSchema.parse(JSON.parse(await readFile(modelPath, "utf8")));
  await selectDocument(args);
  const images = await loadImages(model.images.map((item) => item.asset_path), modelPath);
  const vectors = await loadVectors(model.vectors.map((item) => item.asset_path), modelPath);
  const result = await evalOmniJS(
    buildWorkflowApplyScript(model, rawMode, canvasIndex, images, vectors),
  );
  process.stdout.write(`${result}\n`);
}

async function inspectWorkflow(args: string[]): Promise<void> {
  await selectDocument(args);
  const result = await evalOmniJS(buildWorkflowSnapshotScript(canvasOption(args)));
  const outputPath = option(args, "--output");
  if (outputPath) {
    const absolutePath = resolve(outputPath);
    await writeFile(absolutePath, `${result}\n`);
    process.stdout.write(`${JSON.stringify({ inspected: true, path: absolutePath })}\n`);
  } else {
    process.stdout.write(`${result}\n`);
  }
}

async function saveDocument(args: string[]): Promise<void> {
  await selectDocument(args);
  await execAppleScript('tell application "OmniGraffle" to save document 1');
  process.stdout.write(`${JSON.stringify({ saved: true })}\n`);
}

async function exportDocument(args: string[]): Promise<void> {
  const format = requiredOption(args, "--format").toLowerCase();
  if (!new Set(["png", "pdf", "svg"]).has(format)) {
    throw new Error("--format must be png, pdf, or svg");
  }
  const outputPath = resolve(requiredOption(args, "--output"));
  await selectDocument(args);
  const result = await execJxaWithFocusPolicy(
    [
      "delay(0.15);",
      "var doc = app.documents[0];",
      "app.export(doc, {",
      `  as: ${JSON.stringify(format.toUpperCase())},`,
      '  scope: "current canvas",',
      `  to: Path(${JSON.stringify(outputPath)})`,
      "});",
      `JSON.stringify({ exported: true, path: ${JSON.stringify(outputPath)}, format: ${JSON.stringify(format)} });`,
    ].join("\n"),
    "export",
  );
  process.stdout.write(`${result}\n`);
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  if (!command || command === "help" || command === "--help" || command === "-h") {
    process.stdout.write(`${usage()}\n`);
    return;
  }
  if (command === "create") return createDocument(requiredOption(args, "--output"));
  if (command === "apply") return applyModel(args);
  if (command === "inspect") return inspectWorkflow(args);
  if (command === "save") return saveDocument(args);
  if (command === "export") return exportDocument(args);
  throw new Error(`Unknown command: ${command}\n${usage()}`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});
