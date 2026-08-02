import assert from "node:assert/strict";
import test from "node:test";
import { WorkflowModelSchema } from "./model.js";
import { buildWorkflowApplyScript, buildWorkflowSnapshotScript } from "./scripts.js";

const model = WorkflowModelSchema.parse({
  version: 1,
  nodes: [
    { id: "node-a", text: "A", x: 20, y: 20, width: 100, height: 50, magnets: [{ x: 0, y: 0.5 }] },
    { id: "node-b", text: "B", x: 20, y: 180, width: 100, height: 50, magnets: [{ x: 0, y: -0.5 }] },
  ],
  edges: [
    {
      id: "edge-a-b",
      source_id: "node-a",
      target_id: "node-b",
      line_type: "orthogonal",
      routing_mode: "auto",
      source_magnet: 1,
      target_magnet: 1,
    },
  ],
});

test("apply script writes magnets and recalculates auto routes", () => {
  const script = buildWorkflowApplyScript(model, "upsert");

  assert.match(script, /line\.tailMagnet = edge\.source_magnet/);
  assert.match(script, /line\.headMagnet = edge\.target_magnet/);
  assert.match(script, /routingMode === "auto"/);
  assert.match(script, /line\.points = orthogonalPoints/);
  assert.match(script, /line\.shadowColor = null/);
  assert.match(script, /line\.setUserData\(workflowRoutingModeKey, routingMode\)/);
});

test("vector cache signature includes rendered style", () => {
  const script = buildWorkflowApplyScript(model, "upsert");

  assert.match(script, /fill_color: item\.fill_color/);
  assert.match(script, /stroke_color: item\.stroke_color/);
  assert.match(script, /stroke_thickness: item\.stroke_thickness/);
  assert.match(script, /renderer_version: 3/);
});

test("apply script preserves open SVG paths as native Bezier lines", () => {
  const script = buildWorkflowApplyScript(model, "upsert");

  assert.match(script, /if \(!path\.closed\)/);
  assert.match(script, /var line = cnvs\.newLine\(\)/);
  assert.match(script, /line\.lineType = LineType\.Bezier/);
  assert.match(script, /line\.bezierPoints = bezierPoints/);
  assert.match(script, /line\.strokeJoin = LineJoin\.Miter/);
  assert.match(script, /line\.strokeCap = LineCap\.Butt/);
});

test("free lines apply and report native corner radius", () => {
  const script = buildWorkflowApplyScript(model, "upsert");
  const snapshot = buildWorkflowSnapshotScript();

  assert.match(script, /line\.cornerRadius = item\.corner_radius/);
  assert.match(snapshot, /info\.corner_radius = graphic\.cornerRadius/);
});

test("snapshot script reports route and endpoint details", () => {
  const script = buildWorkflowSnapshotScript();

  assert.match(script, /info\.routing_mode/);
  assert.match(script, /info\.source_magnet = graphic\.tailMagnet/);
  assert.match(script, /info\.target_magnet = graphic\.headMagnet/);
  assert.match(script, /info\.bezier_points/);
});
