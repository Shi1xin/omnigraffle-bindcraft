import { spawn } from "node:child_process";
import {
  type ActivatePurpose,
  shouldActivate,
  wrapJxaWithFocusPolicy,
} from "./focus.js";

function runOsascript(
  code: string,
  language: "JavaScript" | "AppleScript" = "JavaScript"
): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn("osascript", ["-l", language]);
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => (stdout += d));
    proc.stderr.on("data", (d) => (stderr += d));
    proc.on("close", (exitCode) => {
      if (exitCode === 0) resolve(stdout.trim());
      else reject(new Error(stderr.trim() || `osascript exited with code ${exitCode}`));
    });
    proc.on("error", (err) => reject(err));
    proc.stdin.write(code);
    proc.stdin.end();
  });
}

/**
 * 在 OmniGraffle 中执行 OmniJS。
 * 默认不抢系统焦点；设置 OMNIGRAFFLE_ACTIVATE=always 可恢复旧行为。
 */
export async function evalOmniJS(
  code: string,
  purpose: ActivatePurpose = "eval",
): Promise<string> {
  const escaped = JSON.stringify(code);
  // evaluateJavascript 在应用已运行时通常无需前台；置顶窗口会抢焦点，默认关闭。
  const body = [
    shouldActivate(purpose)
      ? "try { app.windows[0].index = 1; } catch (e) {}"
      : "",
    "delay(0.05);",
    `app.evaluateJavascript(${escaped});`,
  ]
    .filter((line) => line.length > 0)
    .join("\n");
  const jxa = wrapJxaWithFocusPolicy(body, purpose);
  return runOsascript(jxa, "JavaScript");
}

export async function execJXA(code: string): Promise<string> {
  return runOsascript(code, "JavaScript");
}

/**
 * 执行一段 JXA，并按焦点策略决定是否 activate OmniGraffle 以及是否还焦。
 * 调用方正文中不要再写 app.activate()。
 */
export async function execJxaWithFocusPolicy(
  body: string,
  purpose: ActivatePurpose,
): Promise<string> {
  return runOsascript(wrapJxaWithFocusPolicy(body, purpose), "JavaScript");
}

export async function execAppleScript(code: string): Promise<string> {
  return runOsascript(code, "AppleScript");
}

export async function ensureRunning(): Promise<void> {
  try {
    await execJXA('Application("OmniGraffle").name()');
  } catch {
    throw new Error(
      "OmniGraffle is not running. Please open OmniGraffle first."
    );
  }
}

export async function ensureDocument(): Promise<void> {
  const count = await execJXA(
    'Application("OmniGraffle").documents.length'
  );
  if (count === "0") {
    throw new Error(
      "No document is open in OmniGraffle. Please open or create a document first."
    );
  }
}

export function canvasGetter(canvasIndex?: number): string {
  if (canvasIndex !== undefined) {
    return `var cnvs = document.portfolio.canvases[${canvasIndex}];`;
  }
  return [
    "var cnvs = (function(){",
    "  try { var c = document.windows[0].selection.canvas; if (c) return c; } catch(e){}",
    "  return document.portfolio.canvases[0];",
    "})();",
  ].join("\n");
}

export function omniColor(color?: { r: number; g: number; b: number; a?: number }): string {
  if (!color) return "";
  const a = color.a ?? 1;
  return `Color.RGB(${color.r}, ${color.g}, ${color.b}, ${a})`;
}

export async function readFileBase64(filePath: string): Promise<string> {
  const { readFile } = await import("node:fs/promises");
  const buf = await readFile(filePath);
  return buf.toString("base64");
}

export async function readFileText(filePath: string): Promise<string> {
  const { readFile } = await import("node:fs/promises");
  return readFile(filePath, "utf8");
}

export { getActivateMode, shouldActivate } from "./focus.js";
