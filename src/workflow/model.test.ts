import assert from "node:assert/strict";
import test from "node:test";
import { WorkflowEdgeSchema, WorkflowFreeLineSchema, WorkflowModelSchema } from "./model.js";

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

test("free lines accept native rounded-corner geometry", () => {
  const model = WorkflowModelSchema.parse({
    version: 1,
    free_lines: [
      {
        id: "brace",
        points: [{ x: 20, y: 20 }, { x: 30, y: 20 }, { x: 30, y: 120 }],
        line_type: "straight",
        corner_radius: 20,
      },
    ],
  });

  assert.equal(model.free_lines[0]?.corner_radius, 20);
});

test("free lines accept one-ended shape anchoring", () => {
  const line = WorkflowFreeLineSchema.parse({
    id: "node-to-bus",
    source_id: "node-a",
    source_magnet: 2,
    points: [{ x: 70, y: 70 }, { x: 70, y: 120 }],
    line_type: "straight",
  });

  assert.equal(line.source_id, "node-a");
  assert.equal(line.source_magnet, 2);
  assert.equal(line.target_id, undefined);
});

test("free lines retain all endpoint attachment modes", () => {
  const model = WorkflowModelSchema.parse({
    version: 1,
    free_lines: [
      {
        id: "source-only",
        source_id: "source",
        source_magnet: 2,
        points: [{ x: 40, y: 80 }, { x: 40, y: 120 }],
      },
      {
        id: "target-only",
        target_id: "target",
        target_magnet: 1,
        points: [{ x: 160, y: 120 }, { x: 160, y: 80 }],
      },
      {
        id: "double-ended",
        source_id: "source",
        source_magnet: 2,
        target_id: "target",
        target_magnet: 1,
        points: [{ x: 40, y: 80 }, { x: 100, y: 100 }, { x: 160, y: 80 }],
      },
      {
        id: "legacy-unanchored",
        points: [{ x: 40, y: 140 }, { x: 160, y: 140 }],
      },
    ],
  });

  assert.deepEqual(
    model.free_lines.map((line) => [line.id, line.source_id, line.target_id, line.source_magnet, line.target_magnet]),
    [
      ["source-only", "source", undefined, 2, undefined],
      ["target-only", undefined, "target", undefined, 1],
      ["double-ended", "source", "target", 2, 1],
      ["legacy-unanchored", undefined, undefined, undefined, undefined],
    ],
  );
});

test("free-line magnets require an anchored endpoint", () => {
  const result = WorkflowFreeLineSchema.safeParse({
    id: "unanchored-line",
    source_magnet: 2,
    points: [{ x: 70, y: 70 }, { x: 70, y: 120 }],
  });

  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.error.issues[0]?.path.join("."), "source_magnet");
  }
});

test("free-line target magnets require an anchored target", () => {
  const result = WorkflowFreeLineSchema.safeParse({
    id: "unanchored-line",
    target_magnet: 2,
    points: [{ x: 70, y: 70 }, { x: 70, y: 120 }],
  });

  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.error.issues[0]?.path.join("."), "target_magnet");
  }
});
