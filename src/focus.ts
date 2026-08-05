/**
 * OmniGraffle 前台激活策略。
 *
 * 环境变量 OMNIGRAFFLE_ACTIVATE：
 * - 未设置 / 0 / false / never / no  → never（默认，不抢系统焦点）
 * - 1 / true / always / yes          → always（旧行为，每次操作都 activate）
 * - export / auto                    → export（仅导出时短暂 activate，并尽量还焦）
 */

export type ActivateMode = "never" | "always" | "export";

export type ActivatePurpose = "eval" | "export" | "document" | "select";

function normalizeActivateRaw(raw: string | undefined): string {
  return (raw ?? "").trim().toLowerCase();
}

/** 解析 OMNIGRAFFLE_ACTIVATE，供测试与运行时共用。 */
export function parseActivateMode(raw: string | undefined): ActivateMode {
  const value = normalizeActivateRaw(raw);
  if (value === "" || value === "0" || value === "false" || value === "never" || value === "no") {
    return "never";
  }
  if (value === "1" || value === "true" || value === "always" || value === "yes") {
    return "always";
  }
  if (value === "export" || value === "auto") {
    return "export";
  }
  return "never";
}

export function getActivateMode(
  env: NodeJS.ProcessEnv = process.env,
): ActivateMode {
  return parseActivateMode(env.OMNIGRAFFLE_ACTIVATE);
}

/** 当前用途是否应调用 Application.activate() / AppleScript activate。 */
export function shouldActivate(
  purpose: ActivatePurpose,
  mode: ActivateMode = getActivateMode(),
): boolean {
  if (mode === "always") return true;
  if (mode === "never") return false;
  // export 模式：仅导出抢前台，apply/inspect/save/选文档不抢。
  return purpose === "export";
}

/** 生成 JXA：读取当前前台应用进程名（System Events）。 */
export function jxaCaptureFrontmostApp(): string {
  return [
    'var __focusPrev = null;',
    'try {',
    '  var __se = Application("System Events");',
    '  __focusPrev = __se.applicationProcesses.whose({frontmost: true})[0].name();',
    '} catch (__e) { __focusPrev = null; }',
  ].join("\n");
}

/** 生成 JXA：在需要时 activate OmniGraffle。 */
export function jxaMaybeActivateOmniGraffle(activate: boolean): string {
  if (!activate) {
    return 'var app = Application("OmniGraffle");';
  }
  return [
    'var app = Application("OmniGraffle");',
    "app.activate();",
  ].join("\n");
}

/** 生成 JXA：把焦点还给操作前的前台应用（仅当本次激活过 OmniGraffle）。 */
export function jxaRestoreFrontmostApp(didActivate: boolean): string {
  if (!didActivate) return "";
  return [
    "try {",
    "  if (__focusPrev && __focusPrev !== 'OmniGraffle') {",
    "    Application(__focusPrev).activate();",
    "  }",
    "} catch (__e) {}",
  ].join("\n");
}

/**
 * 包装一段会运行在 osascript 中的 JXA 主体，按策略决定是否激活并还焦。
 * body 的最后一个表达式作为脚本返回值；finally 中的还焦不覆盖该值。
 */
export function wrapJxaWithFocusPolicy(
  body: string,
  purpose: ActivatePurpose,
  mode: ActivateMode = getActivateMode(),
): string {
  const activate = shouldActivate(purpose, mode);
  const restore = jxaRestoreFrontmostApp(activate);
  const parts = [
    jxaCaptureFrontmostApp(),
    jxaMaybeActivateOmniGraffle(activate),
    "try {",
    body,
    "} finally {",
    restore.length > 0 ? restore : "  /* no focus restore */",
    "}",
  ];
  return parts.join("\n");
}

/** AppleScript：是否插入 activate 行。 */
export function appleScriptActivateLine(activate: boolean): string {
  return activate ? "  activate\n" : "";
}
