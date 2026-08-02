import assert from "node:assert/strict";
import test from "node:test";
import { WorkflowEdgeSchema } from "./model.js";

const baseEdge = {
  id: "edge-a-b",
  source_id: "node-a",
  target_id: "node-b",
  line_type: "orthogonal" as const,
};

test("explicit routing requires points", () => {
  const result = WorkflowEdgeSchema.safeParse({
    ...baseEdge,
    routing_mode: "explicit",
  });

  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.error.issues[0]?.path.join("."), "points");
  }
});

test("auto routing rejects explicit points", () => {
  const result = WorkflowEdgeSchema.safeParse({
    ...baseEdge,
    routing_mode: "auto",
    points: [
      { x: 10, y: 20 },
      { x: 10, y: 80 },
    ],
  });

  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.error.issues[0]?.path.join("."), "points");
  }
});

test("preserve_manual accepts an initial route and endpoint magnets", () => {
  const edge = WorkflowEdgeSchema.parse({
    ...baseEdge,
    routing_mode: "preserve_manual",
    source_magnet: 1,
    target_magnet: 2,
    points: [
      { x: 10, y: 20 },
      { x: 10, y: 80 },
    ],
  });

  assert.equal(edge.source_magnet, 1);
  assert.equal(edge.target_magnet, 2);
  assert.equal(edge.points?.length, 2);
});

test("legacy edges remain valid", () => {
  const edge = WorkflowEdgeSchema.parse(baseEdge);

  assert.equal(edge.routing_mode, undefined);
  assert.equal(edge.points, undefined);
});
