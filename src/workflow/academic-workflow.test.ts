import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { WorkflowModelSchema, type WorkflowColor } from "./model.js";

const fixturePath = resolve(process.cwd(), "examples/academic_workflow_zh.json");
const fixture = WorkflowModelSchema.parse(JSON.parse(readFileSync(fixturePath, "utf8")));
const nodes = new Map(fixture.nodes.map((node) => [node.id, node]));

function isMonochrome(color: WorkflowColor | null | undefined): boolean {
  return color == null || (color.r === color.g && color.g === color.b);
}

test("academic workflow keeps every declared color monochrome", () => {
  for (const item of [...fixture.groups, ...fixture.nodes]) {
    assert.ok(isMonochrome(item.style?.fill_color), `${item.id} fill`);
    assert.ok(isMonochrome(item.style?.stroke_color), `${item.id} stroke`);
    assert.ok(isMonochrome(item.style?.text_color), `${item.id} text`);
    assert.equal(item.style?.shadow, false, `${item.id} shadow`);
  }
  for (const line of [...fixture.edges, ...fixture.free_lines]) {
    assert.ok(isMonochrome(line.stroke_color), `${line.id} stroke`);
  }
  assert.equal(fixture.images.length, 0);
});

test("academic workflow uses explicit top and bottom magnets", () => {
  for (const edge of fixture.edges) {
    const source = nodes.get(edge.source_id);
    const target = nodes.get(edge.target_id);
    assert.ok(source, `source ${edge.source_id}`);
    assert.ok(target, `target ${edge.target_id}`);
    assert.deepEqual(source.magnets, [{ x: 0, y: -0.5 }, { x: 0, y: 0.5 }]);
    assert.deepEqual(target.magnets, [{ x: 0, y: -0.5 }, { x: 0, y: 0.5 }]);
    assert.equal(edge.routing_mode, "auto", edge.id);
    assert.equal(edge.source_magnet, 2, edge.id);
    assert.equal(edge.target_magnet, 1, edge.id);
  }
});

test("section transitions and native brace use publication-safe primitives", () => {
  const transitions = fixture.free_lines.filter((line) => line.id.startsWith("transition-"));
  for (const line of transitions) {
    assert.equal(line.line_type, "straight", line.id);
    assert.equal(line.points.length, 2, line.id);
    assert.equal(line.points[0]?.x, 500, line.id);
    assert.equal(line.points[1]?.x, 500, line.id);
  }
  assert.equal(fixture.vectors.length, 0);
  const brace = fixture.free_lines.find((line) => line.id === "brace-analysis");
  assert.ok(brace);
  const groupRight = Math.max(...fixture.groups.map((group) => group.x + group.width));
  const braceXs = brace.points.map((point) => point.x);
  assert.ok(Math.min(...braceXs) > groupRight, "fixture brace is on the right side");
  assert.equal(brace.line_type, "straight");
  assert.equal(brace.corner_radius, 20);
  assert.equal(brace.points.length, 8);
  assert.deepEqual(brace.points[3], brace.points[4], "duplicated center vertex keeps the cusp localized");
  assert.ok(
    brace.points[3]!.x > brace.points[2]!.x,
    "right-side brace center tip points outward",
  );
  assert.equal(brace.head_type, "");
  assert.equal(brace.tail_type, "");
  assert.ok(isMonochrome(brace?.stroke_color));
  assert.equal(brace?.stroke_thickness, 1.1);
});
