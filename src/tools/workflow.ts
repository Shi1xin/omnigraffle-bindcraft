import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { ensureDocument, ensureRunning, evalOmniJS, readFileBase64, readFileText } from "../bridge.js";
import {
  WorkflowModelSchema,
} from "../workflow/model.js";
import {
  buildWorkflowApplyScript,
  buildWorkflowSnapshotScript,
} from "../workflow/scripts.js";
import { parseSvgVector } from "../workflow/svg.js";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

async function loadWorkflowImages(assetPaths: string[]): Promise<Record<string, string>> {
  const assets: Record<string, string> = {};
  for (const assetPath of assetPaths) {
    if (assets[assetPath] !== undefined) continue;
    const candidates = isAbsolute(assetPath)
      ? [assetPath]
      : [resolve(process.cwd(), assetPath), resolve(packageRoot, assetPath)];
    let lastError: unknown;
    for (const candidate of candidates) {
      try {
        assets[assetPath] = await readFileBase64(candidate);
        lastError = undefined;
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (lastError !== undefined) {
      throw new Error(`Workflow image asset not found: ${assetPath}`);
    }
  }
  return assets;
}

async function loadWorkflowVectors(assetPaths: string[]) {
  const assets: Record<string, ReturnType<typeof parseSvgVector>> = {};
  for (const assetPath of assetPaths) {
    if (assets[assetPath] !== undefined) continue;
    const candidates = isAbsolute(assetPath)
      ? [assetPath]
      : [resolve(process.cwd(), assetPath), resolve(packageRoot, assetPath)];
    let source: string | undefined;
    for (const candidate of candidates) {
      try {
        source = await readFileText(candidate);
        break;
      } catch {
        // Try the next supported asset root.
      }
    }
    if (source === undefined) throw new Error(`Workflow SVG asset not found: ${assetPath}`);
    assets[assetPath] = parseSvgVector(source);
  }
  return assets;
}

export function registerWorkflowTools(server: McpServer) {
  server.tool(
    "inspect_workflow",
    "Read the current OmniGraffle canvas as a workflow snapshot, including stable IDs, geometry, line points, endpoint magnets, and routing modes",
    {
      canvas_index: z.number().int().min(0).optional().describe("Canvas index (default: selected canvas)"),
    },
    async ({ canvas_index }) => {
      await ensureRunning();
      await ensureDocument();
      const result = await evalOmniJS(buildWorkflowSnapshotScript(canvas_index));
      return { content: [{ type: "text" as const, text: result }] };
    },
  );

  server.tool(
    "apply_workflow",
    "Create or update a semantic diagram model in OmniGraffle. Stable IDs are stored in graphic user data so later runs can patch the same objects after reopening the document.",
    {
      model: WorkflowModelSchema.describe("Semantic workflow diagram model"),
      mode: z
        .enum(["upsert", "replace_owned"])
        .optional()
        .describe("upsert preserves other graphics; replace_owned removes stale graphics created by this workflow"),
      canvas_index: z.number().int().min(0).optional().describe("Canvas index (default: selected canvas)"),
    },
    async ({ model, mode, canvas_index }) => {
      await ensureRunning();
      await ensureDocument();
      const normalizedModel = WorkflowModelSchema.parse(model);
      const assetData = await loadWorkflowImages(
        normalizedModel.images.map((image) => image.asset_path),
      );
      const vectorData = await loadWorkflowVectors(
        normalizedModel.vectors.map((vector) => vector.asset_path),
      );
      const result = await evalOmniJS(
        buildWorkflowApplyScript(
          normalizedModel,
          mode ?? "upsert",
          canvas_index,
          assetData,
          vectorData,
        ),
      );
      return { content: [{ type: "text" as const, text: result }] };
    },
  );
}
